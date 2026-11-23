# L-004: Row previews open beside the row: result

Status: record.

## What was built

**The split.** An index (Home, a layer page, the modal) keeps whole columns free at its end. `--site-reach` in `site/site.css` is a registered length: `clamp(0, (3 columns - 9H) * 99999, 3 columns)`. The clamp technique, not a container query: a query cannot read `var(--control-height)`, and writing 9H as `144em - 936px` would copy the control token's constant. Three columns hold the preview from a part of 36H on: 1080px at 14px text (so 1280, 1600 and 2000 have it), 2232px at 22px (none at 2000), and at 10px text it exists from 360px, also while the sheet is folded. A column is a twelfth of the `sheet-part` container (so the same beside and folded); in the modal, a tenth of the dialog, as its table's spans are.

- The table is `100% + 2 inset - reach` wide on a page, `100% - reach` in the modal. Its headings take whole columns of `--site-column` (name 3, status 1 beside or 2 folded); the prose column is `auto` and gives up the three. `data-span` and `SPANS` are unchanged: the check subtracts the three from the prose span.
- The preview (`block-index > .preview`) is `max(9H, reach)` wide, so 3 columns in the field. `--recipe-preview-gap` is 0 there (`min(margin, max(0, (9H - reach) * 99999))`): the box starts on the column line, anchored to the row (position-area `right span-bottom`, top-aligned). New fallback `--recipe-preview-beside-up` (`right span-top`) first, so a low row stays beside. The preview recipe pads by `--grid-inset - border` (content one inset in).
- **Narrow: in flow.** No room beside the row: by focus or the Preview button the block takes `popover` off the part and puts it in a `tr[data-part=preview-row]` under the data row (`#intoFlow`), which pushes the rows below down. Chosen over overlay because an overlay hides the next rows from a keyboard moving down. Close puts the part back as a closed popover and removes the row. The preview row is no data row (not counted, matched, reached or a roving item). Escape, a press outside and moving to another row close it as before (dismiss with anchor = the row). Hover opens nothing there.
- State `field` on the block (ResizeObserver, one frame later, and each pointerover): there is room beside the rows. `@media (hover: hover)` hides the Preview button only while `field`, so a mouse user with no field has the button.

## Red proof (today's tree, before any CSS)

The new line "row previews beside the row" in `siteWiring`, `node scripts/check.mjs --only site`: FAIL in chromium, firefox and webkit with the same messages: `/` and `/components` at 1280px, resting the mouse on a row opened no preview (`#/components/icon`, `toggle-group`, `shells/app`, `menu-item`, `spinner`), and the modal at 1280px "the preview starts at 950, the index ends at 945" (a gap of one margin, not on a line); 29 messages in all.

## Check

`node scripts/check.mjs --only site,block-index,recipe-index,recipe-preview,recipe-sheet`: see the report. `gridWalk` knows the field (`reachCols`). Tests changed: `kit/test/block-index.test.js` (in flow where it folded: five tests), `kit/test/recipe-preview.test.js` (padding is the grid inset).

## What I saw (screenshots in the scratchpad `L-004-shots/`)

- `#/components` 1600 and 1280 by hover, Home 1600 dark with the last row (`shell-app`) and the modal at 1600: the preview is beside its row, its top on the row's top, its left on the column line (1192 at 1600, 952 at 1280), nothing under it; the table ends there with its rules; in dark the same. At 1600 it ends 5px (one inset) past the text edge, on the twelfth column line.
- 768 by focus: the preview stands in flow under the row, the rows below moved down, a Preview button beside each name.
- 400 by focus: in flow, but the table (least width two sidebars) is wider than the screen and the body scrolled right, so the names lose their first letters and the preview's left edge is cut. Not new (the table scrolls in its body at 380 before this); not fixed.

## Picks (not confirmed)

1. Three of twelve columns for the field, and 9H as its least width: the user's "last three".
2. In flow for narrow, not overlay.
3. In flow, the box starts on the table's text edge (the recipe's cell inset), not on a column line: the cell's padding beat the block's.
4. The modal's columns are tenths of the dialog, not twelve.
5. The Preview button is drawn for a mouse where there is no field.
6. The preview recipe's padding is the grid inset, not the surface padding (7px at 14px text).

## Found

- `site.css` repeats the recipe's 9H default (`calc(9 * var(--control-height))`) twice: a recipe's default cannot be read. If the preview's width token changes, so must these.
- The kit forbids a block or recipe to declare or read a public name outside its token block, so the field is the page's: the block keeps only the in-flow row and the `field` state.
- The hovered row's tint extends one inset past the table's rules to the right (the old negative margin): it touches the preview's box.
- The sheet's own negative margins, and the modal's, remain (L-005/L-006).
- Chromium positioned `position-area` fallbacks with margins fine; the preview in a top-layer popover resolves `max()` of the registered `--site-reach` (inherited px), not `cqw`.
- The recipe's four older fallbacks under/over the row remain for a popover used outside block-index.
- A window text-size change at the same width does not fire the ResizeObserver: the `field` state (the button) catches up at the next pointer move.

## Not done

- 400px: the horizontal scroll that cuts the names and the preview's left edge.
- The in-flow preview's box on a column line (it is on the text edge).
- Touch was not driven (no real touch tap on the Preview button), nor RTL; the field was measured only at the widths of the check and the screenshots.
- No mutation run on the new check line beyond the red run on the old tree.
