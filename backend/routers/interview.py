from fastapi import APIRouter, Depends, HTTPException, WebSocket, status
from sqlalchemy.orm import Session
from typing import Optional

import models, schemas
from database import get_db
from auth import get_current_user

# Import the logic from our new interview package
from interview.interviewer.service.service import handle_live_interview
from interview.interviewer.token_manager.token_manager import create_session_token, validate_and_consume_token
from interview.interviewer.model.schemas import InterviewAnalysisRequest, WsTokenRequest
from interview.analyzer.service.agent import run_final_analysis

router = APIRouter(
    prefix="/interview",
    tags=["interview"],
)

@router.post("/ws-token")
async def create_ws_token(
    req: WsTokenRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Generate a one-time WebSocket token for an interview.
    Ensures the user is shortlisted for a job.
    """
    # Verify the user has a shortlisted application
    application = db.query(models.Application).filter(
        models.Application.user_id == current_user["sub"],
        models.Application.status == "shortlisted"
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be shortlisted for a job to start an interview session."
        )

    token = create_session_token(candidate_id=current_user["sub"])
    return {"token": token, "ttl": 300}

@router.websocket("/ws")
async def interview_websocket(ws: WebSocket, token: str = ""):
    """
    WebSocket endpoint for the live AI interview.
    """
    is_valid, candidate_id = validate_and_consume_token(token)
    if not is_valid:
        await ws.close(code=4001, reason="Invalid or expired token")
        return

    await ws.accept()
    # handle_live_interview handles the Gemini Live relay
    await handle_live_interview(ws, candidate_id)

@router.post("/analyze")
async def analyze_interview(
    req: InterviewAnalysisRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Run final analysis on a completed interview session.
    """
    result = await run_final_analysis(
        session_id=req.session_id,
        candidate_id=req.candidate_id or current_user["sub"],
    )

    if not result.get("success"):
        raise HTTPException(
            status_code=400,
            detail=result.get("error", "Analysis failed"),
        )
        
    # Update the application with interview results
    application = db.query(models.Application).filter(
        models.Application.user_id == (req.candidate_id or current_user["sub"]),
        models.Application.status == "shortlisted"
    ).first()
    
    if application:
        application.interview_status = "completed"
        # Extract score from analysis if available (OLQ assessment)
        # For now we'll just mark it completed
        db.commit()

    return result
