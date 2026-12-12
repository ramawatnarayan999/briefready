# BriefReady Backend

FastAPI service with Groq-powered analysis and a deterministic rules-only fallback.

## Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set GROQ_API_KEY to your newly rotated key.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health: `http://127.0.0.1:8000/health` (`status`, `service`, `llm_configured`, `provider`)
- API docs: `http://127.0.0.1:8000/docs`
- Analysis: `POST http://127.0.0.1:8000/analyse`

Run tests from `backend/`:

```bash
.venv/bin/pytest -v
```

`backend/pytest.ini` configures `pythonpath = .` automatically.

## Provider behaviour

When `GROQ_API_KEY` is configured, `/analyse` calls Groq's OpenAI-compatible chat completions API (`GROQ_MODEL`, defaulting to `llama-3.3-70b-versatile`). If the key is absent, the provider errors, or no verifiable findings survive validation, `/analyse` falls back to `app/analyzer.py` (`rules-v1`).

Groq credentials remain server-side in `backend/.env` or hosting environment secrets. Never place them in `VITE_*` variables, frontend code, or source control.

## Evidence integrity and offsets

- `AnalyzeRequest` preserves leading and trailing whitespace (`extra="forbid"`, non-blank `1..6000` chars) so returned offsets match the frontend string.
- Both `analyzer.py` and `groq_provider.py` compute **UTF-16 code-unit offsets** (`to_utf16_offset` in `app/evidence.py`) so JavaScript `text.slice(start, end)` matches verbatim even when requests contain emojis or non-BMP Unicode characters.
- Model-supplied offsets are ignored; quotes are matched verbatim against non-overlapping spans in the original brief.
- `missing` items that fabricate a non-null quote or offset are rejected (and counted in the response `notice`) rather than silently sanitized.
- The frontend performs independent Zod and UTF-16 offset validation on every item returned.

## Security, privacy, and deployment

- **Abuse controls:** Includes an in-memory per-IP sliding-window rate limiter on `POST /analyse` (`BRIEFREADY_RATE_LIMIT_PER_MIN`, default `30`), a raw HTTP body-size cap (`BRIEFREADY_MAX_BODY_BYTES`, default `32768`, returning `413`), and security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` on `/analyse`).
- **Multi-worker note:** The built-in rate limiter is per-process in memory; behind multiple workers or replicas, add a reverse-proxy/WAF or shared Redis limiter.
- **Privacy:** Submitted request text is sent to Groq when `GROQ_API_KEY` is configured. This service does not persist request text. Do not submit confidential client briefs without permission and review of Groq's current data terms.
