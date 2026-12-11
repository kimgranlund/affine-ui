# L-322: the picker's own date read back while its time is edited (D148)

Asked: "Read own date back" (2026-12-11), answering the question asked on 2026-12-09 under D132. Recorded as D148.
Scope: `kit/components/date-picker/`, `kit/test/date-picker.test.js`, `kit/test/locale.test.js`.

Read first:
- D132, D133, D134, D140, D142, D143, D148;
- `.claude/rules/` (own-writes.md and typed-text-readers.md above all);
- the date picker's `#wrote` (`{text, value, mode, lang}`) and how `valueFor` reads it back (L-273, L-274, L-275, L-300; their reviews are in those layers' `result.md` and in STATE).

## The fault
In a year-day-month language (ky, ug, kk-Arab, kk-CN) under `dates="locale"`, the picker writes "2026-10-12 21:30" for 10 December. A person edits only the time ("21:30" to "21:35"), or changes one digit of the date. The text no longer equals `#wrote.text`, so it is read ISO first (D132), and the date becomes 12 October. Erasing the time does the same.

## Do
1. **The fix.** When the text differs from `#wrote.text` only in its time part, or by an edit within the time part, read the date part as the picker wrote it (`#wrote.value`'s date), then read the time as typed. Same mode and language as `#wrote`, as today's pair rule.
   - "One digit of the date" changed: the date part is read in the language's own form, not ISO, since the picker wrote it in that form. Say exactly what rule you implement, and why it cannot read a text the person typed fresh (not an edit of the picker's text) differently from D132.
   - Text that never came from the picker still reads ISO first.
2. **Routes.** Drive every path that feeds the reader:
   - typing, erase-and-retype, paste, Undo and Redo;
   - a script write, `form.reset()`, a mode change;
   - a `lang` change while the text shows (D134, D143);
   - a clock change (D142).

   Do this in date, datetime and time modes, in kk-Arab (three engines) and ky (Firefox, WebKit). Run `scripts/probes/date-picker-routes.mjs` head against 1cc57765. Rows may differ only where D148 says. List every differing row in `result.md`.
3. **Tests:**
   - the four languages' time-only edit and one-digit edit keep the date;
   - a fresh ISO text still reads ISO (D132);
   - each red on the old source in the engines that have the language's data.
4. Sentences: the date picker's manifest and the header comment.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-322` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- A reviewer and another builder (L-323, in `scripts/check/`) work at the same time. Kill only your own processes, by PID.
- Scratch scripts: `l322-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-322 --only date-picker,locale,calendar,pages`. Write `result.md` here.
