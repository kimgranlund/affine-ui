# L-165: The jig keeps the dials when switching themes

Status: done.

The user's words: "Keep the dials when switching themes". Changed: `kit/blocks/jig/jig.js`, `kit/blocks/jig/jig.manifest.ts` (one sentence), `kit/test/block-jig.test.js` (one test).

## Changes

1. The theme picker's switch no longer resets. It takes the new theme's base; each dial the user moved (its value differs from the old base) keeps its value and each unmoved dial takes the new base's value. Overrides and the undo history stay.
2. The switch is one step. `remember()` runs before it, and a snapshot now carries the theme id (`stamp()`); `travel()` (Undo and Redo) puts the snapshot's theme back (attributes, base, the picker) when it differs.
3. `changeSet().changes` after a switch is unchanged code: the dials that differ from the current base, so exactly those that differ from the new theme's.

## Red then green

New test "switching theme keeps a moved dial and the overrides...": on Affine move `/end/cell-share` to 1.5 and pin `--surface-padding` at 37; switch to Editorial: dials [1.5, 1] (Editorial's empty end), override kept, exported changes `[cell-share 1 to 1.5]`, Undo enabled, one Undo is Affine with [1.5, 0.5] and the override, Redo is Editorial, two Undos reach the state before the edits (history kept).
- Red on the old code (the reset), Chromium, Firefox and WebKit: "expected [1.5,1], got [1,1]".
- Green with the change: `node scripts/check.mjs --only block-jig`, 0 FAIL in three engines (WebKit ran).
- Mutations, each alone, each red in the new test: all dials kept absolute (also red in L-163's "dials start from the theme" test), all reset to the new base, history cleared, overrides cleared, no `remember()` before the switch (Undo does not return to Affine's dials).

## Picks (not confirmed)

- "Moved" means a value different from the old theme's base; a dial moved to exactly the new theme's value read as unmoved, so switching there and back dropped it. L-169 fixed that: the jig records the dials the user touched (a dial edit, an import's changes), carried in the history, and keeps those across a switch.
- Import of a change set that names another theme still clears the history, as L-163 built it (the brief named the picker's switch only).
- A jig reconnect still starts from Affine.

## Not proven

- A dial moved by typing then switching: proven by the review of L-165 to L-168, and held since L-169 by a test.
- No screenshot: the change is state, not paint.
