# BriefReady architecture

## Overview

BriefReady is a React + TypeScript single-page frontend built with Vite. It supports a browser-local rules analyser and an optional FastAPI backend with an optional Groq provider.

## Frontend flow

1. `src/App.tsx` owns request, analysis, note, rejection, draft and theme UI state.
2. `src/lib/normalize.ts` applies the existing request normalization and 6,000-character limit.
3. `src/lib/api.ts` calls `analyse()` locally when `VITE_API_URL` is absent; otherwise it posts to `/analyse` with `use_ai` and `ai_consent` false by default, validates the response shape and falls back to local rules if the server response is unusable.
4. `src/lib/analyser.ts` extracts candidate evidence using local patterns and date parsing.
5. `src/lib/validate.ts` validates evidence quotations and offsets against the original text.
6. `src/lib/drafts.ts` builds the brief, checklist and questions from validated items.
7. `src/components/Header.tsx` and `src/components/Summary.tsx` provide shared interface pieces.

## Backend flow

- `backend/app/main.py` configures FastAPI, CORS, request-size limits and security headers.
- `backend/app/routes.py` exposes `/health` and `POST /analyse`, applies an in-memory rate limit and permits Groq only when the request explicitly has both consent flags true and backend AI settings/key are available.
- `backend/app/groq_provider.py` calls the configured provider using a server-side environment variable.
- `backend/app/analyzer.py`, `evidence.py` and `schemas.py` normalize and validate backend findings.

## API contract

`POST /analyse` accepts `{ "text": "...", "use_ai": false, "ai_consent": false }` by default and returns items, engine and notice. `GET /health` reports provider, model, `ai_available`, `ai_notice` and `zdr_confirmed`.

## Configuration and privacy

- `VITE_API_URL` is a public frontend endpoint setting, not a secret.
- `AI_PROVIDER`, `GROQ_MODEL` (or `AI_MODEL`), `AI_ENABLED` and `AI_ZDR_CONFIRMED` configure provider/model/availability and the verified ZDR notice. `GROQ_API_KEY` belongs only in the backend environment and must never be committed or exposed as a Vite variable.
- Local mode makes no backend request. API mode sends submitted text to the configured BriefReady server. AI is only forwarded to Groq when both request consent flags and server settings/key are true. Email, phone and URL spans are replaced with same-length redaction blocks before the provider call; returned offsets are mapped to original text and evidence-validated. Backend routes do not write submitted requests to persistent storage.
- The frontend stores the selected theme in localStorage under `briefready-theme`.

## Deployment

The frontend can be built with `npm ci && npm run build`; static output is in `dist`. The backend installs `backend/requirements.txt` and starts with `uvicorn app.main:app --host 0.0.0.0 --port $PORT` from `backend/`.
