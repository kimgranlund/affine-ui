# L-267: review fixes of L-265

## Changed
- `date-picker.js`: `timeInText` now takes the form and gives a time only from text after a real joining text (Intl's, a T, white space or a comma) whose left part has the shape of a date in the language's form (three numeric fields in its order) or ISO. `splits` yields `gap`, whether anything joined the two sides. A time typed alone, or an unread date whose separator is the time's (fi 8.12.26), gives 00:00.
- The time reader's regex reads the trimmed text (spans shifted back), so a long run of white space is no longer cubic.
- `date-picker.manifest.ts`, header comment: the "Every other locale" sentence and "Choosing a day keeps the time already typed" are exact now.
- `upload.js`: the created button's words are rewritten only while they are empty or the kit's last write (`#buttonWord`, a class field), as the clear part does.

## Tests and red proof (copy from `stack.mjs snapshot`, three engines each)
- date-picker "writes a time nobody typed": ten typed texts (A: de 21:30, fr 18:45, en-GB 23:59, de 10:05, en 11:30 PM, 12:45 PM, ko 오후 11:30; B: fi 8.12.26, fi 12.26, da 24.12.20) give T00:00. Red on HEAD's file.
- date-picker "keeps the time after a date-shaped part": en and de designed cases, a bidi mark before the time, the 64-character cap, a date alone, and no opt-in. Red with the cap line removed, with `noBidi(value)` removed, and with the `this.#dateForm ?` gate replaced by `true ?` (that one throws on the null form).
- date-picker white space: four 3,200-character strings read under 300 ms in en and fi time mode. Red on HEAD's regex.
- upload: page text in the created button survives `multiple` and a table change. Red on HEAD's file.

## Picks, not confirmed
- The left part must match `form.re` or ISO; the 300 ms bound; the manifest wording.

## Left
- A non-digit, a run of white space and another non-digit is still quadratic (`x`, 12,800 spaces, `y`: 24 to 62 ms; corrected by the review at 86097e97). `readDateTime` needs no joining text (en-GB "1/2/20261:30" reads; ja "2026/12/ 21:30" reads as 2026-12-02T01:30): fixed in L-269.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-267 and L-268 (at 86097e97, 2026-12-09)** passed L-268 and failed L-267: (1) a year-first partial date then a time still reads wrongly in datetime mode under `dates="locale"`, since `readDateTime` needs no joining text and a separator may take white space, so the day takes the time's first digit (ja "2026/12/ 21:30" gives 2026-12-02T01:30; zh, sv, hu, lt, fr-CA too; three engines; L-265's regression, unread at cf07e5e8); (2) a plan defect: a copy of an upgraded `ui-upload` stops following `multiple` and the locale (answered as a limit, D131). A full check in a clone, 9,218 passes; a sweep of 24 languages, 1,666 rows an engine, typed, written and by attribute, rtl for ar, he and fa, found no other row that gives a time nobody typed; every claimed mutation red in three engines. Notes: four lines unheld (`!gap ||`, the ISO alternative, the span shift, upload's `#buttonWord` reset at connect); a test title says every mode; L-267's `result.md` sentence (corrected); L-268's commit in the queue (corrected); old: an ISO date alone then the shown day chosen writes no time. Fix: L-269 (`readDateTime` skips a split with no joining text, so the seven rows stay bad input until a day is chosen, which writes T00:00; the shown day chosen completes a bare date to T00:00, with and without the opt-in, by the picker listening to the calendar, a pick; the four lines and upload's reconnect each red when removed, in Chromium and Firefox; the test title). Not reviewed. Its learning, for `kit/CLAUDE.md` (at its budget): test also a part left unfinished before the next, where the year comes first, because white space allowed inside one part lets it take the next part's first digit.
