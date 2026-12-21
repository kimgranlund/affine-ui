# L-359 result

Three pattern tests, as WebKit measures text. Cause: a text range's edge is the engine's text advance; WebKit lays glyphs out in 1/64px steps, so a range end read 0.0114 to 0.0137px off the exact length where Chromium and Firefox read 0.
Fix: in the `pattern-nav-item`, `pattern-chip` and `pattern-turn` tests, a named `LAYOUT_UNIT = 1 / 64` and `nearText`, used only where a text range's edge or width is compared to a length. Every box assertion keeps 0.01.
Mutation (in a snapshot, removed): the end margin of nav-item and chip, and the turn's padding, each raised by 0.1em. Each file is red in Chromium, Firefox and WebKit (nav-item "meta text to the end edge: one margin" expected 13, got 15.19 in WebKit). The turn mutation is caught by "padded by the surface padding", not by the text-width line, which derives its padding from the element.
