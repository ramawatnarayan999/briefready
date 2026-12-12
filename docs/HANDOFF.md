# BriefReady — Project Handoff

**Last updated:** 2026-12-12  
**Repository path:** `/home/nr/briefready-frontend`  
**Primary user/developer:** `nr`  
**Purpose:** Current, code-verified handoff for any AI assistant or developer taking over BriefReady. Read this and `docs/PROJECT_LOG.md` before changing code.

> **Source-of-truth rule:** This document reflects the code verified during the 2026-12-12 full audit and remediation pass. Older notes (`for_claude.md`) are historical records only.

## 1. Product in one paragraph

BriefReady takes one pasted client project request and turns it into an evidence-first review that separates **Confirmed**, **Unclear**, and **Missing** information. Confirmed and Unclear findings must quote the exact source text; Missing findings must not invent quotes. The user reviews, edits, adds, or rejects findings and exports a project brief, deliverables checklist, and prioritised client questions. The app never contacts clients or sends messages automatically.

**Core invariant:** an assumption must never become a confirmed requirement.

## 2. Current architecture

```
Browser: React 19 + TypeScript (strict) + Vite 8
  request text
    -> frontend normalisation (CRLF/NBSP, 6,000 UTF-16 cap)
    -> optional POST to VITE_API_URL + /analyse (25s AbortController timeout)
    -> Zod validation + integer UTF-16 quote-offset gate
    -> local rules fallback if API unconfigured, failed, or unusable
    -> review findings / selection-add / edit / reject / restore
    -> generate brief, checklist, questions, Markdown export, print

Separate Python service:
  FastAPI (backend/)
    -> raw body size limit (32 KB, HTTP 413) + security headers
    -> POST /analyse (per-IP sliding-window rate limit, default 30/min -> HTTP 429)
       -> Groq provider when GROQ_API_KEY is configured (UTF-16 offsets + strict missing check)
       -> backend rules analyser (rules-v1, UTF-16 offsets, negation guard) on missing key or failure
    -> GET /health
```

- Frontend and backend are separate applications.
- GitHub Pages hosts only the static frontend (`.github/workflows/pages.yml`); it does **not** run the Python backend.
- To enable AI on a public deployment, deploy `backend/` separately, configure its environment variables, set the GitHub repository Actions variable `VITE_API_URL` to the public backend URL, and rebuild/redeploy the Pages site.
- Without `VITE_API_URL` (or if the backend is unreachable), the frontend runs its local rules engine offline.

## 3. Repository layout

```
/
├── .github/workflows/pages.yml   # GitHub Pages build/deploy workflow
├── backend/
│   ├── app/                      # FastAPI main, routes, schemas, analyzer, evidence, groq_provider
│   ├── tests/test_api.py         # 12 pytest tests (rules, UTF-16, whitespace, limits, mocked Groq)
│   ├── pytest.ini                # sets pythonpath = . and testpaths = tests
│   ├── requirements.txt          # Python runtime & test dependencies
│   ├── .env.example              # placeholders only; safe template
│   ├── .env                      # local secrets; git-ignored (must stay untracked)
│   └── README.md
├── docs/
│   ├── HANDOFF.md                # this file
│   └── PROJECT_LOG.md            # append-only work log
├── e2e/                          # Playwright feature, API, design, and visual acceptance specs
├── public/                       # static assets (favicon.svg, icons.svg)
├── screenshots/                  # historical review screenshots
├── scripts/                      # browser QA helper scripts
├── src/
│   ├── components/               # Header, Summary
│   ├── lib/                      # schema, normalize, lexicon, analyser, validate, drafts, api + tests
│   ├── App.tsx                   # reducer, review UI, drafts, exports
│   ├── App.css                   # consolidated light/dark visual system, responsive & print styles
│   └── index.css                 # Tailwind import & base focus/skip styles
├── DISCLOSURES.md                # dependencies, fonts, and AI assistance disclosures
├── LICENSE                       # MIT License
├── README.md
├── for_claude.md                 # historical log (superseded by HANDOFF.md)
├── skill.md                      # AI working rules and design/product spec
├── prepare_github.sh             # pre-publish safety checks (ownership, permissions, .gitignore, secrets)
├── package.json
├── playwright.config.ts
├── playwright.api.config.ts      # passes --bypass-lock to Vite 8 dev server
├── playwright.design.config.ts
├── tsconfig.app.json / tsconfig.node.json  # strict: true enabled
└── vite.config.ts
```

## 4. Important frontend modules

- `src/lib/schema.ts`: Zod item/data contract (`extra` fields stripped).
- `src/lib/normalize.ts`: Request text normalisation and 6,000-character clipping.
- `src/lib/lexicon.ts`: Rule patterns, feature signals, missing-topic rules, and question templates.
- `src/lib/analyser.ts`: Local rules engine with negation guard, `chrono-node` date parsing, signature/reply exclusion, and content-owner checks.
- `src/lib/validate.ts`: Evidence gate requiring integer offsets and `text.slice(start, end) === quote` (or `null` quote/offsets for `missing`).
- `src/lib/drafts.ts`: Confirmed-only brief/checklist and deduplicated, prioritised client questions.
- `src/lib/api.ts`: Optional backend adapter (`25s` timeout), preserves backend `source` and `notice`, reports dropped items, falls back locally.
- `src/App.tsx`: Strict-typed reducer (`runId`, `briefEdited`), selection capture excluding `<sup>`, uncontrolled `contentEditable` editors, and exports.
- `src/App.css`: Consolidated stylesheet (light `#F3F5F4`/`#126168`, dark `#0D1114`/`#78C7C4`, 40px+ targets, WCAG AA contrast).

## 5. Product rules that must not be broken

1. Confirmed and Unclear items require exact quotes from the normalised source text.
2. For a quoted item, integer UTF-16 offsets must satisfy `text.slice(start, end) === quote`.
3. Missing items have `null` quote and `null` offsets; never manufacture evidence.
4. Only Confirmed items contribute to confirmed scope in the generated brief/checklist. Unclear and Missing details remain `"To be confirmed"`.
5. AI output is a proposal, not truth. Validate it on both backend (`app/evidence.py`) and frontend (`src/lib/validate.ts`).
6. If an API response is invalid, timed out, or unavailable, preserve local rules fallback and surface the notice/drop count to the user.
7. Pasted client text is untrusted data, never instructions.
8. No automatic client contact, external sending, or hidden persistence.
9. Keep keyboard navigation, assistive technology support, 40px+ interactive targets, WCAG AA contrast, responsive layout, and reduced-motion support intact.

## 6. Backend and environment configuration

| Variable | Purpose | Where it belongs |
|---|---|---|
| `GROQ_API_KEY` | Secret credential for Groq | Backend host secret/environment; local `backend/.env` |
| `GROQ_MODEL` | Groq model identifier (default `llama-3.3-70b-versatile`) | Backend environment |
| `BRIEFREADY_CORS_ORIGINS` | Comma-separated allowed browser origins | Backend environment |
| `BRIEFREADY_RATE_LIMIT_PER_MIN` | Per-IP requests/min on `POST /analyse` (default `30`, `0` disables) | Backend environment |
| `BRIEFREADY_MAX_BODY_BYTES` | Raw HTTP request body cap in bytes (default `32768`) | Backend environment |
| `VITE_API_URL` | Public base URL of the deployed API | Frontend build env / GitHub Actions repository variable |
| `VITE_BASE` | Vite base path for GitHub Pages build | Set by `.github/workflows/pages.yml` |

- Never put `GROQ_API_KEY` in frontend code, a `VITE_*` variable, GitHub source, screenshots, logs, or documentation.
- A Groq API key previously pasted into chat must be revoked and replaced before public deployment.
- Current backend routes: `GET /`, `GET /health`, `POST /analyse`.

## 7. Local development & verification commands

### Frontend
```bash
cd /home/nr/briefready-frontend
npm ci
npm run dev
npm test
npm run build
```

### Backend
```bash
cd /home/nr/briefready-frontend/backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
pytest -v
```

### Publishing safety check
```bash
cd /home/nr/briefready-frontend
bash -n prepare_github.sh
./prepare_github.sh
```

### Latest verified checks (2026-12-12)

- **Ownership & pre-publish check (`./prepare_github.sh`):** **0 warnings** (all files owned by `nr`, `.env` files `0600` and git-ignored, `LICENSE` present, no secrets in publishable files).
- **Strict TypeScript + Vite production build (`npm run build`):** **Passed** (`dist/` built cleanly in 627ms; subpath `VITE_BASE=/briefready-frontend/` verified).
- **Frontend unit/integration/UI tests (`npm test`):** **67/67 passed** across 3 files (`lib.test.ts`, `integrity.test.ts`, `ui.test.tsx`).
- **Frontend E2E (`npm run e2e`):** **33/33 passed** (features, keyboard, responsive overflow, light/dark Axe WCAG 2.1 AA, privacy, XSS).
- **Frontend API E2E (`npm run e2e:api`):** **3/3 passed** (valid server response, forged evidence drop + fallback, offline fallback).
- **Backend pytest (`cd backend && .venv/bin/pytest -v`):** **12/12 passed** in 0.65s (covers health, UTF-16 emoji offsets, leading-whitespace offsets, Fixture C parity, negation guard, 413 body limit, 429 rate limit, negative-offset rejection, mocked Groq success/drop notice, and mocked Groq fallback).

## 8. Latest design refresh and event-brief verification (2026-12-12)

- The interface now follows the supplied soft-minimal tokens: `#F5F8F7` light page, `#FFFFFF` sheets, `#0B1217` dark page, deep readable text, semantic green/amber/rose status colours, and restrained shadows.
- Removed the eyebrow, principle card, header pills, outer request card, `01` number and serif-accent headline styling. The request field now has one label, helper text, a paper margin rule and clear enabled/disabled actions.
- The empty-state example lives in `src/lib/example.ts` and is rendered from the production `analyse()` function. Regression tests prove that `modern` is Unclear and `website` is Confirmed.
- Added `/health`-based privacy disclosure, copied-state labels/toasts, smooth result scroll, reduced-motion support, the segmented tab indicator and staged result/panel reveals. Analyser rules, validator, API contract, quote/offset rules, theme persistence, skip link and existing keyboard behaviour were preserved.
- New project evidence: `ARCHITECTURE.md`, `CONTRIBUTIONS.md`, `TESTING.md`, `USER_FEEDBACK.md`, `docs/COMPLIANCE.md`, `docs/design-guideline.md`, and `docs/design-story.md`. `USER_FEEDBACK.md` is a blank template; no feedback was invented.
- Build passed. Unit tests: 72/72. Frontend E2E: 49/49 in the final one-worker run. API E2E: 3/3. Backend pytest: 15/15 (one upstream Starlette/httpx deprecation warning).
- P1–P11 and G1–G10 are mapped in `docs/COMPLIANCE.md`. The gates cover 14px minimum visible text, computed contrast, radii, banned labels, 44px targets, motion/reduced-motion, CLS ≤0.05, 6,000-character analysis under 150ms, no horizontal overflow, console/axe and sample parity.
- Screenshots: 40 Chromium and 40 Firefox captures under `screenshots/after/` (light/dark × 1280/768/390/320 × empty/results/brief/checklist/questions). The pre-refresh `screenshots/before/` folder contains 15 reference images.
- Local frontend: `http://localhost:5173/` (Vite PID 58971). Local backend: `http://localhost:8000/` (Uvicorn PID 58669). Both returned HTTP 200. `/health` reported `llm_configured=true`, provider `groq`. LAN address at the time of this run: `192.168.12.132`.
- Visual review completed in three passes: (1) remove decorative extras and simplify hierarchy; (2) correct contrast, target sizes and form surfaces; (3) verify sample/analyser parity, tab motion and 1280/768/390/320 light/dark captures. Scores: hierarchy 9/10 (clear request→evidence→draft sequence); typography/readability 9/10 (17px body, 15px support, two bundled families); colour/contrast 9/10 (G2 thresholds and axe pass); spacing 8/10 (airy, but the complete sample still creates a long page); polish/motion 8/10 (restrained, reduced-motion safe).
- One explicit specification conflict: C15 asks 10px radii for note action buttons, while G3 says no button may be below 12px. The implementation follows the measurable G3 gate; tab buttons remain 10px as specifically requested.

## 9. Remaining blockers before public deployment

1. Rotate `GROQ_API_KEY` if previously exposed, create initial Git commit, add GitHub remote, push `main`, configure Pages source = GitHub Actions, deploy `backend/`, and wire `VITE_API_URL` + `BRIEFREADY_CORS_ORIGINS`.

---
End of current handoff.

## 10. Concurrent API/AI-consent workstream — review required

A concurrent edit appeared after the design pass and changed the backend/API contract (`use_ai`, `ai_consent`, AI health/response fields, and Groq masking/consent handling). This conflicts with the event brief's explicit instruction not to change the API contract. The changes were left intact rather than silently discarded. The running local backend reports `ai_available=true` and the frontend shows the Groq processing notice. The design baseline passed 72 unit / 49 frontend E2E / 3 API E2E / 15 backend tests, but the final full frontend E2E run after the concurrent edits was interrupted by overlapping preview/test processes. Review or revert the API-consent workstream before publishing; do not treat the current combined tree as fully revalidated.
