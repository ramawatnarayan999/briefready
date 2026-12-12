# Testing

## Commands

From the repository root:

- `npm test` — Vitest unit and component tests.
- `npm run build` — TypeScript build and Vite production build.
- `npm run e2e` — Playwright frontend acceptance tests.
- `npm run e2e:api` — Playwright API-mode tests.

From `backend/` with its virtual environment active:

- `pytest -q` — FastAPI backend tests.

## Coverage areas

The suite covers analyser fixtures, quote and offset integrity, draft generation, editable findings, rejection and restoration, clipboard actions, keyboard navigation, theme persistence, responsive layouts, local-mode request isolation, warning states, API fallback and axe serious/critical accessibility findings.

Exact current run counts and known unverified gates are recorded in `docs/COMPLIANCE.md` and `docs/PROJECT_LOG.md`. Do not infer a pass from the existence of a test; run it and record its result.
