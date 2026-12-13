# BriefReady

BriefReady turns one pasted client project request into a review that shows what the client confirmed, what is unclear and what is missing. Confirmed and unclear points quote the client's own words, so the tool never invents a requirement.

Built by Narayan Ramawat, Team Pylons.

Live demo: https://ramawatnarayan999.github.io/briefready
Source: https://github.com/ramawatnarayan999/briefready

![BriefReady showing a request with highlighted quotes and review notes](docs/images/hero-light.png)

## What it does

A freelancer pastes a request from email, chat or a marketplace. BriefReady shows the original text beside the review, then drafts a project brief, a deliverables checklist and a short list of questions for the client. The brief and checklist use confirmed details only. Everything else says "To be confirmed". The user can edit, reject and copy every part, and the app never contacts the client.

Example request: *"Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP."*

| Status | Result |
| --- | --- |
| Confirmed | An e-commerce website for a clothing business |
| Unclear | "modern", "Budget negotiable" and "ASAP" each leave a decision open: the look, the amount and the date |
| Missing | Pages, features, who supplies the content, payments and shipping, hosting, what "done" means |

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

The browser has a full rules engine, so the product works with no server. With a server address configured, the text goes to the BriefReady server, which runs its own rules engine and can ask Groq for extra suggestions when the user agrees. Every quote is checked on the server and again in the browser. If the server fails, the browser falls back to its own engine.

## Try it

1. Open the live demo, press **Clothing shop**, then **Analyse request**.
2. Hover over or tab to a note. Its quote lights up in the original text.
3. Edit one note, reject another, then restore it.
4. Open **Drafts**, change some text, and press **Copy**.

The live demo runs in your browser and sends nothing anywhere.

## What works and what does not

Working:

- Paste, analyse, review, edit and copy, end to end
- Confirmed, unclear and missing labels with exact quotes and an evidence check on every item
- Detection of deliverables, dates, budgets, pages, features, responsibilities, technology and vague wording
- Edit, reject and restore items, and add your own item from selected text
- Brief, checklist and prioritised questions from confirmed details only, with export and a print layout
- Light and dark themes, a phone layout and keyboard use
- An optional FastAPI backend with a rate limit, a size cap and security headers

Not working yet:

- AI help works only some of the time. I have not found the cause yet, so it is not part of the live demo.
- No outside user has tested the app. The users in the plan are still assumptions.
- The rules are heuristic and English first. Typos and other languages give weaker results.
- The browser and server engines are separate code and can disagree on edge cases.
- One request per analysis. There are no accounts and no saved history.

## Round 2 judging guide

| Criterion | Points | Where to look |
| --- | --- | --- |
| Core workflow runs end to end | 30 | The live demo and `e2e/features.spec.ts` |
| Technical depth and reliability | 25 | `src/lib/validate.ts`, `backend/app/evidence.py`, the fallback in `src/lib/api.ts`, `e2e/api.spec.ts` |
| Progress against the plan | 20 | The table below |
| The three improvements you named | 15 | The Round 3 plan below |
| Usability so far | 10 | Keyboard use, dark mode, phone layout and the axe checks in `e2e/` |

## Progress against the Round 1 plan

| Stage in the plan | Status |
| --- | --- |
| Paste, analyse, review and clarify, end to end | Done |
| Quote check with a safe fallback | Done |
| Vague terms and contradictions | Partly: vague terms and a simple-versus-many-features check are in |
| Easier editing and copying, including on a phone | Done |
| Optional AI with a privacy notice | Partly: built, but unreliable |
| Accessibility | Done |
| Interviews and survey | Not done |
| Presentation | Not yet |

## Round 3 plan

1. **Reliable AI help.** Find out why AI suggestions sometimes fail and fix it, then report the success rate from a test run.
2. **Accounts and saved briefs.** Optional sign-in, a page for saved briefs, and about, privacy and error pages. Using the app without an account stays possible.
3. **Conflict detection with a test set.** Find at least five kinds of contradiction in one request and measure the accuracy on 50 labelled requests.

## Tech stack

React, Vite and TypeScript for the frontend, with Tailwind CSS, Radix Tabs, Sonner, lucide-react, chrono-node and Zod. FastAPI, Pydantic and Uvicorn for the backend. Groq for optional AI suggestions. Vitest, React Testing Library, fast-check, Playwright, axe and pytest for testing. Schibsted Grotesk and Newsreader fonts are bundled locally. Licences and AI assistance are listed in [docs/disclosures.md](docs/disclosures.md). The design is described in [docs/architecture.md](docs/architecture.md).

## Run it yourself

Frontend only:

```sh
npm ci
npm run dev
```

With the backend:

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

To try AI help, add your Groq key to `backend/.env` and set `AI_ENABLED=true`. All settings are listed in `backend/.env.example`. Never commit `.env`. This script checks the key, the model and the consent rules:

```sh
cd backend
python scripts/check_groq.py --app http://127.0.0.1:8000
```

Tests:

```sh
npm run build
npm test
npx playwright install chromium
npm run e2e
npm run e2e:api
cd backend && pytest -q
```

## Privacy and security

- Without a server address nothing leaves the browser. Only the light or dark theme choice is stored.
- With a server, the request text is sent to the BriefReady server. The server does not write it to storage.
- AI help is off by default. It runs only when the request carries both consent flags and the server has AI enabled. Emails, phone numbers and links are masked first, and Groq's own terms apply to the masked text.
- Pasted text is treated as data, so instructions hidden in a request cannot change what the tool does.
- API keys stay in the server environment and never reach the frontend build.
- The app never contacts a client. Every draft is labelled as a draft for review, not a contract or quote.

## Project structure

```
src/         Frontend: analyser, validator, drafts, API adapter, interface
e2e/         Playwright browser tests
backend/     FastAPI service, tests and scripts
docs/        Architecture, disclosures, user feedback, flow map, images
.github/     Workflow that publishes the frontend to GitHub Pages
```

## Who built it

Narayan Ramawat is the only participant of Team Pylons. He defined the problem, directed the design, ran and reviewed the tests, and decided what to ship. ChatGPT and Claude helped write code, documentation and the Round 1 plan. This is disclosed under the event rules, and details are in [docs/disclosures.md](docs/disclosures.md).

## License

MIT. See [LICENSE](LICENSE).
