---
paths:
  - "kit/components/**"
  - "kit/blocks/**"
  - "kit/core/**"
  - "kit/patterns/**"
  - "kit/shells/**"
  - "kit/test/**"
---
# States decided by measuring

What to drive before a state a component decides from a box is called done. Each line is a review that failed once.

- When a component decides a state from a child's box, build it on `kit/core/fit.js` (`fit()`, `lengths()`): compare in one coordinate space and give no verdict while the element has no box; test under an ancestor transform and zoom, and in a container shown later, because a rect compared in another space, or read with no box, lost the state under a transform, a zoom or a first show (L-213).
- When a state is decided from `offset*` against `client*`, sweep sizes and zooms in WebKit, where under zoom they are off by up to 2, because a failed test flips the state every frame; read lengths from `lengths()` instead.
- When the state itself sets a length it compares, trace it frame by frame under a page transition and under a kit rule that overrides one of the lengths, because a state that compared a length it sets flipped every frame once one side was overridden (L-216).
- When a state rule gains a property a block strips on that component (`background: none`), drive that state inside every block and pattern that restyles it, because the state rule's two pseudo-classes outrank the block's selector.
- When a popup's placement moves (anchor tries, a script, a guard), drive the box at every viewport edge with a list wider than it, in both directions, and while open filter, resize, scroll, move the box by layout alone (content above it, an ancestor's transform or zoom) and pinch-zoom the page, because each of four reviews of the select list (L-383 to L-394) failed on geometry the last fix's tests never drove.
