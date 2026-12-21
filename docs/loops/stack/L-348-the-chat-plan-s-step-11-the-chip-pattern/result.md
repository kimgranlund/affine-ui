# L-348 result: the chip pattern, span.chip (the chat plan's step 11)

Built: `kit/patterns/chip/chip.css`, `chip.manifest.ts`, the registry line, `kit/test/pattern-chip.test.js` and its `suite.js` entry. `node scripts/stack.mjs test L-348 --only pattern-chip,site,pages` is green (814 passes, Chromium and Firefox); WebKit is owed to the batch (the screen was locked, so no WebKit ran, here or in any mutation).

## Measured centres (Chromium and Firefox agree, px)

| F | H | chip middle | media | name | meta | remove | remove glyph |
|---|---|---|---|---|---|---|---|
| 10 | 14 | 15 | 15 | 15 | 15 | 15 | 15 |
| 14 | 30 | 23 | 23 | 23 | 23 | 23 | 23 |
| 22 | 62 | 39 | 39 | 39 | 39 | 39 | 39 |

The test reads element boxes, equal to 0.01px. A name's text range centre is not the bar: in Chromium at 14px its glyph box centre reads 22.5 against 23, a font-metric offset inside a line box that is H tall.

## Mutations (each rule removed in turn, `--only pattern-chip`, Chromium and Firefox; the unmutated baseline had 0 pattern-chip failures in both)

All red in both: max-width (6), name min-width (6), name ellipsis (6), name after media (8), name after media ignoring `[hidden]` (2), name end margin (6), meta end margin (8), media flex none (6, after adding the `flex-shrink` assertion: it was green without it, because the narrow fixture's name absorbs the shrink), remove flex none (6), media cell width (9), remove cell width (14), img padding (6), hover rule (2), press rule (2), press outside `(hover: hover)` (2), hover moving a box (2), focus ring (2), hidden (2), chip ground (4), chip height (2), vertical-align (6), radius (6), meta colour (2). The root's `align-items` was deleted instead: every part is H tall, so no fixture could need it.

## Picks for the user

- **The focus ring is on the remove button's edge, not inside the chip.** The brief says "inside the chip's box"; D66's check refuses any ring offset other than 0 by default, so the ring sits 2px outside the chip on three sides, and nothing clips it (the chip has no overflow). A page that wants it inside sets `--pattern-chip-focus-offset` to the negative of the ring's width. Not built as the brief reads.
- **H only, no `data-size`.** The combo box's chip keeps `--nested-height`; the manifest says so in the height property's note.
- **Text ends are one margin from what follows them** (a cell or the edge): name and meta both carry `--margin` at the end, so a name or meta before the remove cell has M plus the glyph's own inset. A hidden media or remove leaves M, not 0.
- **Grounds:** the chip is `--color-track` (a neutral badge's); hover on the remove button `--color-press`, press `--color-line` (the next steps of the neutral scale). Headless, `--color-line` falls back to gainsboro, the chip's own ground, so press is invisible there.
- No `user-select` rule: a chip's text is selectable.
- The image part is drawn one slot square (`--pattern-chip-media-size`), by padding inside an H cell.

## Seen

Screenshots at 10, 14 and 22px, Chromium and Firefox, `docs/loops/stack/shots/chip-<F>px-<engine>.png` (a fixture page on the kit's CSS: plain, media and meta, everything, image, a narrow container, rtl). Chips are one height, text and glyphs centred, the long name ellipsizes with the meta and remove intact, rtl mirrors the cells. The 1px gif I used for the image is transparent, so its cell shows blank.
