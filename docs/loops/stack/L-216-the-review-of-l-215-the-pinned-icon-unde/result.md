# L-216: result

Status: record.

Built, uncommitted. `node scripts/stack.mjs test L-216 --only button,block-composer`: 722 passes, green (button 614 and block-composer 623 alone). `--static`: 497 passes, green. Screen unlocked.

## Built, per brief item

1. `button.js` (pinned end icon). The decision no longer reads the icon's box. A page's absolute icon is told from the stylesheet's pin by computed lengths in one space: used insets (top, bottom, inline-end) all 0, the width equal to the button's `padding-inline-end` (the same token) within 1, the height at least half the button's inside. With no box on the button (closed dialog, hidden parent) it keeps the state it has. Why by what pins it: the pin is the stylesheet's inset 0, so it needs no box, no tolerance that depends on zoom, and does not flip with the state it sets. Tests: eight sweeps (ancestor and root, zoom .5, .75, .8, 1.5), sm and md, 10 to 24px (7 sizes), two shapes: `icon-end` kept, then after `append(' ')` and a class toggle the state and width do not flip over 6 frames. Fixture d (page's `inset-inline-end: 3px`) added to the existing page-box test.
2. `composer.js`, no models menu. The observer takes `characterData` and `subtree`; the block's own writes go through `#ours()`, which takes the records back, so they are never read as the page's. A page write while dropped is adopted as the label (no write-back, `#show(button, false)`), the name is the new text. Test: in place while whole then narrow and widen; in place while dropped then widen, the row inside the box.
3. The fit reads computed lengths in fractions of a pixel (border-box from `width`/`height` and borders; end cell from the icon's computed width), one space under scale and zoom. Test at 10px: 14em down to 12em in quarters, monotone, dropped at 13em.
4. Scale/zoom test finds the drop point by bisection to an eighth of a text size; tolerance a quarter of a text size (zoom 0.4). `room0` removed (replaced by "label whole before the growth"); `flex-shrink` read by the width of a dropped button in a box of 8 times its size, no computed read.
5. Built: the leading icon's cell is subtracted from the room. Test at 14 and 22px: just above the drop point the label has at least a control height less a text size between the two cells.
6. Sentences: the fit's comment (computed lengths, not offset*: see Found), L-215's `result.md` line 19.

## Red before (each mutation, engines named)

- Old box test in `inRow`: red in webkit (zoom .75, .8, ancestor and root) and firefox (zoom .5); fixture d red in all three.
- `characterData` and `subtree` observer removed: red in all three. Old write-back (no adoption, `#show(own)`): red in all three. (Either half alone is equivalent: a pick, not held separately.)
- Whole-pixel `offsetHeight`/`clientWidth` fit: the 10px test red in all three. Leading cell subtraction removed: red in all three.
- Viewport-rect fit with the unzoomed padding: scale .8 test red in all three (a viewport rect with a scaled room alone is green: a ratio).
- `flex-shrink: 0` removed from `:state(compact)`: red in all three (14 expected, got 2).

## Picks

Computed lengths instead of the brief's "offset*/client*" wording (offset* are whole pixels, which is the 10px fault); a pin's width is read against the button's own end padding; a button with no box keeps its state; an icon with no inside height passes the half test; a zoom's tolerance 0.4em.

## Found, left

- Firefox at zoom .5 (sm, 10px) lays the button out with a zero inside height; the pin passes there only because the height test is against that inside.
- The manifest says nothing of the leading icon in the fit (built, not stated).
