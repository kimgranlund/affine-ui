# L-182 result

Status: record.

## What changed

- `kit/components/text-field/text-field.js`: the `beforeinput` clear of a `collapsed` phantom part skips `historyUndo` only; `historyRedo` is cleared like any edit. The comment says why (WebKit's one Redo is two steps: the phantom back, then the edit made on an emptied part).
- `kit/test/caret-placeholder.test.js`: a test added (erase, first edit, Undo, Redo, reading `.value`, form data and box height; two erases, three edits, ltr and rtl); the mark test's height baseline `one` is read after `await settled()`; its message and the L-181 comment reworded ("Undo is not cleared").

## The proof

- Mutation A, `historyRedo` clause put back: red in WebKit only, 1 FAIL line (the new test); Chromium and Firefox green (they never collapse). Green with the fix, three engines.
- Mutation C1 (`#sync` keeps `data-phantom`): the mark test fails in Chromium (attribute cell: got `[true,"pre-wrap",...,true]`) and in WebKit, where the last cell (rendered height over 1.5 times the baseline) now reads false: got `[true,"normal","a  b\nc",false]`, so the cell is red alone there (before: true).
- `npm run build` exit 0. `npm run check:static` exit 0, "all checks passed", no FAIL, no skip (stale lines for three pages and the board only). `check.mjs --only input,number,textarea,combobox,date-picker,otp,text-field,caret-placeholder`: exit 0, no FAIL or skip, all three engines ran (screen unlocked, read before each WebKit run).

## Picks not confirmed

- The new test reads after Redo only where `box.value` is not empty; the read is skipped where the value after Redo is empty; no row is skipped at this commit, and a Redo that loses the edit passes (the review of L-182).
- The height baseline is still a ratio (1.5 lines), not an exact count.

## Left

- Playwright's WebKit undoes no erase, so the test's Redo path is the one that engine gives, not a real Safari's; mutation A was red in WebKit all the same. A real Safari's Undo and Redo are unread.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-182, 2026-12-05, the user's "Yes, build fixes").** The `beforeinput` clear skips `historyUndo` only; a Redo step is cleared like any edit, since the step it replays was made on the emptied part. A test of erase, first edit, Undo, Redo (red in WebKit only), reading `.value` and the box height, ltr and rtl, is red with the `historyRedo` clause put back (WebKit only) and green after. The mark test's height baseline is read after the write settles, so under the `#sync` mutation its height cell is false on its own in WebKit. The code comment and two test sentences corrected. Left: the height read is a ratio (over 1.5 lines); the Redo read is skipped where Redo leaves the value empty, so a Redo that loses the edit passes (no row is skipped today); a real Safari's Undo and Redo are unread. **Its review (2026-12-05, at 2f17c8cc)** passed it: a full check in a clone, 8,368 passes; in WebKit Enter, Backspace, "y", Undo, Redo gives "y" at one line, and 510 Undo/Redo rows, 504 collapsed-state rows and 756 more equal b605991c (DOM, mark and selection too on the 510); Chromium and Firefox equal dbc5655d; the Undo skip, the new Redo test (red in WebKit alone with the clause back, all 12 rows) and the moved height baseline (red in WebKit alone) each bite. Notes: the Redo test's guard `if (box.value !== '')` skips nothing today and lets a Redo that loses the edit pass (emptied after it lands: green in three engines; cancelled: green in WebKit); the test's comments at caret-placeholder.test.js ~274 and ~292 and its name say more than it holds while the guard stands. Unproven, a model only: Chromium with the mark forced suggests a real Safari's Redo of a paste after Undo could give "\ntwo" where "one\ntwo"; Playwright's WebKit cannot show it.
