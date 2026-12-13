# BriefReady

BriefReady turns one pasted client project request into a review that shows what the client **confirmed**, what is **unclear** and what is **missing**. Every confirmed or unclear point quotes the client's own words, so nothing is guessed.

Built by Narayan Ramawat, Team Pylons.

&nbsp; Source: https://ramawatnarayan999.github.io/briefready

![BriefReady showing a request with highlighted quotes and review notes](docs/images/hero-light.png)

## What it does

A freelancer pastes a request from email, chat or a marketplace. BriefReady marks each detail, shows the original text beside the review, and drafts three things from the confirmed details only: a project brief, a deliverables checklist and a short list of questions to send back to the client. The user can edit, reject and copy everything. Nothing is ever sent to a client automatically.

Example request: *"Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP."*

| Status | Result |
| --- | --- |
| Confirmed | An e-commerce website for a clothing business |
| Unclear | "modern", "Budget negotiable" and "ASAP" each leave a decision open: the look, the amount and the date |
| Missing | Pages, features, who supplies the content, payments and shipping, hosting, what "done" means |

## Why it exists

Freelancers and small teams often start work from a request that leaves out the pages, features, content, deadline or definition of done. Client and builder then find out they expected different things after time has been spent. BriefReady shows those gaps before work starts and turns them into questions.

The users described in the plan (solo freelancers, small teams, newer freelancers) are working hypotheses. No outside user feedback has been collected yet. See [docs/user-feedback.md](docs/user-feedback.md).

## How it works

```mermaid
flowchart TB
  subgraph IN["In your browser: input"]
    A1["Paste a client request<br/>Clean the text: line breaks,<br/>spaces, 6000 character limit"] --> A3{"Server address<br/>configured?"}
    L1["Local rules engine<br/>Works offline. Also the fallback<br/>if the server fails or times out"]
  end
  subgraph SV["BriefReady server (optional)"]
    S1["Size cap, rate limit<br/>and server rules engine"] --> S3{"AI help on and<br/>consent given?"}
    S5["Server checks every quote<br/>against the text"]
  end
  subgraph AI["AI provider (opt-in only)"]
    M1["Mask emails, phones<br/>and links"] --> G1["Groq suggests items,<br/>mapped back to the original text"]
  end
  subgraph OUT["In your browser: review"]
    V1["Check every quote again<br/>at its exact position"] --> R1["Review screen: original text<br/>beside the notes. Edit,<br/>reject or add items"]
    R1 --> D1["Drafts: brief, checklist,<br/>questions. You copy and<br/>send them yourself"]
  end
  A3 -- "No" --> L1
  A3 -- "Yes" --> S1
  S3 -- "No, rules only" --> S5
  S3 -- "Yes" --> M1
  G1 --> S5
  S5 --> V1
  L1 --> V1
  classDef browser fill:#F5F8F7,stroke:#0A5560,color:#0F1D26,stroke-width:1.5px
  classDef server fill:#E3EFF1,stroke:#0A5560,color:#0F1D26,stroke-width:1.5px
  classDef ai fill:#FBEFC8,stroke:#6A4400,color:#0F1D26,stroke-width:1.5px
  classDef check fill:#BDE8CD,stroke:#135A38,color:#0F1D26,stroke-width:2px
  class A1,A3,L1,R1,D1 browser
  class S1,S3 server
  class M1,G1 ai
  class V1,S5 check
```

If the diagram does not render, open [docs/flow-map.svg](docs/flow-map.svg).

1. **Paste.** One request, from any source. The text is cleaned and limited to 6,000 characters.
2. **Analyse.** A rules engine finds stated details and vague wording. With a server and the user's consent, an AI model can suggest extra items.
3. **Check.** Every confirmed or unclear item must quote words that really appear in the request, at the exact position. Items that fail are dropped, and the user sees how many.
4. **Review and copy.** The user edits the review, then copies the brief, checklist or questions.

## Try it in two minutes

1. Open the app and press **Clothing shop** under the request box.
2. Press **Analyse request**. Hover or focus a note to see its quote light up in the original text.
3. Press **Edit note** on one item, change it, and save. Press **Reject** on another, then **Restore**.
4. Open **Drafts**. Switch between Brief, Checklist and Questions, edit any text, and press **Copy**.
5. Repeat with the keyboard only: Tab, Enter, Space, the arrow keys on the tabs, and Escape.
6. AI help is off by default. It works only with the backend and only after the user turns it on and agrees to the notice.

## Round 2 judging guide

| Criterion | Points | What to look at | How to check it |
| --- | --- | --- | --- |
| Core workflow runs end to end | 30 | Paste, analyse, review, edit, drafts, copy | Try it in two minutes; `npm run e2e` |
| Technical depth and reliability | 25 | Evidence validator, two analysers, safe fallback, limits, opt-in AI | `npm test`, `npm run e2e:api`, `pytest -q` |
| Progress against the plan | 20 | Round 1 plan compared with what exists | [Progress against the plan](#progress-against-the-plan) |
| The three improvements you named | 15 | Quote checking, vague-term detection, editing and copying | [The three improvements](#the-three-improvements) |
| Usability so far | 10 | Keyboard use, themes, phone layout, accessibility tests | [Usability and accessibility](#usability-and-accessibility) |

### Core workflow runs end to end

The full path works in the browser with no server: paste, analyse, review, edit, drafts, copy. The Playwright suite in `e2e/` walks this path, including the event-brief checks in `e2e/event-compliance.spec.ts`.

### Technical depth and reliability

- **Evidence validator.** `src/lib/validate.ts` and `backend/app/evidence.py` check that each quote equals the text at its offsets, counted in UTF-16 units so emoji and accents are safe. Missing items carry no quote.
- **Two rules engines.** `src/lib/analyser.ts` runs in the browser. `backend/app/analyzer.py` runs on the server. The browser engine is also the fallback when the server fails, times out or returns unusable data.
- **Server protection.** Per-IP rate limit, request-size cap, security headers, strict request schema, and a CORS allowlist. The frontend sets a Content Security Policy that allows only the configured API origin.
- **Optional AI.** Groq can suggest extra items only when the request carries both consent flags and the server has AI enabled and a key. Emails, phone numbers and links are masked first. Returned offsets are mapped back to the original text and validated like any other item.
- **Tests.** {{N_UNIT}} frontend unit and property tests, {{N_E2E}} browser tests, {{N_E2E_API}} API-mode browser tests and {{N_BACKEND}} backend tests, run on {{DATE}}. Property tests (fast-check) generate random text and confirm that every shown quote is real.

## The three improvements

| Improvement | Where it lives | How to see it | Status |
| --- | --- | --- | --- |
| **A. Quote checking with a safe fallback** | `src/lib/validate.ts`, `backend/app/evidence.py`, `src/lib/api.ts` | The evidence line under the summary. In `e2e/api.spec.ts`, forged evidence is dropped with a visible count and an offline server falls back to local analysis | {{STATUS_A}} |
| **B. Better detection of contradictions and vague terms** | `src/lib/lexicon.ts`, `src/lib/analyser.ts`, `backend/app/analyzer.py` | Press **Gym booking**: a request that calls itself simple but lists many features is flagged. Negated phrases are not treated as requirements | {{STATUS_B}} |
| **C. Easier editing and copying, including on a phone** | `src/App.tsx`, `src/App.css` | Edit, reject and restore notes, add your own item from selected text, editable drafts, copy buttons, Markdown export, print layout, 44 px touch targets, a single-column layout at 390 px | {{STATUS_C}} |

## Progress against the plan

The plan is the Round 1 submission. Statuses are shown as they are.

| Stage in the plan | Status | Evidence |
| --- | --- | --- |
| Interviews and survey | Not done | [docs/user-feedback.md](docs/user-feedback.md) is an empty form. No outside feedback has been collected |
| Request examples and a test set | Done | Test requests written by the author are in the analyser tests. None come from outside users |
| Acceptance checks | Done | `e2e/event-compliance.spec.ts` covers the event-brief capabilities and the visual and accessibility gates |
| Core workflow end to end | Done | `e2e/features.spec.ts` |
| Testing clear, vague, incomplete and contradictory requests | Partly | Automated fixtures cover these cases. No testing with outside users yet |
| Accessibility | Done | Keyboard-only tests and axe checks in `e2e/`, in light and dark |
| Privacy notice | Done | The consent panel and the notice from `/health` |
| Limitations and roadmap | Done | This README |
| Presentation | Not yet | Planned for Round 3 |

## Usability and accessibility

- Works with the keyboard alone: skip link, visible focus rings, tabs that follow the standard arrow-key pattern, and focus that returns to where the user was after each action.
- Light and dark themes, both checked for contrast. Status is always shown in words as well as colour.
- Layout works from 320 px wide to desktop. Touch targets are at least 44 px. Motion is switched off when the system asks for reduced motion.
- Automated checks run axe in both themes and fail on serious or critical issues.

## Ready for Round 3

**Known limitations**

- The rules are heuristic and English first. Other languages give weaker results, and the app warns the user.
- One request per analysis. No client history, accounts or integrations.
- Free hosting can sleep after inactivity, so the first server request can be slow. The app then offers local analysis.
- AI help depends on an outside provider and the user's consent. Results from it are only suggestions and must pass the same quote check.
- No outside user feedback has been collected yet.

**Roadmap**

1. Run short sessions with freelancers and record the results in `docs/user-feedback.md`.
2. Share one rule list between the browser and server engines so they cannot drift.
3. Add more languages to the vague-term list.
4. Add an export that keeps the evidence quotes next to each brief item.

## Privacy, security and responsible design

- **Browser only by default.** Without a server address, nothing leaves the browser. The only thing stored is the light or dark theme choice.
- **Server mode.** The request text goes to the BriefReady server for analysis. The server does not write submitted requests to storage.
- **AI is opt-in.** It is off on every page load. Turning it on shows a notice and needs a tick-box. Only a masked copy goes to Groq, and what Groq does with it follows Groq's own terms, which the notice describes.
- **Human in control.** Every item can be edited or rejected. The app never contacts a client. Each draft is labelled as a draft for review, not a contract or quote.
- **Pasted text is data.** Instructions hidden in a request cannot change how the tool behaves.
- **Secrets.** API keys live only in the backend environment. Nothing secret is placed in the frontend build.

## Tech stack and services

| Name | Used for |
| --- | --- |
| React, Vite, TypeScript | Frontend |
| Tailwind CSS, Radix Tabs, Sonner, lucide-react | Styling, tabs, notifications, icons |
| chrono-node | Reading dates in requests |
| Zod | Checking data from the API |
| Schibsted Grotesk, Newsreader | Fonts, bundled locally through Fontsource |
| FastAPI, Pydantic, Uvicorn | Backend |
| Groq (model set by `GROQ_MODEL`) | Optional AI suggestions |
| Vitest, React Testing Library, fast-check | Unit and property tests |
| Playwright, axe | Browser and accessibility tests |
| pytest | Backend tests |

Licences and AI assistance are listed in [docs/disclosures.md](docs/disclosures.md). The design and data flow are in [docs/architecture.md](docs/architecture.md).

## Run it yourself

**Frontend only (no server, no AI)**

```sh
npm ci
npm run dev
```

Open the address Vite prints, normally `http://localhost:5173`.

**With the backend**

```sh
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --port 8000
```

In a second terminal, from the project root:

```sh
echo "VITE_API_URL=http://127.0.0.1:8000" > .env.local
npm run dev
```

**Turn on AI help (optional)**

Add your Groq key to `backend/.env` and set `AI_ENABLED=true`. All settings are listed in `backend/.env.example`. Never commit `.env`. Check the connection and the consent rules:

```sh
cd backend
python scripts/check_groq.py                        # key, model and JSON output
python scripts/check_groq.py --app http://127.0.0.1:8000   # also checks the running API
```

**Tests**

```sh
npm run build
npm test
npx playwright install chromium
npm run e2e
npm run e2e:api
cd backend && pytest -q
```

## Project structure

```
src/         Frontend: analyser, validator, drafts, API adapter, interface
e2e/         Playwright browser tests
backend/     FastAPI service, tests and scripts
docs/        Architecture, disclosures, user feedback, flow map, images
.github/     Workflow that publishes the frontend to GitHub Pages
```

## Contributions and AI assistance

Narayan Ramawat is the only participant of Team Pylons. He defined the problem and requirements, directed the design, ran and reviewed the tests, and decided what to ship.

AI assistants (ChatGPT and Claude) helped write code, documentation and the Round 1 plan under his direction. This is disclosed under the event rules. Details are in [docs/disclosures.md](docs/disclosures.md).

## License

MIT. See [LICENSE](LICENSE).
