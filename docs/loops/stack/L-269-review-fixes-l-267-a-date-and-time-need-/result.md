# L-269 result

Status: record.

## What changed

- `date-picker.js`: `readDateTime` skips a split with no joining text (`gap`), so a year-first partial date no longer takes the time's first digit (ja "2026/12/ 21:30", zh, sv, hu, lt, fr-CA, en-CA "2026-12- 11:30 p.m."): each is unread (bad input) and a chosen day gives T00:00. The designed forms (en "12/8/2026, 9:30 PM", de "8.12.2026, 21:30", ISO "2026-12-08T21:30") still read.
- `date-picker.js`: a day already shown in the calendar proposes no change (the calendar's `proposeChange` is a no-op for an equal value), so an ISO date typed alone, then that day chosen, wrote nothing. The picker now listens on its calendar for a click, Enter or Space on the selected day and, in datetime mode while the value is not a full datetime, chooses it, writing `yyyy-mm-ddT00:00`. Holds with and without the locale opt-in.
- `date-picker.test.js`: title "a long run of white space reads fast in time mode (en and fi)"; four new tests (the seven rows plus five designed rows; ISO date that does not read keeps the time after a joining text; choosing the shown day by key and click, locale and none; the time's spans past leading white space).
- `upload.test.js`: one test that removes an upload for 20 ms, appends it again, then toggles `multiple` and changes the table and reads the created button; a page's text is kept.
- `upload.js`: unchanged. Its cloning behaviour is untouched (a question for the user).

## Red proofs (copy from `stack.mjs snapshot L-269`, the new tests over each source; Chromium and Firefox, WebKit not run)

- HEAD's date-picker.js: the seven-rows test and the shown-day test red.
- `if (!gap) continue` removed in readDateTime: seven-rows test red.
- `!gap ||` removed in timeInText: seven-rows test red (the day then keeps 01:30 etc.).
- timeInText's ISO alternative removed: the ISO-date test red.
- Span-shift loop in readTime removed: the span test red (Up in the minute steps the period).
- `#buttonWord` as a closure variable in connected(): the upload reconnect test red.
- The new calendar listeners removed: the shown-day test red.

## Picks, not confirmed

- A same-task move is no reconnect (the teardown waits a microtask), so the upload test leaves the document for 20 ms.
- The shown-day fix listens on the calendar's events rather than changing the calendar (out of scope).
- Under the seven rows the text stays as typed and is bad input; only a day chosen writes a value.

## Left

- WebKit did not run: the macOS session was locked (`CGSSessionScreenIsLocked`), so every WebKit line is owed.
- A single-click on the shown day when the value is a full datetime writes nothing (nothing to change).
- Upload's clone of an upgraded element still freezes its words (for the user).
