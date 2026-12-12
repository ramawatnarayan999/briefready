from collections import defaultdict, deque
import logging
import os
import time
from fastapi import APIRouter, HTTPException, Request
from app.schemas import AnalyzeRequest, AnalyzeResponse
from app.analyzer import analyze_text
from app.groq_provider import analyze_with_groq

router = APIRouter()
logger = logging.getLogger("briefready.api")

_REQUEST_LOG: dict[str, deque[float]] = defaultdict(deque)
_WINDOW_SECONDS = 60.0

def reset_rate_limit() -> None:
    """Clear in-memory rate-limit counters (used by tests)."""
    _REQUEST_LOG.clear()

def _enforce_rate_limit(request: Request) -> None:
    raw_limit = os.getenv("BRIEFREADY_RATE_LIMIT_PER_MIN", "30").strip()
    try:
        limit = int(raw_limit)
    except ValueError:
        limit = 30
    if limit <= 0:
        return

    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = _REQUEST_LOG[client_ip]
    while bucket and now - bucket[0] >= _WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= limit:
        retry_after = max(1, int(_WINDOW_SECONDS - (now - bucket[0])) + 1)
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before submitting another request.",
            headers={"Retry-After": str(retry_after)},
        )
    bucket.append(now)

@router.get("/health")
def api_health():
    configured = bool(os.getenv("GROQ_API_KEY", "").strip())
    return {
        "status": "ok",
        "service": "briefready-api",
        "llm_configured": configured,
        "provider": "groq" if configured else "rules",
    }

@router.post("/analyse", response_model=AnalyzeResponse)
async def analyse(payload: AnalyzeRequest, request: Request) -> AnalyzeResponse:
    _enforce_rate_limit(request)
    if os.getenv("GROQ_API_KEY", "").strip():
        try:
            result = await analyze_with_groq(payload.text)
            notice = "AI-assisted analysis. Verify every finding and quoted passage before relying on it."
            if result.dropped:
                noun = "item" if result.dropped == 1 else "items"
                verb = "was" if result.dropped == 1 else "were"
                notice = f"{result.dropped} ungrounded AI {noun} {verb} dropped. {notice}"
            return AnalyzeResponse(
                items=result.items,
                engine="groq",
                notice=notice,
            )
        except Exception:
            # Never expose provider errors, response bodies, or credentials to clients.
            logger.warning("Groq analysis failed; using rules-only fallback.", exc_info=False)
            return AnalyzeResponse(
                items=analyze_text(payload.text),
                engine="rules-v1",
                notice="Groq was unavailable or returned unusable findings. Showing rules-only analysis instead.",
            )
    return AnalyzeResponse(
        items=analyze_text(payload.text),
        engine="rules-v1",
        notice="GROQ_API_KEY is not configured. Showing rules-only analysis.",
    )
