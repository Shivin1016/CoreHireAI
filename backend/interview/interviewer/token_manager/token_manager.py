import time
import uuid
from typing import Optional

# Token store  {token_str: {"created_at": float}}
_session_tokens: dict[str, dict] = {}
TOKEN_TTL_SECONDS = 300  # 5 minutes

def cleanup_tokens() -> None:
    now = time.time()
    expired = [t for t, v in _session_tokens.items() if now - v["created_at"] > TOKEN_TTL_SECONDS]
    for t in expired:
        del _session_tokens[t]

def create_session_token(candidate_id: str = None) -> str:
    """Creates a new one-time token."""
    token = str(uuid.uuid4())
    _session_tokens[token] = {"created_at": time.time(), "candidate_id": candidate_id}
    cleanup_tokens()
    return token

def validate_and_consume_token(token: str) -> tuple[bool, Optional[str]]:
    """Validate a one-time token and remove it so it can't be reused."""
    cleanup_tokens()
    entry = _session_tokens.pop(token, None)
    if entry is None:
        return False, None
    if time.time() - entry["created_at"] > TOKEN_TTL_SECONDS:
        return False, None
    return True, entry.get("candidate_id")
