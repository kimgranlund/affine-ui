# L-201 result: the review of L-199, the selected row under forced colours, a flush menu at a point

Status: record.

## Built

1. `listbox.css`: in the forced-colours block a flush listbox's active *selected* row takes `background: none`, so the list's forced ground (the text colour's partner) shows and not the author's tint (1.70 and 1.45 against the forced text before; the unselected row and Firefox's pass are unchanged). `background: Canvas` was refused by the token block's look-literal rule and `background: inherit` gave the list's author colour in Chromium (1.26 and 1.30), so `none` it is. The painted line in `scripts/check.mjs` now reads the row's own ground (the pixel at the row's far end) and holds the text colour (drawn from its computed value) at 4.5:1 and the inset line at 3:1 against it, unselected and selected, both pinned cells. Red on the L-199 rule in Chromium, row b only (the four lines the review gave); with the inset line at zero width red for rows a and b in all three engines.
2. `menu.css`: the `side="end"` rules (`top`, `left`, the rtl `right`, flush and plain, and the fallbacks) take `:not(:state(point))`, so a menu opened by `openAt()` sits at its point on both axes, flush or plain, with or without a trigger. Under rtl the plain `side="end"` menu at a point was misplaced by the same rules and is fixed by the same change. Test in `flush.test.js` (flush and plain, with and without `for`, ltr and rtl, 10, 14, 22px), red before in three engines.
3. Sentences: the forced-colours comments and notes in `scripts/check.mjs`, L-198's and L-199's `result.md`, the flush test's name and message (`none`, then `preserve-parent-color`), `--text-edge`'s `use` (the alert's icon gap, D116; a text control's empty end is 2M less the border, D112).

## Picks, not confirmed

- The selected row has no tint under forced colours while active (it has none inactive either: the browser forces it). Firefox's paint changed too (found by the review): the flush selected active row loses its tint there as well (rgb(184,218,255) to the forced ground, 12 Firefox cells), so a selected row is told apart by weight 500 alone.
- Thresholds 4.5:1 for text and 3:1 for the line.
