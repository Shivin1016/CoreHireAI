"""
Interview WebSocket router — Gemini Live Audio SSB Interview.

Architecture (Direct Frontend → FastAPI):
  1. Frontend sends Supabase JWT → POST /interview/ws-token (JWT verified by FastAPI)
  2. FastAPI validates JWT via JWKS, creates a short-lived one-time token → returns { token, ttl }
  3. Frontend connects to WS /interview/ws?token=xxx  (NO JWT/X-API-Key needed on WS)
  4. FastAPI validates & consumes the one-time token → bridges audio between browser ↔ Gemini
  5. POST /interview/analyze → JWT-protected, runs final OLQ analysis on completed transcript

Security Summary:
  - /ws-token  → Depends(get_current_user)  — JWT verified via Supabase JWKS
  - /ws        → One-time token auth        — prevents replay attacks
  - /analyze   → Depends(get_current_user)  — JWT verified via Supabase JWKS
"""

import os
from fastapi import APIRouter, HTTPException, Security, WebSocket
from fastapi.security import APIKeyHeader
from langsmith import traceable

from interview.interviewer.service.service import handle_live_interview
from interview.interviewer.token_manager.token_manager import create_session_token, validate_and_consume_token
from interview.interviewer.model.schemas import InterviewAnalysisRequest, InterviewAnalysisResponse, WsTokenRequest
from interview.analyzer.service.agent import run_final_analysis
from security import get_current_user, verify_payment_jwt
from fastapi import Depends

router = APIRouter(prefix="/interview", tags=["Interview"])


@router.post("/ws-token")
async def create_ws_token(
    req: WsTokenRequest = WsTokenRequest(),
    user_id: str = Depends(get_current_user),
    payment_payload: dict = Depends(verify_payment_jwt),
):
    """
    Generate a one-time WebSocket token.

    Requires:
      - Supabase JWT (Authorization: Bearer ...)  — who are you?
      - Payment JWT  (X-Payment-Token: ...)       — did you pay?

    Both tokens must belong to the same user.
    """
    # Anti-fraud: both tokens must belong to the same user
    if user_id != payment_payload.get("sub"):
        raise HTTPException(status_code=403, detail="Token mismatch: payment and auth user IDs differ")

    # Verify the payment was for the correct agent
    if payment_payload.get("session") != "interview":
        raise HTTPException(status_code=403, detail="Payment token is not valid for this agent")

    candidate_id = req.candidate_id or user_id
    if not candidate_id:
        raise HTTPException(status_code=400, detail="Missing candidate_id in token")

    token = create_session_token(candidate_id=candidate_id)
    return {"token": token, "ttl": 300}


@router.websocket("/ws")
async def interview_websocket(ws: WebSocket, token: str = ""):
    """
    Browser connects here directly after obtaining a one-time token.
    """
    is_valid, candidate_id = validate_and_consume_token(token)
    if not is_valid:
        await ws.close(code=4001, reason="Invalid or expired token")
        return

    await ws.accept()
    await handle_live_interview(ws, candidate_id)


@router.post("/analyze")
async def analyze_interview(
    req: InterviewAnalysisRequest,
    user_id: str = Depends(get_current_user),
):
    """
    Run final OLQ analysis on a completed interview.

    The session_id must correspond to a session whose transcript is stored in Redis.
    Call this after the WebSocket session has ended.

    Returns a comprehensive 15-OLQ assessment with recommendation.
    """

    result = await run_final_analysis(
        session_id=req.session_id,
        candidate_id=req.candidate_id,
    )

    if not result.get("success"):
        raise HTTPException(
            status_code=400,
            detail=result.get("error", "Analysis failed"),
        )

    return result
