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
