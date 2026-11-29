# L-093, group A: the button's mixed label

Status: record.

The finding (blocking, a regression from L-087): an md `ui-button` laid its label out as grid columns, so a label that mixed text and an inline element put its second piece in an implicit fourth column past the empty end, and dropped the space between pieces ("allterms"). Same in three engines.

## What changed

- `kit/components/button/button.css`: md is a block container (`display: inline-block`), not a grid. The label is the author's children in normal inline flow, one line (`white-space: nowrap`), centred in the block axis by `align-content: center` and in the inline axis by `text-align`. An empty end is an empty inline `::before` / `::after` padded `--button-end-width` (H / 2 − B), `unicode-bidi: isolate` (without it Chromium and WebKit reordered both empty ends to one side in an rtl line). An icon end floats its `ui-icon` to `inline-start` / `inline-end`, `--button-cell-width` (H − B) wide, so white space beside it is not drawn; one icon alone stays inline, H − 2B wide, centred. An md icon's box is `1lh` tall at the line's top, so its glyph centre is the line's. Size sm unchanged (its `align-items` and `justify-content`, which it took from the md rule, are now on its own rule).
- `kit/components/button/button.js`: the edge marks also follow an `IntersectionObserver` rooted on the button. An inline child (the label `span`) has no size a `ResizeObserver` reports, so hiding it with `display: none` resized nothing the observer saw; it was blockified as a grid item before.
- `kit/components/button/button.manifest.ts`: the behaviour sentence ("an inline element in the label takes a column of its own … so the label is text"), the two state sentences and the two property notes no longer speak of columns; the marking sentence names the new cue.
- `kit/test/button.test.js`: a new test, "geometry at 10, 14 and 22px: a label that mixes text and inline elements is one line in flow, its spaces kept, between the end cells": `<b>Save</b> draft`, `Agree to <em>all</em> terms`, `Inbox <span class="badge">3</span>`, `Save <kbd>S</kbd>`, a label with white space round it, an icon then a newline and text, text then an icon, and two rtl labels. Each is as wide as the same markup in a plain nowrap span, one line, H tall, its first piece H / 2 (H after an icon) and its last H / 2 (H before an icon) from its edge. A second part, per size: the label's line and each glyph centred on H / 2 (the line within 0.5px, a font's content box), and at 12em a text label centred, a start icon's glyph on H / 2 + B / 2 with the text at H, an end icon's text at H / 2, one icon alone centred. The old test's grid-column read (`gridTemplateColumns`) is now read from boxes, the same numbers 29, 14, 0.

## Red first

The new test on the old `button.css` (served by a route, three engines): FAIL in each, at 10px first, e.g. Chromium `["<b>Save</b> draft","ltr",14,3.1,7,1,true]` against `[…,0,7,7,true]`: the label 3.1px wider than in a span and its end 1px from the edge instead of H / 2. The rewritten line of the older test reads `[29,0,0]` there (the old `::after` had no padding). Before the `IntersectionObserver`, the new CSS turned the older test red in three engines at "the label not displayed by an ancestor's class: … expected [true,true], got [true,false]".

Mutations, each a copy with one rule removed, served by a route, the button file in three engines: no `align-content`, no `1lh` icon line, no start float, no end float, no `text-align: start`: the new test red in all three; no `isolate`: red in Chromium and WebKit (Firefox never needed it); `button.js` without the intersection observer: the older test red in all three at the line above.

## Check

Every other test file that mounts a `ui-button` (39), through the suite page with `button.css` served new and then old, in three engines: 1,326 passes and no FAIL in each, both ways.


`npm run check:static` on the final tree: exit 0, 452 passes, no FAIL, no skip. `node scripts/check.mjs --only button,geometry` on the final tree: exit 0, 503 passes, no FAIL, no skip, 16 browser lines in each engine; four `stale` lines (the site, the demo, the jig, the board), none from this group. The other test files, the demo and the jig did not run (partial run): the batch's full check is the gate, and any other test that read a button's grid or an icon's S-tall box would show there.

## Measured (probe, three engines, ltr and rtl, 10, 14, 22 and 22.5px)

Against the old CSS, every hug-width text-only, icon-and-label, icon-alone and tracked button lands where it did: text start and end, glyph centres, widths, to 0.01px, but in WebKit a centred text-only label whose width is not a whole layout unit starts and ends up to 0.01px off (31.01 at 22px; exact at 14px). An icon's box is now one line tall (14px at 14px text) where it was S (20); its glyph is where it was.

## Picks, not confirmed

- **A set width.** A text-only label and one icon alone stay centred. With one icon end, the icon is in its cell at the outer edge and the label sits beside it (`text-align: start`): at H after a start icon, at H / 2 before an end icon, the free space at the far side. L-087's grid centred the icon and the label together as a group. With `text-align: center` here the label centred in the rest, away from its icon; it also put half of WebKit's rounding sliver at the start, so the icon button's text read 30.01 in `geometry.test.js` (WebKit), where the edge is exactly H.
- A label wider than a set width overflows at its end edge (the grid overflowed both sides). Being a block container, a page may now give it `overflow: hidden; text-overflow: ellipsis`; the kit sets neither.

## Found

- `docs/model.md` "End cells" says one icon alone "spans the three columns"; there are no columns now (not my file).
- **Width pressure** (14px, `<ui-icon>` + "New file", old → new, the three engines alike): hug 98.22 → 98.22. `width: min-content` and a `min-content` grid track 83.22 → 69.22: the floated icon does not add to min-content (the old grid's min-content was not the hug width either); the icon stays in its cell at 1 and the text overflows the end (the old one drew the text over the icon, from 15). A 2em track: the icon at 1 and the text overflowing (old: the icon at −26.61, off the start). **An end icon at 4em** (`Next page` + icon, a label wider than the button): the floated icon drops below the line, at x 26, y 15, and `align-content` centres the two lines, so the text sits at y −1 (old: the text overflowed at the start, the icon at the end, both on the line). A regression for a label wider than its set width with an end icon; not fixed.
- `site/news.mjs`, the 0.36.0 entry, says "an md ui-button is a grid": false now (not my file).
- The floor for `align-content` on a block container (Chrome 123, Firefox 125, Safari 17.4), the `lh` unit and `float: inline-start` / `inline-end` is from memory, not looked up; all three sit under the popup floor (Chrome 129, Firefox 147, Safari 26).
- The stretched rail buttons of the jig (`jig/jig.src.html`, icon alone) keep the centred square; its comment calls the button "an md button's grid of end cells".

Shots: `shots/button-mixed-label-14px-chromium-before.png` (the old CSS) and `shots/button-mixed-label-14px-after-<engine>.png`.
