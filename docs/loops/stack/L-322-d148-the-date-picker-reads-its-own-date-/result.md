# L-322 result: the picker's own date read back while its time is edited (D148)

Built in `kit/components/date-picker/date-picker.js` (`oneDigitApart`, `dateOfEdit`, a `mine` argument of `readDateTime`, `valueFor`), the manifest's sentences (lines 159, 160) and the header comment.

## The rule
In datetime under `dates="locale"`, when the picker has a remembered write (`#wrote`) in datetime mode whose text starts with `writeDate(its date) + joinerFor(lang)` (so the same language form, as the pair rule), `valueFor` hands `readDateTime` that date text, its ISO date and the joining text. For each split whose joining text is exactly the picker's own:
- the left part equal to the picker's date text is the picker's date;
- the left part one inserted, deleted or replaced digit from it is read in the language's form first (then ISO if that is no day);
- anything else reads ISO first (D132). The time is read as typed, as before.

Text that never came from the picker (no pair) or joins its parts otherwise (an ISO "T") reads as before. Why a fresh text is not read differently from D132: only a text that repeats the picker's own date text and its own joining text (or is one digit from the date) is affected, and that is the same text as an edit. Residual, not separable by text: a fresh text typed over that repeats both ("2026-10-12 21:35" over a ky picker holding 10 December) keeps 10 December. A one-digit text that is no day in the form (2026-10-13) still reads ISO. Date mode and time mode are unchanged (D148 names datetime).

## Route probe (`scripts/probes/date-picker-routes.mjs`, base = HEAD tree equal to 1cc57765 in kit/, head = this change; langs kk-Arab, ky, ug, kk-CN, en, de, ko, sv; all modes, 1,068 rows an engine)
Differing rows, all datetime, only in the four languages, all three routes that edit a time: "edit one minute", "hour-cycle h12 to h23, edit minute", "focused hour-cycle h12 to h23, edit minute".
- chromium (kk-Arab, kk-CN; no ky or ug data): 6 of 1,068.
- firefox (all four): 12. webkit (kk-Arab, ky, ug; no kk-CN): 9.
Each: value 2026-10-12T21:35 before, 2026-12-10T21:35 after. "edit one minute" at the 25:30 row differs in an intermediate event only (final badInput both). A first build also differed in "typed over ISO" and "typed over, erased" (a fresh ISO with a T read as the picker's date); the joining-text clause removed them. Not in the probe's routes: a one-digit date edit and an erased time (held by the tests). Paste, Undo/Redo, script write, reset, mode and lang changes: no row differs.

## Tests (kit/test/date-picker.test.js, L-322 section)
- time edited one digit keeps the date (four languages where the engine has the data; kk-Arab always): red on the old source in Chromium, Firefox, WebKit.
- one digit of the date edited reads in the form (11 December from "2026-10-12" to "2026-11-12"): red on the old source in three engines.
- not an edit: fresh text with no pair, a date far from the own, one digit off that is no day, an ISO T over the same digits: pass on the old source (they pin D132); the T case is red in three engines with the joining-text clause removed.
Which languages ran per engine is not printed.

`node scripts/stack.mjs test L-322 --only date-picker,locale,calendar,pages`: 1296 passes, green, WebKit ran (screen unlocked).

## Did not run
The full check; real keyboards IME; ky and ug in Chromium (no data there). Picks: one-digit means one insert, delete or replace of a digit; the joining-text clause.
