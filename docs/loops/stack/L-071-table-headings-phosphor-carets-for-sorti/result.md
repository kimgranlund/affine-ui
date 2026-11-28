# L-071 result

Status: record.

## What changed

- `kit/patterns/table/table.css`: the sort mark is a CSS mask of Phosphor's bold path on `th::after`, painted by `background-color` (no text character, so no glyph in the heading's accessible name). Ascending is caret-up, descending caret-down, `aria-sort="none"` caret-up-down. `th[data-grab]::before` is dots-six-vertical, with `cursor: grab` on the heading. A `forced-colors: active` rule gives each mark `forced-color-adjust: none` and `CanvasText`.
- `kit/patterns/table/table.manifest.ts`: `data-grab` in the children text and notes; the example has a grabbable and ascending column, an idle sortable one and a descending figure column; properties `--pattern-table-caret-idle-fg`, `-caret-size`, `-grab-fg`, `-grab-gap`; `--pattern-table-caret-fg` now `currentcolor`; tokens gain `--icon-sm`, colours swap `--color-accent` for `--color-faint`.
- `kit/components/icon/marks.js`: three added exports (`CARET_UP`, `CARET_DOWN`, `DOTS_SIX_VERTICAL`); no component reads them, no look changes.
- `kit/test/pattern-table.test.js`: marks hold no text and differ, size is `--icon-sm`, gaps, colours per state, a public property reaches each, the CSS paths equal `marks.js`, headings stay one line.

## Picks, not confirmed

- Name `data-grab` (beside `data-figure`: a heading attribute naming a look; "grab" is also the cursor).
- Size `--icon-sm` (F, under the 1.5F line); gap `--gutter` for both marks.
- Colours: sorted caret takes the heading's own ink (accent retired; nothing broke); unsorted caret `--color-faint` (headless `darkgray`, as the index's); grabber `--color-quiet`.
- The caret sits right after the text, so in a figure column it ends at the cell's end.
- The grabber is inline at the heading's start, so a `data-grab` heading's text sits one grabber plus gap right of its column's cell text.
- Whole heading takes `cursor: grab`.
- A mask paints with `background-color`, which forced colours turn to Canvas (Chromium: the mark vanished; Firefox: the idle caret and grabber did), hence the media rule.

## Seen

Painted pixels (probe in the scratchpad, 22px, Chromium, Firefox, WebKit, light and dark): each mark paints inside its 22px box only (0 points outside), the same bounding box in the three engines within 1px (caret-up 3.5 to 19 across, up-down 6.5 to 16, grabber 7 to 14.5). Under forced colours, after the media rule, all four marks paint in Chromium and Firefox; WebKit does not emulate forced colours (it painted as normal). Screenshots (Chromium 10, 14, 22px light and dark; Firefox and WebKit at 14px) are in `shots/`; read at 22px light and 10px dark: carets crisp and centred on the text, grabber a faint 2 by 3 dot grid.

## Not true now in docs/STATE.md

The table caret gaps under "Known gaps" (accent caret Lc 19 and not a manifest pair; caret glyph in the heading's name; `aria-sort="none"` shows no caret) are fixed.

## Not done

- The pixel test in a check line: pixels can be read only through a page screenshot, which lives in `scripts/check.mjs` (as the spinner's), outside this brief's scope. Plan defect: a follow-up with `scripts/check.mjs` in scope should turn the scratchpad probe into a line. The in-suite test reads computed style and the path copy only.
- No before screenshots.
- `table.index` keeps its text arrows (not named by the brief); the validator checks no attribute of a pattern, so `data-grab` has no rule.
