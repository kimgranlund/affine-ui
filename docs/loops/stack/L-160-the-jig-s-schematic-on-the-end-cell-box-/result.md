# L-160: The jig's schematic on the end-cell box model

Status: done.

The user's words: "Build all five as one layer". Changed: `kit/blocks/jig/jig.js` and `kit/test/block-jig.test.js`. `jig.css`, `jig.manifest.ts` and `jig/jig.src.html` are untouched; the manifest says nothing of the schematic or the context values.

## Changes (jig.js, `draw()`)

1. **The cell follows its dial.** A cell is `--end-cell-share × H − 2B`, an empty end `--end-empty-share × H − B`, each read through the jig's probe from the host's own tokens (`probeLength`, unrounded), clamped at 0 as padding is. The canvas text measure is gone.
2. **An empty end.** `leading` and `trailing` also accept `none`, on the panel (a "none" button added to `#c-lead` and `#c-trail` by the script when the markup has none) and on import (`importSet`). An end with none is drawn as the button's empty end (a dashed box at reduced opacity, no glyph) with its own dimension, "end 14" at 14px. `#hero` drops the icon for none. A label-only button is drawable.
3. **Vertical dimensions.** The left chain is border, cell (the inside height, "cell 28"), border; with no cell at either end the middle reads "inside 28". The cell's glyph is centred both ways in its box. The inset and slot bands run the label's span only, and their dimensions (inset, slot, inset) are a chain on the right, with thin extension lines from the label's edge.
4. **Case and tracking.** The label is measured from a hidden DOM span in the host that reads `--label-case` and `--label-tracking` as the button does, and drawn with the same case and letter spacing. The label segment includes the tracking's indent (the button's `text-indent`), so the widths add up; the top dimension names the case and tracking.
5. **Totals.** "width n" under the parts, "H n" on the outer box.

## Tests (`kit/test/block-jig.test.js`, one new)

"the jig schematic equals a real ui-button at 10, 14 and 22px": a `ui-button` is mounted in the jig's canvas (frame of the built page) and its lead end, trail end, label (with indent), width and height are read from its boxes; the drawing's `data-dim` texts must match, for five end pairs (md/sm, lg/md, none/sm, md/none, none/none), at 10, 14 and 22px, under default inputs and under Editorial's (uppercase, 0.12em, empty share 1); then the cell dial (share 1.5 moves the cell 15px at 14px text), the empty-end dial (1.5 against 0.5 is 30px), the inside height 28 and two cells drawn.

Red before: run against the untouched `jig.js` it failed in Chromium, Firefox and WebKit ("default 10px md/sm lead: the drawing has no such dimension"). Mutations on the new code, each red in all three engines: cell fixed at H − 2B ("cell share 1.5: lead: the drawing says 28, the button is 43"); no tracking indent in the label ("Editorial 10px md/sm: label: the drawing says 46.25, the button is 47.45"); empty end fixed at H / 2 ("Editorial 10px none/sm: lead: the drawing says 6, the button is 12.99"; the default share 0.5 cannot show it, only Editorial's 1 does).

## Picks (not confirmed)

- Tolerance **0.02px**, not 0.01: a layout box is a multiple of 1/64px, and Chromium gave a 0.0125 difference at Editorial 10px (tracking 1.2px). A missing tracking or a fixed cell is 1px or more, so the line still bites.
- Names: `cell`, `end`, `inside`, `width`, `H` (was "height"); the "none" button's label is "none"; `data-dim`, `data-kind`, `data-end` attributes on the drawn parts (the test's handles).
- The slot and inset chain moved to the right of the box, with extension lines across the trailing end; the alternative is a chain inside the label span.
- The "none" buttons come from the script, not the panel's markup; adding them to `jig/jig.src.html` is the alternative (the script's guard then skips them).
- The margins of the drawing grew (right 118 to 170, bottom 78 to 112).

## Seen

Chromium screenshots at 14px, in `shots/` (`jig-sheet-<state>-14px-chromium.png`): both icons (cells 28, width 96.44, H 30), both empty (end 14, width 68.44), Editorial with an empty leading end (end 29, label 61.63 in capitals, tracking 1.68), cell share 1.5 (cells 43, width 126.44). Read: the cells, ends, bands and dimensions sit where they should; the thin extension lines of the slot chain run across the trailing end, which reads acceptably.

## Not proven

- The full `npm run check` (only `--only block-jig`, three engines, WebKit ran, 0 FAIL, and `npm run check:static`: "all checks passed").
- Screenshots in Firefox and WebKit; the Tune dialog's copy of the jig on the site was not looked at; sm buttons are not drawn.
- A button with only a spinner, badge or kbd, or an icon alone, is not drawn.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The jig's schematic on the end-cell box model (L-160, 2026-12-03, the user's "Build all five as one layer").** It draws each icon cell at `--end-cell-share` × H − 2B and an empty end at `--end-empty-share` × H − B (leading and trailing take "none"), a cell as a square of the inside height, the slot and inset bands over the label only, the label in the theme's case and tracking, and a total width and H. A test holds five drawn dimensions (each end, the label, the width and H) to a measured `ui-button` within 0.02px at 10, 14 and 22px, icons and empty ends, default and Editorial, and the inside height at 14px (red before in three engines); the inset, slot and border dimensions are held by nothing; the icon dimension, the bands and the drawn label's style are held since L-163. Picks, not confirmed: the slot chain to the right, the names `end`, `inside`, `width`, `H`, the "none" buttons added by the script. Not drawn: an icon-only or sm button, a button holding a spinner, badge or kbd. L-161 corrected the end-of-check line's sentences (the review of L-159).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-160 and L-161 (2026-12-03, at 82a6bfaa)** passed both: a full check in a clone, 8,236 passes in three engines; the drawing matches the jig's own button within 0.02px in three engines by click and by import, at 10 to 22px, border 0 to 2, shares 0.5 to 2; the site's Tune draws the same; L-161's message prints under a mutation. Notes, not built: the "none" button, the hero's icon for none, the bands' span, the empty end's box, a glyph in a non-square cell and the drawn label's case and tracking are held by no assertion (eight mutations together stayed green); "none" wraps to a line of its own in the 404px panel (jig page and Tune at 1600 and 400px); at cell share 0.5 the button squeezes its glyphs to the 13px cell while the drawing keeps 17 and 20 and overflows; the jig page has no input for `--label-case` or `--label-tracking`, and the built jig declares both on its host, so a root theme cannot reach them: item 4 shows only when a script sets them on the host; doubled spaces in a label are drawn wider than the button draws them (old). The test's false comment fixed in L-162.
