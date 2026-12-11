# L-170: The review of L-169: the test's Undo and Reset all bite, four untested lines, a dial's Reset off the snap stops

Status: done.

## What changed

- `kit/test/block-jig.test.js`: L-169's one test is replaced by six, each in a jig of its own (`scenario()`): four read the dial on the other theme and back (Affine's empty share 0.5, Editorial's 1); one reads the export's `base.source` and the prompt's step 1; one a dial's own Reset under Soft and Roomy:
  - typed 1, there and back, and again, then Undo twice and there and back (the old Undo line read the dial with no switch, which cannot fail; its name said Undo clears the set, but Undo restores it);
  - edit, Undo, pick Editorial reads 1 with no change; edit, Undo, Redo, there and back reads 1;
  - edit, Reset all, pick Editorial reads 1 with no change; edit, Reset all, Undo, there and back reads 1;
  - typed away and back to the base is untouched (follows Editorial); an import clears the earlier touched dial and touches its own;
  - the export's `base.source` names `tokens/themes/` and `context.theme`, and the prompt's step 1 reads "base.source and each change's home", under Affine and under Editorial;
  - a dial's own Reset on Soft and Roomy's card factor (base 1.5, typed 1, Snap on) returns to 1.5 with no change.
- `kit/blocks/jig/jig.js`: a dial's Reset calls `setConstant(path, base, 0, true)`, raw, so the snap stops do not move the target. Nothing else changed.

## Red before, by mutation (jig.js, one at a time, `check --only block-jig`; each red in Chromium, Firefox and WebKit, then restored)

| Mutation | Red test (each engine) |
|---|---|
| `m: touched` dropped from `stamp()` | 3 (typed 1 there and back; Undo and Redo; Reset all and Undo) |
| `touched = s.m \|\| {}` dropped from `travel()` | 2 (Undo and Redo; Reset all and Undo) |
| `travel()` sets `touched = {}` | 3 (the same three) |
| `touched = {}` dropped from Reset all | 1 (Reset all) |
| Reset all restores the old set | 1 (Reset all) |
| Reset all marks every dial touched | 1 (Reset all) |
| `noUntouchAtBase` (typed back to base stays touched) | 1 (typed back / import) |
| import keeps the old touched set | 1 (typed back / import) |
| `base.source` sentence reverted | 1 (export and prompt) |
| prompt step 1 reverted | 1 (export and prompt) |
| dial Reset without the raw flag | 1 (the dial's own Reset) |

## Picks, not confirmed

- A dial's Reset is raw (no snap) for every dial, not only those off the stops: the base is the target.
- The `base.source` assertion holds the strings `tokens/themes/` and `context.theme`; `source` is one text for every theme, so "under a theme and under Affine" reads the same string.

## Left

- A touched dial equal to the current base stays as it is (an open question, not this layer's).
- `promptThemeFalse` and `promptPhraseGone` (step 2) were not rerun here; the L-167 prompt test holds them.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-170 (2026-12-03, at a1adc61a)** passed it: a full check in a clone, 8,290 passes; the eleven claimed mutations and nine of its own red in three engines; every Reset of 34 dials under seven themes, Snap on and off, reaches the base (952 cases), and only the twelve intended cases differ from 3561e1f3. Notes: two behaviours of a dial's own Reset are held by no assertion (that it untouches the dial, and that it is one Undo step; each a real fault under mutation, in Chromium); the test's header comment, the `base.source` test's name and message, and jig.js's comment on `raw` say more or less than is true. Built in L-171: the Reset test reads Undo, Redo and the dial back on Affine, so each unheld behaviour is red under its mutation in three engines; the sentences corrected. **Its review (2026-12-03, at f1e0f2b7)** passed it: each mutation red alone on its own read in three engines, jig.js differing from a1adc61a by one comment, the built pages equal to green-65's. Note: the Reset test's "(it is one step)" holds that a Reset is a step, not exactly one (a Reset pushing two entries stays green).
