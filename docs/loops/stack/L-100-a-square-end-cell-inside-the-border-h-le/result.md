# L-100: result

Status: record.

## Built

- An affix cell on a bordered control is H − 2B wide, a square inside the border: the glyph sits exactly on H / 2 and the text beside it starts at H − B (was H − B wide, text at H, glyph H / 2 + B / 2). Button md/lg (also a lone icon), input (also date picker, which reads it), number (icon and unit min-width), select and combobox; input's nested icon button is H − 2B at the edge and H elsewhere. CSS, manifests and `docs/model.md` as changed before the tests.
- Tests moved to the new rule, derived from H and B: `button.test.js` (icon-start and icon-end, mixed label, end icon in its cell), `input.test.js` (icon after the text), `number.test.js`, `select.test.js`, `combobox.test.js` (geometry, embedded leading icon), `geometry.test.js`. Names and comments that said "H − B" or "text at H" reworded.
- New assertion in the button's mixed-label geometry test: the start icon's box is square (width equals height, H − 2B) at 10, 14 and 22px, with and without a set width.

## Picks not confirmed

- H − 2B for all five bordered controls (the user asked about the button).
- The nested icon button (H − 2B at the edge) and the number's unit min-width follow the same rule.

## Left

- A check against the old H − B: each changed expectation names a number one border off the old one (28 against 29, text at 29 against 30, glyph on H / 2 against H / 2 + B / 2), so the old CSS fails it. Not mutation-run.
- Remaining FAIL lines in other layers' files (surfaces, block-index, site, pattern-badge) are L-101, L-104, L-105's.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Geometry:** the square end cell inside the border on all five bordered controls (L-100, D89) and the small button on it (L-114); a card's radius H / 2, a dialog's H / 2 + M (L-107); a list's rows take its corner less its padding and border (`--row-radius`; the row's own property wins; L-108); badge, kbd and tag at a control's curvature (L-104, L-111); small carets (L-117).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-100 to L-127 (2026-12-01, at green-44)** passed 26 layers and failed L-118 (a drawer's and the sidebar's ground in Firefox) and L-127 (a button with an icon between two words); 45 mutations, 41 caught. Fixed in L-128. **The review of L-128 to L-131 (2026-12-01, at green-47)** passed all four, with nine notes and no blocking finding: the full check in three engines (8,176) and 13 mutations, each caught. Built in L-132: the theme wholeness line now waits for a theme file's `@import`, so it holds Editorial in Firefox and WebKit (before, Chromium only; a mutation is red in three engines); the false sentences (the gate's pass counts in the agents and the skill, the closed question's old id where D92 is meant, "every corner square", Editorial's 0); `result.md` for L-130 and L-131. Not proven by it: a gate fixture's cases may not be independent; `notRun` and `--webkit-owed` without `--only` were read, not run. The button's shift is accepted (D91); the card's corner is a theme input since L-129 (D92); Square and Dense and Editorial draw square cards (L-130).
