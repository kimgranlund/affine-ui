# L-099 result

Status: record.

## Built
- `tokens/materials/materials.css` and `materials.manifest.ts`: under Physical, Frosted Glass and Liquid Glass the lifted and floating reliefs have a clear border (`--relief-lifted-edge` and `--relief-floating-edge` are `transparent`; Physical's were `initial`), and the layers outside or on the border are gone: the outer half-border shade ring (`0 0 0 B/2`) and the inset half-border lit ring. The lit top and left lines, the weaker bottom and right ones, the sheen, the glow and the cast stay: they are the one border.
- Five paint roles nothing reads are removed from both files: `--paint-bevel-ring`, `--paint-rim-frosted-ring`, `--paint-rim-frosted-outer`, `--paint-rim-clear-ring`, `--paint-rim-clear-outer`. The recess ring (flush and recessed wells) is untouched.
- `kit/test/materials.test.js`: Physical's lifted and floating border is clear (was "keeps every edge"), and no lifted or floating shadow of Physical, Frosted or Liquid glass has a ring layer (zero offset, zero blur, a spread), in both schemes. Both fail on the old CSS (the old Physical shadow had `0 0 0 0.5px`).
- `site/copy.mjs`: no sentence describes a ring; unchanged. `materials-sheen.test.js`: unchanged, still holds.

## Proof
Screenshots in `shots/`: `before-*` (Chromium) and `after-*` (Chromium, Firefox, WebKit) of the demo's button, card, a card corner at 3x (`zoom`) and the dialog, at 14px, light and dark, for the three materials, on a gradient page. Read: the old edge was a dark outer ring, a clear or component border and a lit line inside; now one lit line per edge on glass, and under Physical a bevel line with the cast carrying the outline. Ground paints under the clear border (no component sets `background-clip`).

## Picks not confirmed
- Physical's edge is clear too, so its only edge is the bevel's top line, the bottom shade and the cast; in light the lower edge of a button is softer than before.
- The lit line sits one border width inside the visible edge (an inset shadow cannot reach the border area); the strip outside it shows the face, and at 3x reads as part of one edge, not a second line.
- Flush and recessed wells keep their half-pixel ring and lip: not a double line (one inset ring inside a well).

## Left
- A lit colour as the edge itself (one value) was not needed.
- Frosted and Liquid dark dialogs are busy over text behind them in WebKit (as before). Not re-measured: the site's Materials strip by screenshot.
