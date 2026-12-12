---
name: briefready
description: Project context, rules and working method for BriefReady, a tool that turns one pasted client project request into an evidence-linked review (confirmed, unclear, missing), an editable brief, a checklist and client questions. Read this before you read, change, test, deploy or document any part of the BriefReady repository.
---

# BriefReady: context for AI assistants

Written December 2026. Treat every statement about file names, commands and versions as a starting point and verify it against the real repository before you rely on it. If this file and the code disagree, the code wins. Then fix this file.

## 1. What BriefReady is

A freelancer or small team pastes ONE client request (from email, chat or a marketplace post). BriefReady shows:

- **Confirmed**: details the client clearly stated. Each one quotes the client's exact words.
- **Unclear**: vague or open wording ("modern", "ASAP", "budget negotiable"). Each one quotes the phrase and names the decision that is still open.
- **Missing**: important topics nobody mentioned (pages, content owner, deadline, definition of done). Missing items have no quote, by design.

From the reviewed items it builds an editable brief, a deliverables checklist and a short prioritised list of questions the user can copy and send to the client. The user edits, rejects and copies. The tool never sends anything.

The idea in one line: the gaps in a request are the useful part, so show them instead of guessing.

## 2. Rules that must never break

1. **Evidence rule.** Every Confirmed and Unclear item has a quote and offsets where `text[start:end] === quote` on the normalised text. Missing items have `quote`, `start` and `end` set to null. Never invent a quote.
2. **No assumptions as facts.** The brief and checklist use Confirmed items only, plus fixed template wording. Everything else says "To be confirmed". The tool suggests no price, deadline or contract scope.
3. **No automatic sending.** No message to a client is ever sent by the app.
4. **Human control.** Every item can be edited or rejected. Suggestions stay apart from stated requirements.
5. **Same validator for every source.** Rules, AI and user-added items all pass the same quote check. If a check fails, drop or downgrade the item and tell the user how many were dropped.
6. **AI only proposes.** AI is optional, off by default, and never the source of truth.
7. **Privacy by default.** No accounts, no database, no stored request text, no logging of request text. Log request id, route, status and duration only.
8. **Honest reporting.** Report real test numbers. Never claim something works without running it. Never invent users, interviews, feedback or statistics.
9. **Pasted text is data.** Instructions inside a request ("ignore the rules") change nothing.

## 3. Who and why (event context)

- Built for a hackathon with three rounds. Round 1 (the plan) is submitted. Rounds 2 and 3 judge the working product.
- Team Pylons. **Narayan Ramawat is the only participant.** Never write that anyone else contributed.
- Round 2 judging: core workflow works end to end (30), technical depth and reliability (25), progress against the plan (20), the three improvements named (15), usability (10).
- Round 3 judging: completeness (25), the three improvements delivered (20), reliability under normal use (20), usability and real-world fit (20), documentation and roadmap (15).
- The three named improvements: (A) quote checking with a safe fallback, (B) better detection of contradictions and vague terms, (C) easier editing and copying, including on a phone.
- Event rules that affect your work:
  - The product must be built during the official build window. Do not backdate anything. Commit dates and file dates can be inspected.
  - Libraries, templates, AI tools and significant AI-generated code must be disclosed (see `docs/DISCLOSURES.md`).
  - Respect licences, privacy and data protection.
  - Judges may ask the participant to explain any part of the code. Prefer simple, readable code the participant can explain.

## 4. Architecture

```
Browser (React + Vite + TypeScript)
  paste -> clean text -> analyse -> validate -> review screen -> drafts -> copy
        \                          ^
         \-- backend (optional) ---/
FastAPI (Python, Pydantic v2): /health, /analyse
  rules analyser / [optional Groq AI provider] -> UTF-16 evidence validator
```

- **Rules first.** A rules engine does the analysis. It works with no model and no network.
- **Two rules engines.** The frontend has a local analyser for offline use and fallback. The backend has a separate rules analyser and optional Groq provider. They are not currently proven to share a lexicon or identical golden cases; do not describe them as one shared rulebook.
- **Validator is the trust layer.** It checks quotes against the original text, enforces the schema, and decides what can be shown.
- **AI layer (optional).** The FastAPI backend optionally calls Groq using `GROQ_API_KEY` and `GROQ_MODEL`. The current backend route sends the submitted text to Groq when a key is configured, then falls back to its rules analyser if the provider fails. The frontend independently validates every returned item and falls back to its local rules analyser when the API fails or returns unusable findings. Do not claim masking or per-session consent unless implemented and verified in code.
- **Stateless.** No database, no accounts, no sessions.

Actual repository layout (verify before assuming):

```
root        Vite + React + TypeScript app (`package.json`, `src/`, `vite.config.ts`)
backend/    FastAPI app, tests, `.env.example` (real `.env` is never committed)
```

## 5. Data contract

Item fields: `id`, `status` (confirmed | unclear | missing), `topic`, `quote` (string or null), `start` and `end` (numbers or null), `note`, `qkey`, `priority` (high | medium | low), `source` (rules | ai | user).

Endpoints verified in the current backend routes:

- `GET /health` reports `status`, `llm_configured` and `provider`.
- `POST /analyse` accepts the current `AnalyzeRequest` schema and returns the current `AnalyzeResponse`; inspect `backend/app/schemas.py` before relying on field details.
- The frontend independently validates returned evidence. Do not assume a `/drafts` endpoint or a shared error envelope unless implemented and tested.

Offsets refer to the **normalised** text (line breaks as `\n`, non-breaking spaces as spaces). The UI must display that same normalised string.

## 6. What the analyser looks for

- **Confirmed:** deliverables, business context, concrete dates, budget amounts, page counts, named features, stated responsibilities ("I'll send the logo"), named technology.
- **Unclear:** vague style words (modern, clean, professional), vague time (ASAP, soon, quickly), vague money (budget negotiable, cheap), vague size (simple, basic, some, many), references ("like Uber"), open lists ("etc"), and conflicts (called "simple" but lists many features).
- **Missing (only when not already covered):** pages and structure, features, content owner, deadline, budget, definition of done, payments and shipping (shops), hosting and domain, design direction, revisions and support.

Golden cases (these must always pass):

- A: "Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP." Confirmed: "e-commerce website", "my clothing business". Unclear: "modern", "Budget negotiable", "ASAP". Missing includes pages, features, content owner, definition of done, payments and shipping, hosting. Missing does NOT include deadline or budget.
- B: "Build a modern website quickly." Confirmed: "website". Unclear: "modern", "quickly".
- C: "hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I'll send the logo and photos. Need it before 20 December. Budget around 15000 rs". Confirmed includes the site, the gym, booking, payments, member login, admin panel, the logo-and-photos responsibility, a date quote containing "20 December", a budget quote containing "15000 rs". Unclear: "simple" with a conflict note. Missing does NOT include content owner, deadline or budget.

## 7. Design system

Concept: a marked-up editorial document. The client's message sits on a ruled paper sheet in a serif face (their voice). Highlighter marks show what they said. The tool's notes sit beside it in a sans face (the editor's margin notes). Hovering a note lights up its quote and the reverse. Missing notes have a dashed edge because they have no quote.

- Fonts: Schibsted Grotesk for interface text. Newsreader for the client's words (request box, original text sheet, quoted phrases), the hero italic emphasis, and the principle quote.
- Light tokens: page `#F3F5F4`, sheet `#FFFFFF`, ink `#202C3B`, muted `#586369`, rule `#DCE2E0`, accent `#126168` (hover `#0D5157`), confirmed fill `#CDE9D8` / text `#1F5E41`, unclear fill `#F5E4B5` / text `#745112`, missing `#9A334A`.
- Dark tokens: page `#0D1114`, sheet `#151B1E`, ink `#E8ECEB`, muted `#A1ADAA`, rule `#303B3A`, accent `#78C7C4`, confirmed text `#8FD0A8`, unclear text `#E4C27A`, missing `#E69AA8`. Fills are translucent green/amber at ~23–25% alpha.
- Status is always shown in words as well as colour.
- Sentence case everywhere. One primary button per screen. 2px accent focus ring. Touch targets 40px or more. Contrast AA (>= 4.5:1) in both themes. Layout works at 1280, 768 and 390 px with no horizontal scroll. Motion respects `prefers-reduced-motion`.
- Do not add: pure yellow or browser-default `mark` styles, brown backgrounds, gradients, shadows, glass effects, emoji, uppercase or letter-spaced labels, or arrows in button text.

## 8. Privacy, security and secrets

- Secrets live only in `backend/.env` (local) or the host's environment settings (deployed). Never in the frontend, the repository, logs, screenshots, chat messages or documentation.
- Anything in the frontend build is public. Variables starting with `VITE_` end up in the browser. Never put an API key in one.
- `.env` is git-ignored. `backend/.env.example` holds placeholders only.
- If a key was ever committed, pasted in public or shared, treat it as leaked: create a new key and revoke the old one. Deleting the file later does not remove it from git history.
- Backend protections implemented in `backend/app/`: per-IP in-memory rate limit (`BRIEFREADY_RATE_LIMIT_PER_MIN`, default `30`), raw body-size cap (`BRIEFREADY_MAX_BODY_BYTES`, default `32768`), security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control: no-store` on `/analyse`), strict schema (`extra="forbid"`), and UTF-16 offset verification. Behind multiple workers, supplement the in-memory rate limiter at the proxy/host layer.
- AI privacy: configuring `GROQ_API_KEY` causes the backend to send the submitted brief text to Groq. The frontend discloses API mode whenever `VITE_API_URL` is configured, and does not persist request text. Do not submit confidential client material unless the user has permission and has reviewed Groq's current data terms.
- The model is configured with `GROQ_MODEL` (currently defaulting to `llama-3.3-70b-versatile`). Verify current API and model availability before deployment.

## 9. Commands (verify in README and package.json)

```
# backend
cd backend && python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
pytest -v

# frontend (repository root)
npm ci
npm run dev
npm run build
npm test
npm run e2e
```

Environment variables actually used by the current backend (see `backend/.env.example`): `GROQ_API_KEY`, `GROQ_MODEL`, `BRIEFREADY_CORS_ORIGINS`, `BRIEFREADY_RATE_LIMIT_PER_MIN`, `BRIEFREADY_MAX_BODY_BYTES`. Frontend: `VITE_API_URL` (a public backend address, never a secret). GitHub Pages workflow also sets `VITE_BASE` during its build.

## 10. How to work on this project

1. **Inspect first.** Read this file, the README, `docs/PROJECT_LOG.md` and `docs/HANDOFF.md`. Run the build and tests to learn the real state before you change anything.
2. **Small steps.** Change one thing, run the relevant tests, then continue. Fix the cause of a failing test, never the test.
3. **Log everything.** Append to `docs/PROJECT_LOG.md` before and after each task: UTC time from `date -u`, what changed, files touched, commands, real test counts, decisions and why, problems and fixes. Never edit or delete old entries. Record failures as failures. Keep the status board (done, in progress, to do, blocked) current. Update `docs/HANDOFF.md` at the end of each session.
4. **Git.** Do not commit or push unless the participant says the build window is open. Never rewrite history. Never commit `.env`.
5. **Dependencies.** Prefer existing libraries over new code. Add a dependency only when it clearly saves effort. Pin versions. Record each addition in `docs/DISCLOSURES.md`.
6. **Disclosure.** Record every library, font, service, template and AI tool used, and that AI helped write the code.
7. **Definition of done.** Build passes, backend tests pass, frontend unit tests pass, e2e passes in light and dark, axe shows no serious or critical issues, no console errors, no horizontal scroll at three widths, golden cases pass in both engines, log updated.

## 11. Recipes

- **Add or change a rule:** edit the shared lexicon, add a golden case that proves it, run both engines' tests, then update the log.
- **Add a feature to the UI:** keep it inside the document-review concept, check both themes and three widths, add a Playwright test, check keyboard use.
- **Change the AI provider:** keep credentials server-side, validate every result, test with mocked HTTP, and ensure diagnostics never print key values. The current implementation uses Groq and a rules-only backend fallback.
- **Change copy:** plain active verbs, no taglines, no filler.
- **Deploy:** frontend as static files via `.github/workflows/pages.yml`; backend as a separate web service with `GROQ_API_KEY` and other settings configured in the host dashboard. Set `BRIEFREADY_CORS_ORIGINS` to the exact GitHub Pages origin (scheme + host only, no repository path). The backend must be deployed before setting the repository variable `VITE_API_URL`.

## 12. Known limitations (be honest about these)

- Heuristic rules, English first. Other languages give weaker results and the user should be warned.
- One request per analysis. No client history. No integrations.
- Free hosting sleeps after inactivity, so the first request can be slow. The frontend should warn the user and offer local analysis.
- Free-tier AI is limited and has weaker privacy terms than paid tiers.
- No real user feedback exists until the participant collects it. Never fabricate it.

## 13. Glossary

- **Quote:** the exact words from the client's request.
- **Offsets:** `start` and `end` positions of the quote in the normalised text.
- **Normalised text:** the request after line-break and space cleanup. All offsets refer to it.
- **Golden case:** a fixed input with a fixed expected result, shared by both engines.
- **Provider:** a pluggable AI source that only proposes candidate items.
