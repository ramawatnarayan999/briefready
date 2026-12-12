# After-refresh screenshots

The capture script is `scripts/capture-design.mjs`.

Each browser folder contains 40 full-page PNGs: `light` and `dark` themes × viewport widths 1280, 768, 390 and 320px × `empty`, `results`, `brief`, `checklist` and `questions` states.

- `chromium/` — Chromium captures.
- `firefox/` — Firefox captures.

The pre-refresh reference captures are in `screenshots/before/` (15 files). The current automated visual/axe gates are run by `npm run e2e`; the Firefox folder is a screenshot comparison set, not a separate Firefox axe test report.
