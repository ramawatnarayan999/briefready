# BriefReady design story

## Purpose

BriefReady turns one loose client message into a reviewable project brief. It separates what the client actually said from vague language and information that still needs confirmation.

## Audience

The primary audience is a person receiving a project request who needs to understand its scope before agreeing to build or quote it. The interface assumes the reader wants evidence, not a persuasive sales experience.

## Objectives

- Preserve the client's original wording.
- Make confirmed, unclear and missing information visibly distinct.
- Keep every confirmed or unclear quotation traceable to the original message.
- Help the user produce an editable brief, checklist and prioritised clarification questions.
- Make the privacy mode visible before the user submits text.

## Core message

An assumption never becomes a confirmed requirement. Evidence comes before scope.

## Emotional journey

The first impression should feel calm and understandable. The request field invites the user to paste the message without a decorative sales pitch. Analysis then introduces structure: counts, a readable original document and concise finding cards. The peak moment is the relationship between a finding and the exact highlighted words that support it. Drafts come after that evidence, so they feel reviewable rather than authoritative.

## Visual metaphor

A marked-up client document: the left margin, readable paper surface, evidence highlights and corresponding notes evoke a careful editorial review. The interface avoids ornamental illustration, parallax and particle effects.

## User journey

1. The user sees a plain headline and a concise explanation.
2. The user pastes the original request into a spacious, labelled textarea.
3. The user may load a clothing-shop, one-line or gym example.
4. The user analyses the request and sees a summary, the original wording and grouped findings.
5. Hovering or focusing a note highlights its quotation; focusing a quotation locates the note.
6. The user edits, rejects or restores findings.
7. The user reviews and edits the brief, checklist and questions, then copies or downloads them.
8. The How it works and Privacy sections explain the method and data flow.

## Design decisions

### Style

Soft minimalism gives the client text priority. Rounded sheets and notes create a calm document surface; borders and restrained shadows separate surfaces without heavy card framing.

### Colour

The light palette uses a cool off-white page, white sheets, deep blue-black text and a muted teal action colour. Green marks confirmed evidence, amber marks uncertainty and rose marks missing information. The dark palette uses a deep blue-charcoal canvas and raised slate surfaces, with brighter status colours for legibility. These colours are semantic, not decoration.

### Layout

The request comes first without an enclosing card inside another card. Results use two columns on wide screens, with the original request first and findings beside it. At 900px and below the layout stacks, keeping the source sheet before the findings. Drafts follow the evidence.

### Interactions

150–350ms transitions make controls feel responsive without delaying work. Results enter with a small opacity/vertical transform. The note/quote relationship is the deliberate focal interaction. Reduced-motion preferences remove movement and stagger.

## Optional AI and privacy

AI help is opt-in because a project brief can contain private client details and a configured API key must never silently authorize disclosure. The switch starts off on each page load. Before enabling it, the user sees the current backend notice and must affirm consent for that request. Turning it off affects the next request immediately. The privacy line names the actual destination: browser-only rules, the BriefReady server's rules engine, or an explicitly consented masked copy sent to Groq. It does not transfer the BriefReady server's no-persistence statement to Groq. The notice is based on Groq's current data documentation, which says inference data is not retained by default but may be temporarily logged for reliability or abuse investigations for up to 30 days; ZDR can disable that exception.

## Technical storytelling

The application is a React and TypeScript frontend built with Vite. Its local deterministic analyser and evidence validator support rules-based analysis; an optional FastAPI service can add AI-assisted analysis. Quotes are validated against original text and their offsets are retained. In local mode the analysis path is in-browser and makes no third-party request. In API mode the submitted text goes to the configured BriefReady server; `/health` reports whether the AI provider is configured. The service does not persist submitted requests in its application routes. Theme preference remains local to the browser.

The layout responds at 900px and 600px breakpoints and is tested at 1280, 768, 390 and 320px widths. Keyboard focus, skip navigation and reduced motion are part of the interaction model, not later decoration.

## Evolution

The interface was simplified from a hero with an eyebrow, decorative principle card, extra pills and a bordered request card to a direct headline and request field. The request gutter's decorative margin line was removed in favour of even padding; the sample preview became real analyser output, and text contrast, surface hierarchy, target sizes and motion were specified through tokens.

## Impact

No user feedback or measured product impact is claimed in this document. The expected impact is a clearer path from an informal message to an evidence-backed draft. The compliance report and test results provide the verifiable implementation evidence.
