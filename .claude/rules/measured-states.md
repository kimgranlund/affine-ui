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

- When a component decides a state from a child's box, build it on `kit/core/fit.js` (`fit()`, `lengths()`): compare in one coordinate space and give no verdict while the element has no box; test under an ancestor transform and zoom, and in a container shown later.
- When a state is decided from `offset*` against `client*`, sweep sizes and zooms in WebKit, where under zoom they are off by up to 2, because a failed test flips the state every frame; read lengths from `lengths()` instead.
- When the state itself sets a length it compares, trace it frame by frame under a page transition and under a kit rule that overrides one of the lengths.
- When a state rule gains a property a block strips on that component (`background: none`), drive that state inside every block and pattern that restyles it, because the state rule's two pseudo-classes outrank the block's selector.
