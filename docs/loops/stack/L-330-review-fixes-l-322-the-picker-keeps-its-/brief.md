# L-330: the review of L-322's fixes (one round)

Asked: the standing "Yes, build fixes", for the review of L-322 (2026-12-11). The review is in `docs/loops/stack/L-322-*/result.md`, under "## Review"; its probes are in the scratchpad's `review-L-322-probes/` (read and copy them; do not edit them). D148 is the user's.
Scope: `kit/components/date-picker/`, `kit/test/date-picker.test.js`, `.claude/rules/own-writes.md`.

Read first:
- D132 to D134, D140, D142, D143, D148;
- `.claude/rules/own-writes.md` and `typed-text-readers.md`;
- the reviews of L-273 and L-274, in their `result.md` files: the stale-memory faults this must not bring back.

## Do
1. **Blocking 1, a blur in mid-edit.** At focusout over text that does not read, the base asks `textFor` for the unreadable value (`text-field.js:395`), and `date-picker.js:412` replaces the memory (`#wrote`) with `NO_PAIR` while the picker's date text is still on screen.
   - Keep the pair across that focusout while the part's text still begins with the pair's date text and joining text, or is one digit from it, under D148's rule. Drop it at the first text that no longer does.
   - The memory then always describes what is on screen, the rule `own-writes.md` states.
   - Drive both routes the review names, in the 9 cells (an engine and a language with year-day-month data):
     - Backspace one minute digit, blur, focus, type "5";
     - select the time and Delete, blur, type 21:35.
   - Drive the stale-memory routes of L-273's and L-274's reviews again. None of them may change from b7b1baf4: the route probe, head against b7b1baf4, rows may differ only on the two new routes.
2. **Blocking 2, the calendar.** When the text is the pair's date text alone (time and joining text erased), `#shownDate` shows the pair's date, not the ISO reading.
3. **Blocking 3, the test.** The two D132-guard assertions (`date-picker.test.js` 1685-1686, 1693-1694) type the language's own joining text. Each must be red under the review's mutation (`return readDate(left, form);` at `date-picker.js:265-266`), in three engines where the data exists.
4. **Unheld:**
   - `oneDigitApart`'s insert and delete branches and its digit test;
   - the `own.mode === 'datetime'` and `parseISO` guards;
   - `startsWith` at ~460.

   Each must be red under its own mutation.
5. **Sentences,** in the review's words:
   - L-322's `result.md:17`;
   - the manifest's residual (~160);
   - `date-picker.js:23`, which leaves out kk-CN.
6. **The learning:** one line in `.claude/rules/own-writes.md`, within the budget: when a reader starts to depend on the memory of the kit's own write, drive a blur over text that does not read, then the next edit.

This is the one fix round. Whatever a later review finds is recorded, not built tonight.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-330` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l330/`), never under `scripts/`. Every `cd` ends `|| exit 1`. The screen may lock; WebKit is then owed.
- Test: `node scripts/stack.mjs test L-330 --only date-picker,locale,calendar,pages`. Write `result.md` here.
