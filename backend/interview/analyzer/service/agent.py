"""
Final Analysis Agent — LangGraph post-interview OLQ evaluator.

Runs after the interview ends. Takes the complete transcript from Redis
and produces a comprehensive 15-OLQ assessment with recommendation.
"""

import json
import logging
from typing import TypedDict, Optional

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import StateGraph, END
from langsmith import traceable

from interview.analyzer.prompt.prompt import FINAL_ANALYSIS_SYSTEM_PROMPT, FINAL_ANALYSIS_HUMAN_PROMPT
from interview.analyzer.model.schemas import InterviewAnalysis
from interview.redis_client import get_transcript, get_transcript_length, get_session_meta

logger = logging.getLogger(__name__)


# ── LLM setup ──
def _get_analysis_llm():
    primary = ChatGoogleGenerativeAI(
        model="gemini-3.1-flash-lite-preview",
        temperature=0.2,
    )
    fallback1 = ChatGoogleGenerativeAI(
        model="gemini-2.5-flash-lite",
        temperature=0.2,
    )
    fallback2 = ChatGoogleGenerativeAI(
        model="gemini-3.1-flash-lite-preview",
        temperature=0.2,
    )
    return primary.with_fallbacks([fallback1, fallback2]).with_structured_output(InterviewAnalysis)


_analysis_prompt = ChatPromptTemplate.from_messages([
    ("system", FINAL_ANALYSIS_SYSTEM_PROMPT),
    ("human", FINAL_ANALYSIS_HUMAN_PROMPT),
])


# ── LangGraph State ──
class AnalysisState(TypedDict):
    session_id: str
    candidate_id: Optional[str]
    full_transcript: str
    piq_data: str
    exchange_count: int
    analysis: Optional[InterviewAnalysis]
    error: Optional[str]


# ── Graph Nodes ──
async def load_transcript(state: AnalysisState) -> dict:
    """Load the full transcript from Redis."""
    session_id = state["session_id"]
    try:
        entries = await get_transcript(session_id)
        exchange_count = len(entries)

        if exchange_count == 0:
            return {
                "full_transcript": "",
                "exchange_count": 0,
                "error": "No transcript found for this session",
            }

        lines = []
        for entry in entries:
            speaker = "IO" if entry["speaker"] == "IO" else "Candidate"
            lines.append(f"[{speaker}]: {entry['text']}")

        full_transcript = "\n".join(lines)
        
        # Load PIQ data from session meta
        piq_str = "No PIQ data provided."
        try:
            meta = await get_session_meta(session_id)
            if meta and meta.get("piq_data"):
                piq_str = json.dumps(meta["piq_data"]) if isinstance(meta["piq_data"], dict) else str(meta["piq_data"])
        except Exception as meta_err:
            logger.warning(f"[FinalAgent] Could not load session meta: {meta_err}")

        logger.info(f"[FinalAgent] Loaded transcript: {exchange_count} entries")
        return {
            "full_transcript": full_transcript,
            "piq_data": piq_str,
            "exchange_count": exchange_count,
            "error": None,
        }
    except Exception as e:
        logger.error(f"[FinalAgent] Failed to load transcript: {e}")
        return {
            "full_transcript": "",
            "exchange_count": 0,
            "error": f"Failed to load transcript: {e}",
        }


async def run_analysis(state: AnalysisState) -> dict:
    """Run the OLQ analysis LLM on the full transcript."""
    if state.get("error"):
        return {}

    llm = _get_analysis_llm()
    chain = _analysis_prompt | llm

    try:
        result: InterviewAnalysis = await chain.ainvoke({
            "full_transcript": state["full_transcript"],
            "piq_data": state.get("piq_data", "No PIQ data provided."),
            "exchange_count": state["exchange_count"],
        })
        logger.info(
            f"[FinalAgent] ✅ Analysis complete — "
            f"Recommendation: {result.recommendation}"
        )
        return {"analysis": result}
    except Exception as e:
        logger.error(f"[FinalAgent] ❌ Analysis LLM failed: {e}")
        return {"error": f"Analysis failed: {e}"}


def should_analyze(state: AnalysisState) -> str:
    """Conditional: only run analysis if transcript loaded successfully."""
    if state.get("error") or state.get("exchange_count", 0) == 0:
        return "skip"
    return "analyze"


# ── Build the Graph ──
def build_analysis_graph():
    graph = StateGraph(AnalysisState)

    graph.add_node("load_transcript", load_transcript)
    graph.add_node("run_analysis", run_analysis)

    graph.set_entry_point("load_transcript")
    graph.add_conditional_edges(
        "load_transcript",
        should_analyze,
        {
            "analyze": "run_analysis",
            "skip": END,
        }
    )
    graph.add_edge("run_analysis", END)

    return graph.compile()


analysis_graph = build_analysis_graph()


# ── Public API ──
@traceable(
    name="Interview Final OLQ Analysis",
    run_type="chain",
    tags=["interview", "final-analysis", "olq", "production"],
)
async def run_final_analysis(
    session_id: str,
    candidate_id: Optional[str] = None,
) -> dict:
    """
    Run complete OLQ analysis on a finished interview.
    Loads transcript from Redis, runs LangGraph analysis pipeline.
    
    Returns dict with analysis result or error.
    """
    result = await analysis_graph.ainvoke({
        "session_id": session_id,
        "candidate_id": candidate_id,
        "full_transcript": "",
        "piq_data": "",
        "exchange_count": 0,
        "analysis": None,
        "error": None,
    })

    if result.get("error"):
        return {"success": False, "error": result["error"]}

    analysis = result.get("analysis")
    if not analysis:
        return {"success": False, "error": "Analysis produced no result"}

    return {
        "success": True,
        "session_id": session_id,
        "candidate_id": candidate_id,
        "exchange_count": result["exchange_count"],
        "analysis": analysis.model_dump(),
    }
