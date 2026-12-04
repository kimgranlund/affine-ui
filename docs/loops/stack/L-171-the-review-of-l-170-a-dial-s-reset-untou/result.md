# L-171: The review of L-170: a dial's Reset untouches and is one Undo step, held; the test's sentences

Status: done.

## What changed

- `kit/test/block-jig.test.js`: the dial's Reset test (Soft and Roomy's card factor) gains two reads: after the Reset, Undo reads the typed 1 and Redo the base (the Reset is one step); after the Reset, picking Affine leaves the dial at Affine's 1 with no change (a raw Reset untouches). Sentences: the scenario comment now says four tests read the dial on the other theme and back, and that each mutation the record lists is red on a line here; the export test's name and message say what `base.source` and the prompt's step 1 hold.
- `kit/blocks/jig/jig.js`: one comment only (raw is used by the solver and a dial's own Reset). No behaviour change.
- L-170's `result.md`: the "What changed" line for the six tests corrected.

## Red before, by mutation (jig.js, one at a time, `node scripts/stack.mjs test L-171 --only block-jig`, then restored)

| Mutation | Result |
|---|---|
| `if (v === base[path] && !raw) delete touched[path]` (rawResetStaysTouched) | the Reset test red in Chromium, Firefox and WebKit |
| `if (!raw) remember()` (resetNoRemember) | the Reset test red in Chromium, Firefox and WebKit |

Without either mutation: 553 passes, green.

## Left

- The two mutations were run through `test`, which prints the failing test per engine, not which assertion; each read was added for one mutation and the pairing was not isolated by removing the other read.
