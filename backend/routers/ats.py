from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import List
from core import run_chain

router = APIRouter(
    prefix="/ats",
    tags=["ATS Agent"],
)

class ScoreRequest(BaseModel):
    resume_text: str = Field(..., description="Full text of the candidate's resume")
    jd_text: str = Field(..., description="Full text of the job description")

class ScoreResponse(BaseModel):
    overall_score: int = Field(description="Weighted score 0–100")
    keyword_match_pct: int = Field(description="0–100")
    formatting_pct: int = Field(description="0–100")
    relevance_pct: int = Field(description="0–100")
    matched_keywords: List[str] = Field(description="Keywords found in resume")
    missing_keywords: List[str] = Field(description="Important JD keywords absent in resume")
    score_label: str = Field(description="Strong match | Moderate match | Weak match")
    summary: str = Field(description="2-sentence plain-English explanation")

ATS_PROMPT = """
You are the ATS Scoring Agent for CoreHire AI.

Evaluate the resume against the JD on three dimensions:
  1. KEYWORD_MATCH  (0-100): Required skills/keywords from JD present in resume.
  2. FORMATTING     (0-100): ATS-friendly structure (standard headings, no tables/graphics, bullet points).
  3. JD_RELEVANCE   (0-100): Experience and role history alignment with the JD domain and seniority.

SCORING FORMULA: overall_score = round(keyword_match*0.40 + formatting*0.30 + relevance*0.30)
LABEL RULES: overall >= 75 → "Strong match" | 55-74 → "Moderate match" | <55 → "Weak match"

Resume:
{resume}

Job Description:
{jd}
"""

@router.post("/score", response_model=ScoreResponse)
async def ats_score(req: ScoreRequest):
    """Score a resume against a job description using ATS criteria."""
    return run_chain(ATS_PROMPT, {"resume": req.resume_text, "jd": req.jd_text}, ScoreResponse)
