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
