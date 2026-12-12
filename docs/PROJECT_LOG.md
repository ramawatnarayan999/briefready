# BriefReady — Project Log

This is an append-only record of project work. Add new dated entries at the top; do not rewrite or remove previous entries. Record verified facts, commands, outcomes, decisions, failures and unresolved work. Never include API keys, passwords, tokens or private client briefs.

## 2026-12-12 — AI opt-in, privacy, floating drafts and final verification

**UTC:** 2026-12-12 13:43:57 UTC  
**Request:** Implement the AI-consent, masking, privacy, floating Drafts, acceptance-test, local-run and next-workstream instructions. Preserve the approved visual system; no commit or push.

### Changes
- **S1:** Removed the textarea's old pseudo-element margin rule and margin-line treatment. No margin-line token remains. Textarea computes to background-image none, 32px left/right padding, 20px radius, 1.5px strong border, shadow and focus ring.
- **S2 / AI opt-in:** Added an ephemeral AI switch, Off by default on every load, plus inline provider notice and required checkbox confirmation. Cancel leaves it off; focus enters and returns from the panel. The switch is disabled when /health ai_available is false. Consent is not written to localStorage or sessionStorage.
- **Backend consent gate:** use_ai and ai_consent are optional false-by-default request fields. Groq runs only when both are true, AI_ENABLED=true, AI_PROVIDER=groq, and a server-side key exists. /health reports provider, model, ai_available, ai_notice and zdr_confirmed; AI_ZDR_CONFIRMED defaults false.
- **PII masking:** Email addresses, phone-like strings and URLs are replaced with same-length redaction blocks before the provider request. Returned masked quote spans are mapped back to original source and checked by the existing evidence validator; unmatched AI items are dropped. The source tag is ai.
- **Honest privacy copy:** Browser-only, server rules-only and consented AI states each have distinct copy. The AI line names Groq and makes no provider-storage promise. AI result badges reflect the response engine. Removing AI suggestions filters only source === ai, then rebuilds the brief, summary, evidence count and drafts.
- **S3:** Added the fixed Drafts button with IntersectionObserver threshold 0.15, focus-to-active-tab, Enter/Space support, reduced-motion behaviour, phone field-focus hiding and collision avoidance for the AI switch, privacy line, Analyse button, notes, AI result line and sample chips.
- **Next 3 unfinished work items:** added a live evidence line; the run reducer validates against the exact request snapshot that produced its result, preventing stale results from being treated as current; Markdown export has a complete bundle heading and print view renders all drafts, not only the active tab.
- Updated provider/model docs, privacy disclosure, design guideline/story and compliance map. No Gemini provider claims remain in the provider disclosure.

### Groq documentation checked — 2026-12-12
- Read [Your Data in GroqCloud](https://console.groq.com/docs/your-data): inference inputs/outputs are not retained by default; Groq may temporarily log them for reliability troubleshooting or suspected-abuse investigations for up to 30 days. ZDR in Data Controls disables that exception. Usage metadata is retained but does not contain customer inputs/outputs.
- Read [Groq Privacy Policy](https://groq.com/privacy-policy): its general policy excludes Cloud Services Customer Data from its scope; that data is governed by the Services Agreement and Data Processing Addendum. The UI notice therefore uses the specific Your Data page and cautious wording, not an unconditional no-retention claim.
- Actual account ZDR configuration was not accessible. /health reports zdr_confirmed=false. Do not set AI_ZDR_CONFIRMED=true until ZDR is enabled and confirmed in the Groq console.

### Verification
- Backend: **18 passed**, 1 upstream Starlette/httpx deprecation warning. Includes default/no-consent zero-provider-call checks, consented one-call check, settings gate, health/model/ZDR, no-text-in-logs and masked outbound request/original quote restoration.
- Frontend unit: **72 passed** across 4 files.
- Build: **passed** with VITE_API_URL=https://briefready-bof0.onrender.com.
- Main Playwright: **50/50 passed**; includes P1–P11, G1–G10, responsive/overflow, axe, motion, CLS, performance and print/export checks.
- AI-consent Playwright: **2/2 passed**; checks T1–T6, consent flags, storage, AI removal, privacy in light/dark, axe serious/critical audit in both themes, keyboard Space/Enter and phone focus. The provider endpoint was mocked; no live Groq inference was sent.
- Print/export Playwright: **1/1 passed** as part of the 50-test main run.
- API E2E: **3/3 passed**.
- P1–P11: **11/11 passed** in the main browser run. Compliance table updated with T1–T9 and current counts.
- Screenshots: **20** captured and visually reviewed in screenshots/after-ai/ (five states × light/dark × 1280/390).
- Local frontend and backend both returned HTTP 200. A real browser session at localhost:5173 fetched localhost:8000/health cross-origin (200), opened the consent panel, kept the switch off and produced zero browser errors. The frontend Vite process has VITE_API_URL=http://localhost:8000; backend /health reports Groq available and ZDR unconfirmed.

### Runtime and boundaries
- Frontend left running: http://localhost:5173/
- Backend left running: http://localhost:8000/health
- LAN frontend: http://192.168.12.132:5173/
- No production deploy, Git commit or Git push was performed. No API key was printed or logged.
- The live Groq endpoint, account's actual ZDR toggle and production deployment remain unverified.

### Files changed in this workstream
src/App.tsx, src/App.css, src/lib/api.ts, src/lib/privacy.ts, src/lib/privacy.test.ts, src/lib/integrity.test.ts, backend/app/routes.py, backend/app/schemas.py, backend/app/groq_provider.py, backend/tests/test_api.py, e2e/ai-consent.spec.ts, e2e/print-export.spec.ts, e2e/features.spec.ts, playwright.config.ts, playwright.ai.config.ts, scripts/capture-ai.mjs, DISCLOSURES.md, ARCHITECTURE.md, docs/COMPLIANCE.md, docs/design-guideline.md, docs/design-story.md, docs/PROJECT_LOG.md and screenshots/after-ai/ (20 images).

---

## 2026-12-12 — BriefReady design completion and acceptance verification

**UTC:** 2026-12-12 12:57:29 UTC
**Request:** Continue the instructions in the user's Pasted text.txt: refine the frontend without changing analyser, validator or API behaviour, run it locally, complete the event-brief checks, capture screenshots, document the design, and do not commit or push.

**Three visual review rounds:**
1. **Baseline review:** the original light screenshot had weak surface separation and small supporting text; most importantly, the hand-written sample showed “modern website” as Confirmed. Baseline scores: hierarchy 6/10, typography/readability 6/10, colour/contrast 5/10, spacing 6/10, polish/motion 5/10. The below-7 scores triggered the redesign and sample-integrity fix.
2. **Chromium review:** checked light/dark empty, results and all three draft tabs at 1280, 768, 390 and 320px. The sample now comes from the production analyser; “modern” is Unclear and “website” is Confirmed. Text/surface separation, rounded panels, button states and result hierarchy are clearer.
3. **Firefox review:** repeated the same screenshot matrix in Firefox at all four widths and both themes. No cross-browser layout/overflow issue was visible in the reviewed screenshots. Final scores: hierarchy **8/10** (the task is immediately apparent); typography/readability **8/10** (17px body and 15px supporting text remain readable); colour/contrast **9/10** (the page, sheets and status groups are distinct); spacing/white space **8/10** (desktop breathes and mobile stacks cleanly); polish/motion **7/10** (motion is restrained and respects reduced-motion).

**Final design trim:** the redundant footer brand was removed; the page keeps only the supporting How it works and Your data information at the end.

**Implementation and documentation touched in this continuation:**
- src/App.tsx, src/lib/privacy.ts, src/lib/privacy.test.ts: extracted the mode-specific privacy notice, made the local notice exactly “This test version runs in your browser. Nothing you paste is sent anywhere.”, and added tests for local, server and /health-reported AI modes.
- e2e/features.spec.ts: updated the local privacy disclosure assertion to the exact copy.
- e2e/event-compliance.spec.ts: corrected the P7 rejection assertion to match the real reducer behaviour (rejected items leave the visible findings list and are restored from the Rejected section); the test still verifies removal, restore, editing and clipboard contents. No analyser, validator, quote-offset, API contract, theme persistence or keyboard-flow rules were changed.
- docs/COMPLIANCE.md: added the C7 privacy-mode check.
- docs/design-guideline.md: documented the computed light/dark contrast ratios, including alpha-fill blending.
- screenshots/after/chromium/ and screenshots/after/firefox/: regenerated final screenshots.

**Final verification:**
- npm test: **72/72 passed** (4 files).
- npm run build: **passed**.
- npx playwright test --workers=1 --timeout=120000 --reporter=dot: **49/49 passed**; includes P1–P11, G1–G10, 320/390/768/1280 widths, both themes, keyboard/reduced-motion, axe serious/critical checks, CLS and 6,000-character performance.
- npm run e2e:api: **3/3 passed**.
- cd backend && .venv/bin/pytest -q: **12/12 passed**; one upstream Starlette/httpx deprecation warning only.
- Local frontend and backend both returned HTTP 200. The browser successfully fetched /health cross-origin with no console/page errors. /health reports AI configured with provider groq; the visible privacy notice reflects this.
- Supporting Round 2 files all exist: README.md, ARCHITECTURE.md, DISCLOSURES.md, CONTRIBUTIONS.md, TESTING.md, and USER_FEEDBACK.md. The feedback file remains an empty form; no user feedback or impact metrics were invented.
- Screenshot counts: **40 Chromium after** and **40 Firefox after** (light/dark × 1280/768/390/320 × empty/results/brief/checklist/questions). The historical screenshots/before folder contains **15** baseline images, not a complete matching matrix; this limitation is retained rather than fabricating before screenshots.

**Local runtime left running:** frontend http://localhost:5173/ with VITE_API_URL=http://localhost:8000; backend http://localhost:8000/health. The screenshot preview server was only used for captures. No Git commit, push or deployment was performed.

**Not verified:** production deployment, external user feedback, or Firefox axe/numeric-gate automation (Firefox was used for visual screenshots; automated numeric/axe gates ran in Chromium). The previously shared Groq credential should be rotated before public deployment.

---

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

## 2026-12-12 — Visual refinement and PDF acceptance audit

**Request:** Smooth the interface, improve light-mode readability, run the application locally, and check the site against the uploaded BriefReady Problem Statement PDF.

**Files changed:**
- `src/App.css`
- `src/index.css`
- `docs/HANDOFF.md`
- `docs/PROJECT_LOG.md`

**Visual refinements:**
- Increased light-mode text contrast (`--ink: #182832`, `--muted: #46545C`) and strengthened divider contrast.
- Shifted the light page background slightly cooler and adjusted the principle panel for clearer separation.
- Removed the washed-out disabled-button opacity; disabled actions now retain readable text in both themes.
- Added restrained 180ms color/border transitions, a smoother results entrance, and smooth scrolling. Existing reduced-motion override remains active.
- Kept the original minimal layout, typography pairing, and dark theme direction.

**PDF acceptance audit (page 1):**
- Original request input and side-by-side original wording/review: present.
- Confirmed / Unclear / Missing classification and evidence quote validation: present.
- Vague-language flags and missing-decision topics: present.
- Editable brief, checklist, and prioritised client questions with copy actions: present.
- Confirmed-only scope in generated drafts and unresolved items marked To be confirmed: present in current implementation.
- No automatic client contact or integrations: consistent with the product brief.

**Submission criteria distinction:** The Round 2/3 repository, deployment, architecture/API disclosures, testing evidence, privacy/accessibility statement, known limitations/roadmap and contribution statement are submission obligations, not all app UI features. These must be assembled as project evidence separately.

**Verification on 2026-12-12:**
- `npm run build`: passed after visual changes.
- `npm test`: 67/67 passed.
- `npm run e2e`: 33/33 passed.
- `npm run e2e:api`: 3/3 passed.
- `backend/.venv/bin/pytest -q`: 12/12 passed (one upstream Starlette/httpx deprecation warning).
- Light/dark token contrast spot-check against white content panels: all tested primary text/status tokens exceeded 7:1.
- Local Vite server already running on port 5173 (PID 35297); `curl -I http://127.0.0.1:5173/` returned HTTP 200. Reuse it at http://localhost:5173/.
- Visual acceptance spec attempted: Chromium currently flags the hero heading line-height geometry threshold (2.11 vs 2.05); Firefox could not launch because its Playwright browser binary is not installed. This is a visual-metric/tooling failure, not a functional test failure. Do not claim the visual acceptance matrix passed.

**Safety / publishing:** No secrets, `.env` files, backend code, Git history, remote settings, or deployment settings were changed. No commit or push was made.

## 2026-12-12 — Event brief design implementation and local verification

**UTC timestamp (`date -u`):** 2026-12-12 13:01:50 UTC

**What changed**
- Replaced the marketing-style hero with the plain headline and requested subtitle; removed the eyebrow, principle card/tagline, header pills, `01` number and nested request card.
- Rebuilt the request area as a single labelled paper textarea with margin rule, clear helper text, count, example chips, prominent enabled/disabled action states and mode-aware privacy line.
- Applied the supplied light/dark palette, typography, 20px sheets, 16px notes, 12px controls, 44px targets, focus styles and responsive 2-column/stacked layout.
- Added result/panel reveal masks, 250ms tab indicator movement, theme transitions, copied-state labels/toasts and smooth result scroll that respects reduced motion.
- The empty-state example is in `src/lib/example.ts` and is rendered using the production analyser. Regression tests prove `modern` is Unclear and `website` is Confirmed.
- Privacy notices are isolated in `src/lib/privacy.ts`; `/health` supplies provider/AI configuration. Local mode says no text is sent; API mode explains the server/provider route.
- Preserved analyser rules, validator, API contract, quote/offset rules, theme persistence, skip link and existing keyboard behaviour.

**Files touched**
- Frontend: `src/App.tsx`, `src/App.css`, `src/index.css`, `src/components/Header.tsx`, `src/lib/example.ts`, `src/lib/privacy.ts`.
- Tests: `src/lib/lib.test.ts`, `src/lib/ui.test.tsx`, `src/lib/privacy.test.ts`, `e2e/features.spec.ts`, `e2e/event-compliance.spec.ts`, `playwright.config.ts`.
- Docs: `README.md`, `DISCLOSURES.md`, `ARCHITECTURE.md`, `CONTRIBUTIONS.md`, `TESTING.md`, `USER_FEEDBACK.md`, `docs/HANDOFF.md`, `docs/COMPLIANCE.md`, `docs/design-guideline.md`, `docs/design-story.md`.
- QA: `scripts/capture-design.mjs`, `screenshots/after/README.md`, and screenshot images under `screenshots/after/`.

**Verification (real runs)**
- `npm run build`: passed.
- `npm test -- --reporter=dot`: 72/72 passed across 4 files.
- `npm run e2e -- --workers=1`: 49/49 passed.
- `npm run e2e:api`: 3/3 passed.
- `cd backend && .venv/bin/pytest -q`: 15/15 passed; one upstream Starlette/httpx deprecation warning.
- P1–P11: pass. G1–G10: pass. `docs/COMPLIANCE.md` maps each requirement to its test.
- G7 measured CLS ≤0.05 and 6,000-character local analysis below 150ms. G8 has no serious/critical axe violations in either theme at 1280/768/390/320px; no horizontal overflow or console errors.
- Screenshots: 40 Chromium + 40 Firefox (light/dark × 1280/768/390/320 × empty/results/brief/checklist/questions). `screenshots/before/` has 15 prior reference captures.
- Local frontend `http://localhost:5173/` returned HTTP 200; local backend `http://localhost:8000/health` returned HTTP 200 and reported `llm_configured=true`, provider `groq`. LAN IP at verification: `192.168.12.132`.

**Visual review (3 passes)**
- Hierarchy 9/10 — request, evidence and drafts read in the intended order.
- Typography/readability 9/10 — 17px body and 15px supporting text, with Schibsted Grotesk and Newsreader.
- Colour/contrast 9/10 — G2 thresholds and axe checks pass.
- Spacing/white space 8/10 — calm and spacious; the complete sample still makes the empty page taller than a minimal form.
- Polish/motion 8/10 — restrained transitions and staged results, with reduced-motion support.
- Removed the decorative principle card and other non-essential marketing elements.

**Known limits / not claimed**
- Automated axe and numeric visual gates ran in Chromium. Firefox has 40 screenshot captures, not a separate Firefox axe test report.
- LAN page serving is enabled by Vite's `0.0.0.0` bind, but backend CORS is configured for localhost/127.0.0.1 only; API calls from a second device are not verified.
- No user feedback or impact metrics were fabricated. Groq provider-side data handling is outside the BriefReady service and must be reviewed separately before confidential briefs are sent.
- The event brief contains a C15/G3 conflict: C15 asks 10px note-action buttons, G3 requires all buttons at least 12px. The implementation follows G3 and uses 12px for note actions; segmented tabs remain 10px.

**Publishing safety**
- No git commit or push. No secrets, `.env` files, backend implementation, remote settings or deployment settings were changed.

## 2026-12-12 — Concurrent API/AI-consent workstream discovered during final verification

**UTC timestamp (`date -u`):** 2026-12-12 13:31:47 UTC

A separate concurrent edit appeared in the working tree after the design implementation. These changes were not authored by the visual-refresh work above and were not reverted:

- `backend/app/schemas.py` adds `use_ai` and `ai_consent` request fields and new response/health fields.
- `backend/app/routes.py` adds AI-consent gating and changes response handling.
- `backend/app/groq_provider.py` adds masking/forwarding behavior for Groq.
- `src/lib/api.ts` now sends the new consent fields; `src/App.tsx` includes an AI-help consent flow.
- `backend/tests/test_api.py`, `src/lib/integrity.test.ts`, `e2e/ai-consent.spec.ts`, `playwright.ai.config.ts`, and `scripts/capture-ai.mjs` were also added or changed by that concurrent workstream.

**Scope conflict:** The user's event brief explicitly says not to change the API contract. The new `use_ai` / `ai_consent` fields are an API-contract change. I did not silently revert them because they appeared as a separate active workstream; this conflict must be reviewed before publishing.

**Live local state:** Frontend `http://localhost:5173/` and backend `http://localhost:8000/` both respond. The live `/health` now reports `ai_available=true` and displays an external Groq processing notice, including the provider's temporary reliability/abuse logging caveat. The local page loaded with no browser console/page errors and the AI-help switch was enabled.

**Verification boundary:** The design baseline had 72 unit tests, 49 frontend E2E, 3 API E2E and 15 backend tests passing before the concurrent AI-consent changes. After those changes, the unit/API/backend checks passed in separate runs, but a final full frontend E2E run was interrupted by concurrent preview/test processes (SIGTERM / port-lock conflicts). The separate AI-consent browser test was not fully green at the last observed run. Do not claim the current combined working tree has a clean final P1–P11/G1–G10 run.

No commit or push was made. The extra `screenshots/after-ai/` folder belongs to the concurrent AI-consent workstream and was left intact.
