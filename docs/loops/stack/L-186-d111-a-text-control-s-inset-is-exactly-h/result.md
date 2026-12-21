# L-186 result: a text control's inset is exactly H / 4 (D111)

Status: record.

## What changed

- Input, number, select, combo box and date picker: `--<id>-end-width` is `calc(H / 4 - B)` (stylesheet block and manifest default together); textarea's text padding (`--textarea-text-padding`, `--textarea-mono-text-padding`) is H / 4 less the border inline; `ui-field`'s `--field-label-padding-inline` is H / 4, its em fallback the exact ratio `calc(var(--control-height, calc(38em / 14)) / 4)`. So text, label and help start 3.5, 7.5 and 15.5px from the outer edge at 10, 14 and 22px. The manifest notes and stylesheet comments say H / 4 and D111. Icon, chevron and button cells stay H square; `ui-button`, option, menu-item rows and the OTP are untouched. Nothing rounded.
- `docs/model.md`: the End cells table has a row for a text control (H / 4, 3.5, 7.5, 15.5) and a bullet naming D111 as the third exception to "Do not round".
- No check line changed: no line refused half pixels in a component, so no exception or fixture was needed (the token groups' wholeness lines read tokens, not these component fallbacks).

## Tests (red before, green after, Chromium, Firefox, WebKit)

- New, `kit/test/field.test.js`: "a text control's text, a field's label and its help start H / 4 from the outer edge" for input, textarea, select, combo box and date picker at 10, 14 and 22px, ltr and rtl. With the old H / 2 in input, select and field it is red (the three end rules put back; also red on the token-block line).
- Updated to D111 (each was red on the new CSS with the old numbers): input (nested button row, 15 to 7.5), select (text start 15 to 7.5 and 31 to 15.5), number (15 to 7.5), textarea (padding 14 to 6.5), combo box and date picker (`E` is H / 4 for the ends; the glyph's centre stays H / 2), field (inline label padding 15 to 7.5, and the two earlier text, label, help tests).
- Gate set: input, number, textarea, select, combobox, date-picker, field, text-field, caret-placeholder: no FAIL, no skip. The L-176 to L-184 placeholder and caret tests stayed green.

## Picks, not confirmed

- A select's and combo box's list rows are no longer lined up with the box's text: a row's text sits M + H / 2 from the list's edge and the box's text H / 4 from the box's edge, so 12.5px apart at 14px where it was one margin (5px). The select test now says 12.5. Rows keep H / 2 (the brief).
- `ui-number`'s unit-less number ends H / 4 from the right edge; with a unit or icon the start stays a cell.
- `site/news.mjs` is not edited: `check` holds its newest entry to `package.json`'s version (0.39.0), so an entry for the next version waits for the bump. For that entry: "Breaking: a text control's text, and a field's label and help, move out by H / 4 (3.5, 7.5, 15.5px at 10, 14, 22px, a half pixel by D111): --input-end-width, --number-end-width, --select-end-width, --combobox-end-width, --date-picker-end-width, --textarea-text-padding and --field-label-padding-inline have new defaults; a page that lines something up with a text control's text moves it."

## Not verified

- Screenshot: `shots/input-1280-chromium.png`, the site's input sheet at 14px in Chromium: the icon cell and the box look right; no specimen there has an empty end, so the new inset is held by the tests, not seen. Not looked at: a form on the site, Firefox and WebKit on screen, half-pixel text rendering on a real screen.
- Full check not run here (the gate's named set only).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The text inset (L-186, L-189, D111, 2026-12-06).** A text control's empty end and the field's label and help moved from H / 2 to exactly H / 4 (input, number, textarea, select, combo box, date picker); buttons, option and menu rows unchanged. L-189 moved a geometry test and the jig's rule P5, missed by L-186's gate, after the first batch was red. Superseded by D112 (L-190, two margins). Its news sentence waits for the next version (`site/news.mjs` holds its newest entry to 0.39.0). Not reviewed.
