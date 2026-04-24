"""
Pydantic schemas (models) for the Interview router endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

from interview.analyzer.model.schemas import InterviewAnalysis


class WsTokenRequest(BaseModel):
    """Request body for POST /interview/ws-token."""
    candidate_id: Optional[str] = Field(default=None, description="Candidate ID from JWT")


class InterviewAnalysisRequest(BaseModel):
    """Request body for POST /interview/analyze."""
    session_id: str = Field(description="Redis session ID containing the transcript")
    candidate_id: Optional[str] = Field(default=None, description="Optional candidate identifier")


class InterviewAnalysisResponse(BaseModel):
    """Full response including metadata."""
    session_id: str
    candidate_id: Optional[str] = None
    analysis: InterviewAnalysis
    transcript_length: int = 0
    analyzed_at: datetime = Field(default_factory=datetime.utcnow)
