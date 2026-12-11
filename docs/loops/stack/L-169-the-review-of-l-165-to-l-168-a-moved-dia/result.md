# L-169: The review of L-165 to L-168: a moved dial survives a switch there and back, and the notes

Status: done.

## What changed

- `kit/blocks/jig/jig.js`: the jig records the dials the user touched (`touched`, a map of paths). A dial edit sets it (clears it when the value is the base's); an import sets it to the paths its changes name; Reset all and an import clear the rest; the undo history carries it (`stamp`, `travel`). The theme picker keeps a touched dial's value, even one equal to the new base, and gives the others the new theme's value. `base.source` and prompt step 1 are true under a theme (home names the file).
- `kit/test/block-jig.test.js`: a test does Affine, Editorial, Affine with the empty-end share typed to 1 (Editorial's base), then Undo and Reset all; the Copy as prompt test asserts the theme prompt names no group stylesheet or token manifest.
- `jig/CLAUDE.md`: four regions, ten marks; `themeFromChangeSet` builds the result and checks neither `base.version` nor `from`.
- L-165 and L-167 `result.md`: the false sentences corrected.

## Red before, per engine

- Old rule (`values !== base` decides "moved"): the new test fails in Chromium, Firefox and WebKit ("back on Affine ... expected 1, got 0.5").
- `var theme = false;` in `promptText`: the Copy as prompt test fails in all three engines.
- WebKit ran (screen unlocked).

## Picks, not confirmed

- Typing a value equal to the current base makes the dial untouched.
- An import touches exactly the paths in its changes.

## Left

- The change-set-to-theme conversion for a non-Affine theme (D101) is unchanged.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-169 (2026-12-03, at 3561e1f3)** failed it on its test: the behaviour holds (34 dials, six themes, both directions, Snap on and off, about 1,200 trips and 18 scenarios in three engines, every export exactly the dials off the picked theme's base), but the new test's Undo and Reset all assertions cannot fail (six mutations of the touched set's Undo, Redo and Reset all handling stayed green in three engines, each a real fault in a probe). Notes: no assertion holds a dial typed back to its base being untouched, an import clearing the earlier touched set, the new `base.source` text or the prompt's step 1; the test's name and two comments are false. Old (since L4): with Snap on, a dial's own Reset went to the snap stop nearest the base, so it missed a base off the stops: a theme's (Soft and Roomy's card, dialog, region and page factors, Editorial's card and page factors), or Affine's once a dial the stops derive from had moved. A touched dial equal to the picked theme's base is hidden state: no row, no Reset, typing the same value does not untouch it, an import of that export drops it, and a hand-written change with `to` equal to `from` is touched. Built in L-170, which no reviewer has read: L-169's test replaced by six (four read the dial on the other theme and back; one reads the export's `base.source` and the prompt's step 1; one a dial's own Reset under Soft and Roomy), so the Undo, Redo and Reset all handling of the touched set, a dial typed back to its base, an import clearing the old set, `base.source` and the prompt's step 1 each fail under their mutation (eleven mutations, each red in three engines); a dial's own Reset returns it to the base unsnapped. Left: a touched dial equal to the picked theme's base (above).
