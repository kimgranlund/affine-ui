# L-183: The review of L-182: the Redo test's guard, its comments and name

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/test`, `docs/loops/stack`.

## What to fix (the review of L-182, 2026-12-05, at 2f17c8cc: pass, with notes)

Test-only; no kit source changes.

1. **The guard.** `kit/test/caret-placeholder.test.js` ~293, `if (box.value !== '')` in the erase→edit→Undo→Redo test skips nothing today (all 36 rows read in three engines) and lets a Redo that loses the edit pass: a Redo emptied after it lands (mutation L2) is green in three engines; a Redo cancelled at `beforeinput` (L1) is green in WebKit; the clear followed by `preventDefault` on Redo (L3) green in WebKit. Delete the guard so the read always runs; show L1, L2 and L3 each red in at least WebKit (through `node scripts/check.mjs --only caret-placeholder`), and the test green unmutated in three engines.
2. **Sentences.** ~292: the guard's comment goes with it. ~274: "The sequence's one Undo takes back the edit, not the erase, in all three engines; Redo replays it. Only WebKit marks the part collapsed, so only there can the clear change what Redo gives." The test's name at ~275 must say no more than the test holds after the guard is gone.

Evidence: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-182-scratch/` (`mut.py`, `runmut.sh`, `mutations.txt`, `official-*.log`).
