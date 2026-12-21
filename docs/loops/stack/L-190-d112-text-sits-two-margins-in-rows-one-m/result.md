# L-190 result: D112, text sits two margins in, rows one margin

Status: record.

## What changed
- Input, number, select, combo box, date picker: `--<id>-end-width` is `--text-edge` (2M) less the border; the textarea's inline paddings likewise (plain over 16: 0.875em; mono over 14: 1em). Text starts 2, 10, 26px from the outer edge at 10, 14, 22px.
- `ui-field`: label and help inset `--text-edge` (fallback 1em, over the label's own 14px).
- `ui-option` and `ui-menu-item`: an empty end is `--margin` (M). A select's, combo box's or menu's row text sits 2M from the list's outer edge, on the box's text line (offset 0 at 14px; it was 12.5).
- Manifests: `tokens` lists gained `--text-edge` (and `--margin` for menu-item); notes and summaries say 2M / D112. `docs/model.md`: inset rows state 2M and M; D111's third rounding exception removed. Jig P5 holds help text at 2 * `--margin`.
- Tests: geometry, input, number, textarea, field (expectation `2(F - 9)` at 10, 14, 22px, ltr and rtl, five controls), combobox, date-picker, select (list offset 0, option end M), menu-item updated; new select test "an open list's first row text is on the box's text line" at 10, 14, 22px.

## Red before
Each expectation moved from H / 4 (rows: H / 2) to 2M, so each is red on D111's CSS (field test would read 3.5/7.5/15.5 where it wants 2/10/26; the select list offset reads 12.5 where it wants 0). I did not revert the CSS to run each red; that is from the arithmetic, not a run.

## Picks, not confirmed
- Fallbacks: `--text-edge, 0.875em` (over 16) and `1em` where the element's own font is 14 (field, mono textarea); the headless line found both.
- Listbox unchanged: it pads `max(I, 2px ring room)`; at 10px (default theme) I = 0, so rows start 3px in and the text 4px, 2px past 2M; on 2M at 14 and 22px.
- Button untouched.

## Not verified
- No screenshots taken (select list open, field sheet).
- `stack.mjs done` refused: the static check fails on `docs/STATE.md refers to Q37 / Q38` (STATE.md is the orchestrator's, out of scope). A partial `check.mjs --only` run of the named tests had no other FAIL and no skip.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The two-margin inset (L-190, L-191, D112, 2026-12-06, the user's "Option D" and "Keep buttons at H / 2").** Text sits `--text-edge` (2M) from the outer edge of what it sits in: a text control's empty end is 2M − B (input, number, textarea, select, combo box, date picker), the field's label and help 2M, an option's and a menu item's empty end M, so in a list (padding I, border B) a row's text is on the box's text line; buttons keep H / 2. L-191: a menubar's bar items take 2M (`--menubar-item-end-width`), and the command palette's field ends, group headings and empty line moved with its rows to keep one text line (both the builder's picks, not confirmed). Tests red on the old CSS (the orchestrator restored the old stylesheets and ran them). Left: a listbox pads `max(I, 2px)`, so at 10px in the default theme its text is 2px past 2M; a select with a leading icon draws its value after the icon cell, so its list's text is not on that value's line. Not reviewed.
