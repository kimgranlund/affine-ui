# L-330 result: the one fix round for L-322's review

Built in `kit/components/date-picker/date-picker.js` (`#ownDate`, `#editsOwn`, `textFor`, `#shownDate`, `oneDigitApart`), its manifest (the residual), `kit/test/date-picker.test.js`, `.claude/rules/own-writes.md` and L-322's `result.md:17`.

## What changed
1. **Blocking 1.** `textFor` keeps the pair when the value asked for is the text on screen and that text is the picker's own edited: its date text alone, or it with the joining text after, or a date text one digit from it (insert, delete, replace of a digit) with the joining text after (`#editsOwn`). The first text that is none of these drops it as every write does. `valueFor` and `#shownDate` share `#ownDate` (the pair as date text, ISO date and joining text).
2. **Blocking 2.** `#shownDate` returns the pair's date for the date text alone.
3. **A fault found while holding the digit test:** `oneDigitApart` asked both texts for a digit at the changed place, so a deleted digit ("2026-1-12" for "2026-10-12") was never one digit apart. It now asks the replaced pair, or the longer text's one.
4. **Blocking 3.** The D132 guard test types kk-Arab's own joining text (read from a picker), not a space.
5. **Sentences:** L-322's `result.md:17` (an erased time was said to be held by a test), the manifest's residual, `date-picker.js:23` (kk-CN added) and the header's D148 sentence.
6. **Learning:** one line in `own-writes.md` (15 lines).

## Tests (kit/test/date-picker.test.js, L-330 section; four languages where the engine has the data, kk-Arab always)
- a minute digit erased, blur, focus, "5"; the time selected and deleted, blur, type 21:35, and the calendar for the date text alone, before and after a blur, then the rest typed.
- the memory over a blur for a replaced, inserted or deleted digit holds; a non-digit inserted or deleted, a plain space for the joining text and a date two digits off drop it.
- another language's text: sv written, lang kk-Arab, a fresh kk-Arab-shaped text reads ISO.
- a script's write of an unreadable edit-shaped text replaces the memory.

Red under the old source (b7b1baf4's `date-picker.js`, the same tests): the three blur and calendar tests, in Chromium and Firefox (WebKit owed: the screen was unlocked when these ran).

Mutations, each alone in a snapshot copy, `check --only date-picker`; each red in Chromium and Firefox:
- G1 (the review's: `dateOfEdit` ends in `readDate`): the D132 guard test. K10 (no joining-text clause) and K3 (no `startsWith`): the same test, and the sv test.
- `oneDigitApart`: deletes dead, inserts dead, the replaced pair's digit test, the longer text's digit test: the digit-route test, each separately.
- `#editsOwn`'s date-alone case, the textFor keep removed, its `value === #partText()` clause, `#shownDate`'s date-alone line, `dateOfEdit`'s equal case and its one-digit read: each red in its own test.
- The `own.mode === 'datetime'` guard and the `parseISO` and length guard: no test could be red, as a pair is only made for a real value in its mode and a date pair's text never begins with its date text and joining text; deleted, with a sentence saying why.

## Route probe (`scripts/probes/date-picker-routes.mjs`, base = b7b1baf4's tree, head = this change, langs kk-Arab, ky, ug, kk-CN, en, de, ko, sv, all modes, 1,084 rows an engine, the two routes added by `--extra`)
Only the two new routes differ, and in each engine only the languages with data: Chromium 4 (kk-Arab, kk-CN), Firefox 8, WebKit 6 (WebKit ran in the probe). Base 2026-10-12T21:35, head 2026-12-10T21:35. Every other row, the stale-memory routes of L-273 and L-274 included, is equal.

## Check
`node scripts/stack.mjs test L-330 --only date-picker,locale,calendar,pages`: 1,080 passes, green, WebKit owed. `--static`: 580 passes, green.

## Not done
The review's notes 4 (a plain space costs the joining-text clause), 5 (the residual is wider: stated now), 6 (only the time erased, calendar on today), 9 (the probe's `editMinute` edits the hour's last digit in datetime; `scripts/` is outside the scope) and 10 (bookkeeping).
