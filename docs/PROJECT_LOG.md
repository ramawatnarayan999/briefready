# BriefReady — Project Log

This is an append-only record of project work. Add new dated entries at the top; do not rewrite or remove previous entries. Record verified facts, commands, outcomes, decisions, failures and unresolved work. Never include API keys, passwords, tokens or private client briefs.

## Current status board — 2026-12-12 (after audit & remediation)

| Area | Status | Notes |
|---|---|---|
| Frontend implementation | Updated & hardened | Strict TS, controlled/uncontrolled `contentEditable` fixes, brief/draft sync, `api.ts` timeout + notice/source preservation, consolidated `App.css` contrast/40px target fixes. |
| Evidence-first workflow | Implemented & verified | UTF-16 offset alignment across frontend & backend; negation guard; non-integer & negative-slice rejection. |
| Frontend build | Verified pass | `npm run build` passed cleanly into `dist/` (627ms) with `strict: true` TypeScript. |
| Frontend unit tests | Verified pass | **67/67 tests passed** across 3 files (`npm test`). |
| Frontend E2E | Verified pass | **33/33 passed** (`npm run e2e`) + **3/3 passed** (`npm run e2e:api`). |
| FastAPI backend | Hardened & verified | Preserves whitespace, computes UTF-16 offsets, enforces 32 KB body cap + 30/min IP rate limit + security headers, rejects fabricated missing quotes; `backend/requirements.txt` & `backend/pytest.ini` added. |
| Backend tests | Verified pass | **12/12 tests passed** (`cd backend && .venv/bin/pytest -v`). |
| GitHub Pages workflow | Prepared, not deployed | `.github/workflows/pages.yml`; subpath `VITE_BASE` build verified. |
| Backend hosting | Not deployed | Must be hosted separately from GitHub Pages. |
| Git remote / first commit | Ready to commit | Ownership restored to `nr`; `./prepare_github.sh` passed with **0 warnings**; no commits or remote yet. |
| Licence | Selected | MIT License added at `LICENSE`. |
| Secrets | Local env files ignored | Previously shared Groq key must still be revoked/replaced before public deployment. |

---

## 2026-12-12 — Full project audit, fixes, and documentation sync

**Request:** Perform a full read-only audit of BriefReady across frontend, backend, security, tests, deployment, and handoff docs; then apply all approved fixes and update all markdown files.

**Key fixes implemented:**
- **Repo/tooling:** Added MIT `LICENSE`; moved root `requirements.txt` to `backend/requirements.txt`; added `backend/pytest.ini` (`pythonpath = .`); updated `prepare_github.sh` to detect root-owned `.git`/`dist`/`test-results`/`backend/.venv` and pass `-c safe.directory`.
- **Backend (`backend/app/`):** Removed `str_strip_whitespace=True` from `AnalyzeRequest` so offsets match untrimmed frontend strings; added UTF-16 offset conversion and bounds checks in `evidence.py`; hardened `groq_provider.py` (non-overlapping quote matching, `qkey` guidance, safe extra-field stripping, strict rejection + drop counting for fabricated `missing` quotes); expanded `analyzer.py` with signature parity, negation guard, and Fixture C parity; removed duplicate `/health` route in `main.py`; added raw body-size limit (`BRIEFREADY_MAX_BODY_BYTES=32768`), security headers, and per-IP rate limiting (`BRIEFREADY_RATE_LIMIT_PER_MIN=30`) in `routes.py`.
- **Frontend (`src/`):** Enabled `"strict": true` in `tsconfig.app.json` and `tsconfig.node.json`; added integer offset check in `validate.ts`; added 25s `AbortController` timeout and backend `source`/`notice` preservation in `api.ts`; added negation guard and fixed `Best` signature / `content` owner checks in `analyser.ts`; handled `user-added` fallback questions in `drafts.ts`; made `Header.tsx`, `RequestInput`, and `#privacy` copy accurate when `VITE_API_URL` is configured; fixed `App.tsx` reducer types, `Note`/`EditableSpan` `contentEditable` DOM sync, brief sync on user-added items while preserving manual brief edits, `DocumentPane` selection across `<sup>` tags, and dark `theme-color` (`#0D1114`); consolidated `App.css` and fixed WCAG AA contrast, 40px+ touch targets, mobile header visibility, and label geometry.
- **Tests:** Expanded `backend/tests/test_api.py` (6 -> 12 tests), `src/lib/lib.test.ts`, `src/lib/integrity.test.ts`, and `src/lib/ui.test.tsx` (62 -> 67 unit tests); updated `playwright.api.config.ts` (`--bypass-lock`) and aligned E2E assertions with `6,000 / 6,000` and the reference-led visual system.

**Verification run:**
- `cd /home/nr/briefready-frontend && npm test`: **67/67 passed**.
- `cd /home/nr/briefready-frontend && npm run build`: **passed** (627ms into `dist/`, `strict: true`).
- `cd /home/nr/briefready-frontend && ./prepare_github.sh`: **0 warnings**.
- `cd /home/nr/briefready-frontend && npm run e2e`: **33/33 passed**.
- `cd /home/nr/briefready-frontend && npm run e2e:api`: **3/3 passed**.
- `cd /home/nr/briefready-frontend/backend && .venv/bin/pytest -v`: **12/12 passed**.

---

## Current status board — 2026-12-12

| Area | Status | Notes |
|---|---|---|
| Frontend implementation | Done for current scope | React + TypeScript + Vite application is present. |
| Evidence-first workflow | Implemented | Confirmed / Unclear / Missing with source validation and local fallback. |
| Frontend build | Verified pass | Latest recorded `npm run build` passed. |
| Frontend unit tests | Verified pass | 62/62 tests passed across 3 files. |
| Frontend E2E | Needs fresh verification | Older notes record passing runs; not re-run for this handoff. |
| FastAPI backend | Implemented, deployment pending | Groq provider plus rules-only fallback. |
| Backend tests | Needs verification | No latest test result recorded here. |
| GitHub Pages workflow | Prepared, not deployed | `.github/workflows/pages.yml`; requires GitHub Actions Pages source. |
| Backend hosting | Not deployed | Must be hosted separately from GitHub Pages. |
| API connection in production | Not configured | Requires backend URL, CORS origin and GitHub Actions variable `VITE_API_URL`. |
| Git remote / first commit | Not done at last inspection | Recheck before publishing. |
| Licence | Decision pending | No LICENSE file; do not choose on user's behalf. |
| Secrets | Local env files ignored | Previously shared Groq key must be revoked/replaced before deployment. |

---

## 2026-12-12 — AI handoff documentation created

**Request:** Create a complete project handoff and a persistent project work log so a different AI assistant or developer can continue without relying on the current chat.

**Files created:**
- `docs/HANDOFF.md` — product purpose, architecture, actual repository layout, frontend modules, non-negotiable evidence rules, backend routes and environment variables, local setup, tests, publishing flow, risks, known gaps, and next-agent instructions.
- `docs/PROJECT_LOG.md` — current status board and append-only record of work.

**Inspection performed:**
- Inspected the repository tree and read the main README, older AI handoff notes, project instruction file, backend README, package manifest, FastAPI app setup, and API routes.
- Reconciled conflicting historical descriptions: the current backend is a FastAPI service with an optional Groq provider and rules-only fallback; current documented routes are `/`, `/health`, and `/analyse`. No `/drafts` route is claimed.
- Recorded that GitHub Pages hosts only the static frontend; the FastAPI service requires separate hosting for public AI.
- Recorded the environment-variable boundary: Groq credentials stay server-side; `VITE_API_URL` is a public API URL, not a secret.
- Included the known warning that the previously shared Groq key should be revoked and replaced before public deployment. No key value is recorded.

**Verification status:**
- Directory creation and both documentation writes were accepted by Desktop Commander.
- The content was based on current files plus the latest verified build, test and publishing-preparation results already recorded for this project.
- No application source, backend code, environment files, Git history, remotes, or deployment settings were changed by this documentation task.
- No tests were run for this documentation-only change.

**Remaining work:** Re-read both new files to verify saved contents; then, if desired, run the backend tests and a fresh frontend E2E suite before publishing. Do not commit or push without an explicit user request.

---
