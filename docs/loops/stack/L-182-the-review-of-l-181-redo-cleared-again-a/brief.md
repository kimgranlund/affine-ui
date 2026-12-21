# L-182: The review of L-181: Redo cleared again, a Redo test, the height cell's baseline

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/text-field`, `kit/components/textarea`, `kit/test`, `docs/loops/stack`.

## What to fix (the review of L-181, 2026-12-05, at dbc5655d: fail)

1. **Blocking regression, WebKit (a plan defect: L-181's brief asked for it).** `kit/components/text-field/text-field.js` ~625 skips the `beforeinput` clear for `historyRedo`. In WebKit one Redo press fires two `historyRedo` steps: the first puts the phantom "\n" back (marked `collapsed`), the second replays the edit, which L-180 made on an emptied part. With the skip: Enter, Backspace, "y", Undo, Redo gives value and form data "\ny" and a box 1.67 lines tall, where every earlier commit gives "y" at 1 line; paste gives "\none\ntwo" where "one\ntwo"; Enter "\n\n" where "\n". Remove the `historyRedo` clause; keep the `historyUndo` skip. Add a WebKit test of erase (Enter, Backspace and at least one other path), first edit (a letter, a paste, Enter), Undo, Redo, reading `.value` and the box height; it must be red on dbc5655d's files in WebKit and green after, ltr and rtl.
2. **A cell that cannot fail in WebKit.** `kit/test/caret-placeholder.test.js` ~233-238, the mark test's height cell: its baseline `one` is read before the write of 'x' lands, so it is 0 in WebKit. Read `one` after `await settled()` (16.49px in WebKit) so the cell goes red on its own under mutation C1 (`#sync` keeps `data-phantom`) in WebKit.
3. **Sentences.** text-field.js ~623-624: "Not for Undo (L-181): the browser restores what it erased, and emptying the part first would leave nothing to restore. A Redo step is cleared like any edit: the step it replays was made on the emptied part." The test message at ~238 (two lines vs 1.5 times a baseline); the comment at ~242 "Undo and Redo are not cleared" -> "Undo is not cleared".

Evidence: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-181-scratch/` (`shot.mjs` the five-key repro, `mech.mjs` the per-step log, `pa.mjs` with `specU1..3.mjs`, `mut.py`, `runmut.sh`).
