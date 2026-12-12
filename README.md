# BriefReady

BriefReady turns one pasted client project request into an evidence-first review: **Confirmed**, **Unclear**, and **Missing**. Confirmed and Unclear findings must quote the original request verbatim; Missing findings have no quote. The app never contacts a client or sends messages automatically.

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL (normally `http://localhost:5173`).

## Build and tests

```sh
npm run build
npm test
npx playwright install chromium
npm run e2e
npm run e2e:api
```

- `npm run build`: Strict TypeScript project build (`tsc -b`) and production Vite bundle.
- `npm test`: Vitest, React Testing Library, fast-check property tests, and analyser/API fixtures (**67 tests across 3 files**).
- `npm run e2e`: Playwright Chromium UI, responsive, and axe accessibility checks (`e2e/features.spec.ts`).
- `npm run e2e:api`: Separate Vite dev server (`--bypass-lock` on port 4175) with mocked API good, forged-evidence, and offline responses (`e2e/api.spec.ts`).

Playwright requires its Chromium browser binary (`npx playwright install chromium`).

## Source map

- `src/lib/schema.ts`: Zod item contract; unknown API fields are stripped.
- `src/lib/normalize.ts`: CRLF and non-breaking-space normalization, 6,000-character clipping.
- `src/lib/lexicon.ts`: Phrase patterns, feature signals, missing-topic data, and question templates.
- `src/lib/analyser.ts`: Local rules engine, negation guard, relative-date parsing (`chrono-node`), signature/reply exclusion, and provenance.
- `src/lib/validate.ts`: Evidence integrity gate; integer UTF-16 quote offsets and null Missing offsets.
- `src/lib/drafts.ts`: Confirmed-only brief/checklist and prioritised client questions.
- `src/lib/api.ts`: Optional API adapter with 25s abort timeout, Zod response validation, backend notice/source preservation, evidence-drop notice, and local fallback.
- `src/components/`: `Header` and `Summary`.
- `src/App.tsx`: Strict-typed reducer, stale-result handling, review UI, manual failure checklist, selection-based additions, uncontrolled `contentEditable` note/draft sync, and exports.
- `src/App.css`: Editorial light (`#F3F5F4` / `#126168`) and dark (`#0D1114` / `#78C7C4`) design system, responsive layout, 40px+ touch targets, WCAG AA contrast, reduced motion, and print rules.
- `vite.config.ts`: Local theme initialization, CSP hash, `VITE_BASE`, and optional API-origin allowlist.
- `e2e/`: Playwright feature, API, and design-acceptance suites.

## Optional backend

A separate FastAPI service lives in `backend/` (see [backend/README.md](backend/README.md)). To connect the frontend locally, create an ignored `.env.local` in the repository root:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Then restart Vite. The client `POST`s `{ "text": "..." }` to `${VITE_API_URL}/analyse`. The frontend validates the response with Zod and verifies every quote against the submitted text. Invalid evidence items are dropped with a visible count; an unusable or timed-out response falls back to the local rules engine. Never put secrets in `VITE_*` variables.

The Content Security Policy is generated at build/dev startup and permits `connect-src 'self'` plus only the configured API origin. Without `VITE_API_URL`, local analysis makes no network requests.

## Privacy and limits

- Local mode stores only the light/dark theme preference (`briefready-theme`) in `localStorage`. Requests and drafts are held in memory only.
- Configuring `VITE_API_URL` sends the request text to that endpoint (which may forward it to Groq when `GROQ_API_KEY` is configured on the server). The UI displays API-mode disclosure when `VITE_API_URL` is set.
- Fonts (`@fontsource-variable/schibsted-grotesk`, `@fontsource/newsreader`) are bundled locally; no external font host is contacted.
- The local analyser is heuristic and English-oriented, not a trained LLM. Review evidence manually, especially for multilingual, contradictory, typo-heavy, or unusually formatted requests.
- This is a planning aid, not a contract, quote, or legal advice. Licensed under the [MIT License](LICENSE).
