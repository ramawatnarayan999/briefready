# BriefReady design guideline

## Design direction

Soft minimalism: calm, evidence-led, readable and restrained. The interface should feel like a careful review document rather than a marketing landing page. The only expressive peak is the reciprocal link between a note and its exact quotation, followed by the staged arrival of results.

## Colour palette and usage

### Light theme

| Token | Value | Use |
|---|---|---|
| `--page` | `#F5F8F7` | Page canvas |
| `--sheet` | `#FFFFFF` | Text areas, source sheet, notes and panels |
| `--ink` | `#0F1D26` | Main headings and labels |
| `--text` | `#1F2F3A` | Body and client text |
| `--muted` | `#3F5362` | Supporting text |
| `--subtle` | `#566A77` | Placeholder text |
| `--line` | `#D6DFE3` | Quiet separators |
| `--line-strong` | `#758895` | Form boundaries |
| `--accent` | `#0A5560` | Primary actions and focus |
| `--accent-hover` | `#07424B` | Hovered primary action |
| `--on-accent` | `#FFFFFF` | Text on accent |
| `--disabled-bg` / `--disabled-text` | `#DCE4E8` / `#52636E` | Disabled controls |
| `--ok-fill` / `--ok-text` | `#BDE8CD` / `#135A38` | Confirmed evidence |
| `--warn-fill` / `--warn-text` | `#F5D983` / `#6A4400` | Unclear evidence |
| `--miss-text` / `--miss-bg` | `#9B2543` / `#FFF3F5` | Missing information |
| `--chip-bg` / `--chip-hover` | `#E6EEF1` / `#D8E4E9` | Example chips |
| `--track` | `#E9EFF1` | Segmented-control track |

### Dark theme

| Token | Value | Use |
|---|---|---|
| `--page` / `--sheet` / `--raised` | `#0B1217` / `#131C23` / `#1A2530` | Canvas, sheet, raised surfaces |
| `--ink` / `--text` | `#F1F5F7` / `#D9E2E8` | Heading and body |
| `--muted` / `--subtle` | `#AEBCC6` / `#94A5B1` | Supporting and placeholder text |
| `--line` / `--line-strong` | `#26343E` / `#6B7F8D` | Separators and form boundaries |
| `--accent` / `--accent-hover` / `--on-accent` | `#86DCE0` / `#A6E8EB` / `#072E33` | Actions and focus |
| `--disabled-bg` / `--disabled-text` | `#1F2B34` / `#8596A2` | Disabled controls |
| `--ok-fill` / `--ok-text` | `rgba(110,214,160,.28)` / `#8FE3B8` | Confirmed evidence |
| `--warn-fill` / `--warn-text` | `rgba(245,205,90,.30)` / `#F4D77A` | Unclear evidence |
| `--miss-text` / `--miss-bg` | `#F7A3B6` / `rgba(247,163,182,.08)` | Missing information |
| `--chip-bg` / `--chip-hover` / `--track` | `#1A2530` / `#223341` / `#101921` | Chips and tab track |

The provided palette is specified as the target palette. Contrast is verified in the browser against rendered and blended surfaces; see `docs/COMPLIANCE.md` for measured outcomes. Colour is never the only status cue: labels, text and borders reinforce it.

## Typography

- Interface: Schibsted Grotesk Variable.
- Client wording, quotations and the request field: Newsreader.
- Body: 1.0625rem (17px), line-height 1.65, `--text`.
- Supporting text: 0.9375rem (15px), `--muted`.
- Labels: 1rem (16px), weight 600, `--ink`.
- Headline: `clamp(2.5rem, 5.2vw, 3.75rem)`, line-height 1.06, weight 650, letter-spacing -0.025em, max-width 16ch.
- Subtitle: 1.25rem / 1.55, max-width 52ch.
- Section headings: 1.5rem, weight 650.
- Client text: 1.3rem / 1.75 in the request; 1.3rem / 1.85 in the source sheet.
- Note quotations: 1.15rem Newsreader italic.
- Numeric counters use tabular figures. Text uses sentence case.

## Layout grid and spacing

- Main container: max-width 72rem; horizontal padding 24px, reduced to 16px below 600px.
- Desktop results: columns `1fr / 1.1fr`, 32px gap.
- At 900px and below: one column, source sheet first.
- Spacing scale only: 4, 8, 12, 16, 24, 32, 48, 64 and 96px.
- Hero top padding 64px; 24px between headline and subtitle; 48px below hero.
- Results begin 64px below the request area; footer information begins 96px after content.

## Shape, elevation and components

- Marks: 6px radius.
- Buttons, chips and tabs: 12px radius; tab buttons 10px within a 14px track.
- Notes: 16px radius.
- Request textarea, source sheet, notes panel and draft panels: 20px radius; brief editor: 14px.
- Notes use a 4px status strip for confirmed/unclear and a dashed border for missing.
- Request textarea uses a 1.5px strong border, paper-white surface, 20px radius, equal 28px/32px padding, subtle shadow and no decorative margin line.
- Primary action is 52px high; other interactive targets are at least 44px high.
- Use `--shadow-1` for sheets and notes; `--shadow-2` only for the hovered primary action.
- Header: 72px tall, brand mark and wordmark left, How it works / Privacy links and theme control right.

## AI help and consent

- AI help is off on every page load and is never persisted. The 58×44px switch has a 12px track radius and visible On/Off state.
- Turning AI on opens an inline 16px-radius consent panel. The `/health` notice is shown before the user checks the explicit consent box and confirms. Cancel returns focus to the switch; no consent is stored.
- The summary badge reflects the engine returned by the backend. If AI-derived items are present, the user can remove only those items; the source text and remaining evidence are revalidated and drafts are rebuilt.
- The privacy line distinguishes browser-only, server rules-only and opt-in AI modes. Provider retention is described only using the current provider notice.

## Floating drafts navigation

- A fixed 52px Drafts button appears only after results exist and the drafts section is outside the 15% IntersectionObserver threshold. It uses the accent surface and shadow-2.
- It scrolls to `#drafts` and moves focus to the active tab. On narrow screens it becomes icon-only and hides while an editable field has focus.
- Entrance/exit uses opacity and an 8px rise; reduced-motion removes movement. The page reserves 96px below content.

## Visual hierarchy

1. One plain-colour headline states the question the tool answers.
2. A short subtitle explains confirmed, unclear and missing.
3. The client request is the first working surface.
4. Analysis presents counts and source text beside findings.
5. Draft tabs sit below evidence and remain editable.
6. How it works and Privacy provide supporting context at the end.

## Micro-interactions

- Fast controls: 150ms ease-out.
- Standard state transitions: 250ms ease-out.
- Results entrance: 350ms ease-out, opacity 0→1 and translateY(8px)→0.
- Result summary, source sheet, notes and draft areas use restrained 80ms staged entrances; up to six notes stagger by 60ms.
- Note-to-quote linking uses a 150ms lift and a 2px outline; quote hover/focus links back to its note.
- Tabs crossfade in 200ms; active tab state transitions in 250ms.
- Rejected note fades to 55% over 200ms.
- Hover styling is limited to `(hover:hover)` devices.
- Reduced-motion mode removes movement, stagger, animation and smooth scrolling.
- Only opacity and transform are used for entrance movement; dimensions and positional layout properties are not animated.

## Accessibility

- Semantic header, navigation, main, labelled request input, sections, headings, buttons, tabs and status messages.
- Skip link, visible 3px focus outline with 3px offset, keyboard navigation and 44px minimum control targets.
- Confirmed and unclear marks have both colour and a 2px status-coloured underline; missing items have a dashed boundary and explicit label.
- Final token contrast ratios (WCAG relative luminance, rounded to two decimals; translucent dark fills blended over `--sheet`):

  | Pair | Light | Dark |
  |---|---:|---:|
  | Ink / page | 16.06:1 | 17.20:1 |
  | Text / sheet | 13.76:1 | 13.13:1 |
  | Muted / sheet | 8.00:1 | 8.87:1 |
  | Subtle / sheet | 5.64:1 | 6.79:1 |
  | Input border / sheet | 3.68:1 | 4.14:1 |
  | Accent / sheet | 8.46:1 | 10.94:1 |
  | On-accent / accent | 8.46:1 | 9.21:1 |
  | Confirmed status text / fill | 6.12:1 | 5.91:1 |
  | Unclear status text / fill | 6.20:1 | 5.64:1 |
  | Missing status text / fill | 7.08:1 | 7.71:1 |
  | Client text / confirmed mark | 10.22:1 | 6.83:1 |
  | Client text / unclear mark | 9.92:1 | 6.08:1 |

  The automated G2 gate requires 7:1 for ink, text and muted; 4.5:1 for subtle, button and status text; and 3:1 for the input boundary. All measured pairs meet their corresponding gate. The supplied brief's rounded target figures are design targets, not substituted for these computed results.
- Respect `prefers-reduced-motion`; do not rely on colour alone.

## Design highlights

The original wording remains the source of truth. A note and its quoted phrase visibly point to one another. The empty-state example is generated by the same analyser used for a submitted request, avoiding a contradictory hand-written demonstration.

## Implementation notes

Tokens live in `src/App.css`; the light theme is `:root` and dark theme is `:root[data-theme="dark"]`. The theme preference remains persisted under the existing `briefready-theme` key. `src/components/Header.tsx` contains the simple header. `src/App.tsx` composes the request, evidence and draft flows. The analyser, validator, API contract, quote offsets and persistence behaviour are intentionally unchanged.
