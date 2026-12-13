# Disclosures

## Project licence

MIT. Copyright 2026 Narayan Ramawat. See the root LICENSE.

## Runtime and development dependencies

| Package | Role | Licence |
|---|---|---|
| React / React DOM | UI runtime | MIT |
| TypeScript | Language and type checker | MIT |
| Vite | Build and dev server | MIT |
| @vitejs/plugin-react | React integration | MIT |
| Tailwind CSS / @tailwindcss/vite | CSS tooling | MIT |
| @radix-ui/react-tabs | Tabs primitives | MIT |
| sonner | Toast notifications | MIT |
| lucide-react | Icons | ISC |
| chrono-node | Date phrase parsing | MIT |
| zod | Schema validation | MIT |
| FastAPI | Backend web framework | MIT |
| Uvicorn | ASGI server | BSD-3-Clause |
| Pydantic | Validation models | MIT |
| httpx | Async HTTP client | BSD-3-Clause |
| python-dotenv | Local environment loading | BSD-3-Clause |
| pytest | Backend test runner | MIT |
| Vitest | Frontend test runner | MIT |
| fast-check | Property-based tests | MIT |
| Testing Library React / user-event / jest-dom | Component testing | MIT |
| jsdom | DOM test environment | MIT |
| Playwright / @playwright/test | Browser automation | Apache-2.0 |
| @axe-core/playwright | Accessibility checks | MPL-2.0 |
| Node.js | Runtime | MIT |
| Chromium / Firefox | Browser test engines | Upstream project licences |
| license-checker | Licence inventory tool | BSD-3-Clause |

Transitive dependency licence identifiers vary by package. Inspect the lockfile and upstream package licence files before redistribution. The repository's prior captured license-checker summary (dated 2026-12-13) listed MIT 144, Apache-2.0 9, MPL-2.0 4, ISC 4, MIT-0 2, OFL-1.1 2, BSD-2-Clause 2, BSD-3-Clause 2, BlueOak-1.0.0 2, UNLICENSED 1, CC0-1.0 1 and 0BSD 1. Re-run npx license-checker --summary for a fresh dependency graph.

## Fonts

| Font package | Typeface | Licence |
|---|---|---|
| @fontsource-variable/schibsted-grotesk | Schibsted Grotesk Variable | SIL Open Font License 1.1 |
| @fontsource/newsreader | Newsreader | SIL Open Font License 1.1 |

Font assets are bundled locally; no remote font host is used.

## External service and model

Groq is an optional third-party inference API. The provider implementation calls the OpenAI-compatible Groq chat-completions endpoint. The configured model is GROQ_MODEL, defaulting to llama-3.3-70b-versatile (or AI_MODEL fallback where applicable). AI analysis is not part of local mode and is not enabled without the user consent flags and server configuration. The server masks email addresses, phone numbers and URLs before forwarding text. Groq's current data handling and service terms govern its processing; users should avoid confidential client briefs.

## AI assistance

AI tools, including OpenAI ChatGPT, helped write code and documentation and supported implementation ideas, review and test scaffolding. Narayan Ramawat designed, directed, tested and reviewed the project and is the sole participant of Team Pylons. The assistance is disclosed rather than represented as human-only work.

## Storage and outbound actions

Local mode makes no request to the backend. The browser persists only the selected theme preference. With a configured API, submitted text is sent to the BriefReady backend; that service does not persist request bodies. Optional consented AI forwards masked content to Groq. BriefReady does not automatically email clients, notify clients or transmit generated drafts to them.
