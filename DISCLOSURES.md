# Technology, licence and AI assistance disclosure

## Project licence

BriefReady is licensed under the **MIT License** (see [LICENSE](LICENSE)).

## Direct runtime dependencies (frontend)

| Package | Purpose | Licence |
|---|---|---|
| React / React DOM 19 | UI rendering | MIT |
| TypeScript 7 | Type checking and source language | Apache-2.0 |
| Vite 8 | Dev server and production bundling | MIT |
| @vitejs/plugin-react | React integration for Vite | MIT |
| Tailwind CSS 4 / @tailwindcss/vite | CSS tooling | MIT |
| @radix-ui/react-tabs | Accessible tab primitives | MIT |
| sonner | Toast feedback | MIT |
| lucide-react | Copy icon | ISC |
| chrono-node | Date phrase parsing | MIT |
| zod | Runtime API schema validation | MIT |

## Direct dependencies (backend — `backend/requirements.txt`)

| Package | Purpose | Licence |
|---|---|---|
| FastAPI | HTTP API framework | MIT |
| Uvicorn | ASGI server | BSD-3-Clause |
| Pydantic v2 | Request/response schema validation | MIT |
| httpx | Async HTTP client for Groq API | BSD-3-Clause |
| python-dotenv | Local `.env` loading | BSD-3-Clause |
| pytest | Backend test runner | MIT |

## Fonts

| Font package | Typeface | Licence |
|---|---|---|
| @fontsource-variable/schibsted-grotesk | Schibsted Grotesk Variable | SIL Open Font License 1.1 |
| @fontsource/newsreader | Newsreader | SIL Open Font License 1.1 |

Both font families are bundled locally; no external font host is contacted.

## Development and test tools

| Package / tool | Purpose | Licence |
|---|---|---|
| Vitest | Unit tests | MIT |
| fast-check | Property-based fuzz tests | MIT |
| @testing-library/react | React component tests | MIT |
| @testing-library/user-event | User interaction tests | MIT |
| @testing-library/jest-dom | DOM assertions | MIT |
| jsdom | DOM test environment | MIT |
| Playwright / @playwright/test | Browser automation and route mocking | Apache-2.0 |
| @axe-core/playwright (axe-core) | Accessibility audit engine | MPL-2.0 |
| Node.js / npm | JavaScript runtime and package management | MIT (Node.js project; npm components have their own licences) |
| Chromium | Browser used by Playwright | BSD-style Chromium project licences |
| license-checker (via npx) | Dependency licence inventory | BSD-3-Clause |

## Dependency licence inventory (2026-12-11 snapshot)

Command run previously: `npx --yes license-checker --summary`

| Licence | Package count |
|---|---:|
| MIT | 144 |
| Apache-2.0 | 9 |
| MPL-2.0 | 4 |
| ISC | 4 |
| MIT-0 | 2 |
| OFL-1.1 | 2 |
| BSD-2-Clause | 2 |
| BlueOak-1.0.0 | 2 |
| UNLICENSED | 1 |
| CC0-1.0 | 1 |
| 0BSD | 1 |

Note: At the time of that inventory, `briefready-frontend` had not yet added `LICENSE` (now MIT). Transitive packages retain their respective licences; check individual package notices before redistributing a production bundle.

## AI assistance & runtime AI disclosure

- **Development assistance:** AI coding assistants (OpenAI ChatGPT and Gemini) assisted with code generation, architecture/security review, remediation, documentation, and test scaffolding.
- **Local runtime:** The frontend analyser is local, deterministic, rules-based code; it makes no AI or network calls when `VITE_API_URL` is unset.
- **Optional backend AI runtime:** When `VITE_API_URL` is configured and the FastAPI backend has `GROQ_API_KEY` set, submitted request text is sent to Groq's chat completions API. Every returned finding is independently validated against the source text before display.
