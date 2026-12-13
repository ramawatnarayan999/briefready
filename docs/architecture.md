# Architecture

BriefReady is a React and TypeScript single-page application built with Vite. It has a browser-local rules analyser and can optionally use a FastAPI service.

## Browser

- src/App.tsx owns request, review, note, rejection, draft and theme state.
- src/lib/normalize.ts normalizes line endings and whitespace and enforces a 6,000-character input ceiling.
- src/lib/analyser.ts applies deterministic local patterns and phrase/date helpers.
- src/lib/api.ts selects local analysis or POSTs to the configured API, validates the response and uses local rules as a fallback.
- src/lib/validate.ts checks quoted evidence and source offsets before displaying findings.
- src/lib/drafts.ts derives a brief, checklist and clarification questions from validated items.
- src/components contains shared header and summary elements.

## Optional server

FastAPI exposes health and analysis routes. routes.py applies request rate limiting and gates provider calls on request consent and server configuration. analyzer.py supplies server-side rules; evidence.py validates evidence and computes UTF-16 code-unit offsets. groq_provider.py masks contact information, calls the configured Groq model, remaps evidence spans and validates candidates.

## Data flow

The browser holds the pasted text and editable state in memory. Local mode does not send it over the network. API mode sends text to the configured BriefReady endpoint. Provider forwarding happens only after explicit user opt-in and when server-side AI is enabled and credentials are configured. Submitted requests are not written to persistent storage by the API.

## Configuration

VITE_API_URL is a public endpoint setting. GROQ_API_KEY is a backend-only secret. AI_ENABLED and GROQ_MODEL control server-side provider availability and model selection. The model defaults to llama-3.3-70b-versatile. The selected theme is stored in localStorage under briefready-theme.

## Deployment

Build the static frontend with npm ci and npm run build. Vite writes output to dist. The backend installs backend/requirements.txt and launches with Uvicorn from the repository root using --app-dir backend, or from backend/ with app.main:app.
