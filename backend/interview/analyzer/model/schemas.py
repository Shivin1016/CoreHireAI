from pydantic import BaseModel, Field
from typing import List, Optional

class OLQScore(BaseModel):
    name: str = Field(description="Name of the Officer Like Quality")
    score: int = Field(description="Score from 1 to 10", ge=0, le=10)
    observation: str = Field(description="Brief reason for the score")

class InterviewAnalysis(BaseModel):
    overall_summary: str = Field(description="Detailed overview of the candidate's performance")
    olq_scores: List[OLQScore] = Field(description="Scores for the 15 standard OLQs")
    strengths: List[str] = Field(description="List of key strengths identified")
    weaknesses: List[str] = Field(description="List of areas for improvement")
    recommendation: str = Field(description="Final recommendation: Recommend, Do Not Recommend, or Borderline")
    justification: str = Field(description="Short technical justification for the recommendation")
