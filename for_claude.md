# BriefReady — Development Log for Claude

> **Historical notice (2026-12-12):** This file is the original 2026-12-11 frontend development log preserved for history. For the current architecture, backend implementation, visual tokens, and verified test counts, read [docs/HANDOFF.md](docs/HANDOFF.md) and [docs/PROJECT_LOG.md](docs/PROJECT_LOG.md) instead.

**Project:** BriefReady frontend  
**Working directory:** `/home/nr/briefready-frontend`  
**Log date:** 2026-12-11  
**Purpose:** Handoff record of the product requirements, implementation, architecture, tests, debugging decisions, and current state. Read this before making further changes.

---

## 1. Product goal

BriefReady turns one pasted client project request into a reviewable requirements document. It separates:

- **Confirmed** — explicitly supported by the client's words.
- **Unclear** — mentioned, but vague, subjective, ambiguous, or not sufficiently specified.
- **Missing** — important project information not stated in the request.

Core principle: **an assumption must never become a confirmed requirement.**

The app shows evidence quotes from the original message, lets the user review/edit/reject extracted notes, and creates:
1. A project brief containing confirmed scope only.
2. An editable checklist with confirmed work and a separate “still to confirm” group.
3. Prioritised, editable questions for the client.

The app does not automatically send questions or contact the client.

## 2. Product and design requirements followed

- Single-page application; no router and no database.
- One input request at a time.
- One-page workflow: paste request → analyse → review evidence → edit brief/checklist/questions.
- Main heading: **“What did the client actually ask for?”**
- Minimal, editorial, paper-like interface rather than a generic dashboard.
- Background `#F3F5F4`; paper white; ink `#1E2A3A`; teal `#0E5C63`.
- Confirmed highlight mint `#C4EBD3`.
- Unclear highlight gold `#F8E19B`.
- Missing note uses dashed rose treatment `#A3304A`; missing items do not fabricate a quote or highlight.
- Schibsted Grotesk variable and Newsreader typography.
- Sentence case; no gradients; no decorative card grid; no excessive motion.
- Desktop review uses two columns; under 860px it becomes a single column.
- Original text remains available alongside notes for evidence checking.
- Keyboard focus, accessible labels, skip link, live status announcements, and reduced-motion-aware result scrolling are included.

## 3. Technology

### Runtime dependencies
- React 19 + React DOM
- TypeScript
- Vite
- Tailwind CSS 4 via Vite plugin
- Radix UI Tabs
- Sonner toast notifications
- lucide-react icons
- chrono-node for date-related parsing support
- Zod for runtime schema validation
- Schibsted Grotesk and Newsreader font packages

### Test / development dependencies
- Vitest
- React Testing Library
- user-event
- jest-dom
- jsdom
- Playwright
- axe-core Playwright integration
- TypeScript compiler

No router, database, authentication, or automatic client messaging service is configured.

## 4. Source structure and responsibilities

Important source files:

- `src/lib/schema.ts` — Zod/data shape for extracted items and their evidence/status.
- `src/lib/lexicon.ts` — phrase patterns, signals, and reusable language/question material.
- `src/lib/analyser.ts` — local rules-based request analyser; classifies extracted requirements and missing information.
- `src/lib/validate.ts` — validates and checks returned items against the original request/evidence.
- `src/lib/drafts.ts` — creates the brief, checklist, and prioritised client questions from reviewed items.
- `src/lib/api.ts` — optional backend boundary; validates a configured API response and falls back to local analysis.
- `src/App.tsx` — application composition and interaction/state flow.
- `src/App.css` — visual system and responsive layout.
- `e2e/features.spec.ts` — Playwright end-to-end feature and accessibility tests.
- `README.md` — setup, run, test, architecture and backend notes.
- `DISCLOSURES.md` — libraries, fonts, and AI assistance disclosure.
- `screenshots/briefready-1280.png`
- `screenshots/briefready-768.png`
- `screenshots/briefready-390.png`

The app uses a central reducer/state flow rather than spreading unrelated state across many components.

## 5. Analysis and evidence rules

- Each confirmed/unclear item must carry an exact quote from the original client text.
- Evidence offsets must refer to the exact source slice.
- Missing items have `quote: null`; do not invent a source quote.
- A missing item must not create a highlight in the original message.
- The original message is retained for cross-checking and quote navigation.
- Brief content is generated from confirmed items only.
- Unclear and missing matters are marked **“To be confirmed”**, not silently added to scope.
- User edits are allowed; rejected notes can be restored.
- Client questions are prioritised and deduplicated by topic, with a cap on generated questions.
- Content ownership/responsibility signals are considered; a statement that the client will provide assets should not be incorrectly treated as absent content ownership.
- Ambiguous or contradictory signals should remain reviewable rather than being promoted to certainty.

### Expected fixture behaviour captured during development

Fixture A:
`Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP.`

Expected direction:
- Confirmed: e-commerce website; clothing business.
- Unclear: modern; budget negotiable; ASAP.
- Missing: page list, features, content/asset ownership, definition of done, payments/shipping, hosting.
- Do not claim the deadline or budget is completely absent; both are mentioned but vague.

Fixture B:
`Build a modern website quickly.`

Expected direction:
- Confirmed: website.
- Unclear: modern; quickly.
- Remaining project detail is missing.

Fixture C:
`hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs`

Expected direction:
- Confirmed: site for gym; online booking; payments; member login; admin panel; client-provided logo/photos; stated date; stated approximate budget.
- Unclear: “simple” because it may conflict with the feature list.
- Do not mark content owner, deadline, or budget as wholly missing.

These fixtures are test expectations, not proof that a heuristic analyser understands every possible phrasing.

## 6. Implemented user-facing features

1. Request textarea with 6,000-character limit and live counter.
2. Analyse action disabled for whitespace-only input.
3. Ctrl/Cmd + Enter keyboard shortcut.
4. Three sample request buttons.
5. Analysis result scrolls into view with reduced-motion consideration.
6. Summary counts for Confirmed / Unclear / Missing.
7. Numbered evidence highlights in the original request.
8. Hover/focus links between evidence and corresponding notes.
9. Clicking a quote/note navigates to its counterpart.
10. Notes grouped by status with counts and explicit status words.
11. Notes can be edited inline.
12. Notes can be rejected and restored.
13. Brief tab: editable content, confirmed quotes, “To be confirmed” treatment, and disclaimer.
14. Checklist tab: editable/checkable confirmed items plus a still-to-confirm group.
15. Questions tab: prioritised, numbered, editable questions.
16. Copy controls for generated outputs with toast feedback and clipboard fallback handling.
17. Clear/reset returns the app to its initial state.
18. Friendly empty-result and error states.
19. Accessible tabs with arrow-key behaviour, visible focus, skip link and live summary.
20. Responsive layouts tested at 1280px, 768px and 390px.
21. How it works / privacy explanation. Privacy copy states this test version runs in the browser and sends nothing unless a backend URL is explicitly configured.

## 7. Backend boundary

`src/lib/api.ts` supports an optional `VITE_API_URL`.

If configured, it POSTs JSON `{ "text": "..." }` to `<VITE_API_URL>/analyse`, validates the returned items with the Zod schema and evidence validator, and uses local rules-based analysis if the request fails or the response is invalid.

**Current status:** no backend URL/service has been configured as part of this frontend handoff. The app therefore uses its local analyser by default. Do not claim an LLM/NLP backend is running.

## 8. Testing and validation completed

Latest recorded successful checks:

- `npm run build` — passed (TypeScript build + Vite production build).
- `npm test -- --reporter=dot` — **21 unit tests passed** across 2 test files.
- `npm run e2e` — **18 Playwright tests passed**.
- Playwright includes feature coverage for F1–F17, browser console error checks, responsive overflow checks, and an axe accessibility audit.
- Axe audit: **0 serious or critical violations** in the final passing run.
- Responsive screenshots captured for 1280px, 768px, and 390px after loading and analysing the sample request.
- Screenshots were visually inspected; desktop is two-column and tablet/mobile are single-column with no horizontal overflow in the tested viewports.

Commands to repeat checks:

```bash
cd /home/nr/briefready-frontend
npm run build
npm test
npm run e2e
```

Run locally:

```bash
cd /home/nr/briefready-frontend
npm run dev
```

## 9. Debugging and fixes made during implementation

The test-first refinement loop found and fixed several issues:

- Corrected evidence navigation/focus behaviour so a note can focus its source quote and source quote interaction can return to the matching note.
- Stabilised accessible textbox labels used by tests and assistive technology.
- Disabled quote-number navigation for missing items because they have no evidence quote.
- Added disabled-number styling so unavailable navigation is visually clear.
- Changed checklist copy output to preserve checkbox state using `[x]` / `[ ]`.
- Improved question templates by semantic topic and deduplicated overlapping questions.
- Improved content-owner detection so “you’ll … provide/send/create/manage/deliver …” responsibility language is recognised rather than incorrectly treated as missing.
- Corrected a test locator that matched the wrong text ordering; this was a test selector issue, not an application logic defect.
- Fixed an accessibility label/content-name mismatch identified by axe.
- Updated the responsive screenshot test to capture the analysed review state rather than only the empty landing state.
- Used Vite preview on port 4174 for Playwright to avoid interference from the already-running development server on port 5173.
- Re-ran the full end-to-end suite after fixes; final run passed 18/18.
- Re-ran production build and unit tests; final run passed 21/21.

Earlier intermediate test runs did fail. Do not report those intermediate failures as the final state; the later complete run passed.

## 10. Known limitations / next work

- Local analysis is heuristic/rules-based, not a trained language model. It is English-oriented and can miss unusual phrasing, infer the wrong category, or need manual review.
- A phrase match is not a guarantee of semantic correctness. Keep the evidence-first review step; do not remove it.
- No persistent database or account storage is implemented.
- No backend URL is configured. Backend integration needs a defined API contract and server implementation.
- Date parsing support is included in the dependency set, but do not assume every natural-language date edge case is handled correctly.
- The app does not send client questions automatically.
- Future improvements should add more varied real-world test fixtures, especially multilingual requests, contradictory statements, unusual currency/date formats, and long pasted email threads.
- Keep the invariant tests: exact evidence offsets, no invented quote for missing items, and no unconfirmed scope in the generated brief.

## 11. Working agreements for the next developer / Claude

1. Read this log, `README.md`, and `DISCLOSURES.md` before modifying the project.
2. Preserve the evidence-first rule. Never turn assumptions into confirmed scope.
3. Do not silently broaden scope or redesign the visual language.
4. Prefer a small targeted change, then run build, unit tests, and relevant E2E tests.
5. For analyser changes, add regression fixtures and verify quote offsets.
6. For UI changes, check keyboard use, accessible names, responsive overflow, and reduced motion.
7. Do not claim a test passed unless it was actually run and its result checked.
8. Do not configure external services, transmit user requests, or add persistence without an explicit product decision.

## 12. Useful commands

```bash
# Start development server
npm run dev

# Production build
npm run build

# Unit tests
npm test

# Browser end-to-end tests
npm run e2e

# Preview production build
npm run build && npm run preview
```

---

**Handoff status:** Frontend implementation and current test pass are complete. Continue from the existing project; do not recreate it from scratch.

## 13. Visual design refinement — 2026-12-11

A second design pass replaced the previous generic hero/dashboard styling with the requested marked-up document direction.

### Visual changes
- Rebuilt the visual system in `src/App.css` using the requested CSS custom properties: mist, sheet, ink, muted, rule, teal, confirmed, unclear, and missing.
- Tightened the page to a 66rem maximum width and the requested 1.25rem mobile gutters.
- Removed the principle callout, decorative iconography, arrow icon, repeated marketing tagline, rounded sample chips, and extra hero eyebrow.
- Made the headline left-aligned and single-colour, with a concise functional explanation.
- Changed the request area into a white paper sheet with Newsreader input typography and a subtle rose margin rule.
- Replaced sample pills with underlined text links.
- Simplified the header to the brand mark and How it works / Privacy links.
- Kept the original document as a sticky paper sheet on desktop and placed it before notes on mobile.
- Reworked notes as plain rows with 3px status edges; Missing is dashed. Notes use a serif italic quote, sans-serif topic/explanation, and text-link actions.
- Kept status words visible; colour is supplementary, never the only status cue.
- Simplified tabs to underlined text and retained the single teal primary action.
- Removed smooth scrolling and kept only the short results fade and quote/note highlight transitions.
- Increased note action and reference touch targets to at least 40px.
- Added reduced-motion override and 2px teal focus outlines with offset.
- Replaced decorative icons with text; only the copy icon remains.

### Files changed in this pass
- `src/App.css`
- `src/App.tsx`
- `src/components/Header.tsx`

### Screenshot review
Generated full-page screenshots for the empty state, analysed gym example, Project brief, Checklist, and Client questions at each viewport:
- `screenshots/review/empty-1280.png`
- `screenshots/review/empty-768.png`
- `screenshots/review/empty-390.png`
- `screenshots/review/results-1280.png`
- `screenshots/review/results-768.png`
- `screenshots/review/results-390.png`
- `screenshots/review/project-brief-1280.png`
- `screenshots/review/project-brief-768.png`
- `screenshots/review/project-brief-390.png`
- `screenshots/review/checklist-1280.png`
- `screenshots/review/checklist-768.png`
- `screenshots/review/checklist-390.png`
- `screenshots/review/client-questions-1280.png`
- `screenshots/review/client-questions-768.png`
- `screenshots/review/client-questions-390.png`

The full-page result screenshots were visually inspected at desktop and mobile. Browser measurements confirmed no horizontal overflow at 1280, 768, or 390px. The original source sheet remains first on mobile; notes and drafts follow it.

### Final verification after visual changes
- `npm run build` passed.
- `npm test` passed: 21 unit tests.
- `npm run e2e` passed: 18 Playwright tests, including responsive and axe accessibility checks.
- No serious or critical axe violations were reported by the passing accessibility test.

### Remaining design trade-off
Full-page mobile screenshots are necessarily tall because the findings are intentionally presented as readable document rows rather than compressed cards. This is deliberate; there is no horizontal scrolling at the tested mobile width.
