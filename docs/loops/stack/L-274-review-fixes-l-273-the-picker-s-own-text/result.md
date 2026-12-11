# L-274 result

Status: record.

## What changed

`kit/components/date-picker/date-picker.js`, `kit/test/date-picker.test.js`. The pair `#wrote` is now `{ text, value, mode, lang }`, exactly what `textFor` last handed the base to write.

- `textFor` replaces the pair on every call in date and datetime mode, and holds none when the text is the value (c). `#choose` takes its event data from `#shows`, so a refused pick leaves the pair alone (a).
- `valueFor` honours the pair only for the same mode and language (d, e). It stays free of side effects.
- Emptied: `changed('value')` with '' (script, person erasing, reset to nothing) (f); `formResetCallback` clears before `super`, so the reset's own write is the next pair (f); `changed('mode')` (d).
- Dates change (the locale effect): the pair is kept only where the part still shows its text and the value is still its value, so an ISO typed while dates were off is never read by the old pair (b). Hour-cycle changes keep it. Reading D132: a value typed as ISO never changes when dates turn on, as at 418cfc20.
- `#typed` is cleared when the value no longer reads from it (`valueFor(#typed) !== value`: a script write, a pick, a reset) and on a mode change and reset (g).
- Sentence at the key probe corrected as briefed.

## Red proofs (snapshot of HEAD's source under the new tests; Chromium and Firefox)

Red at 4f76e09a: a, b, c, d, e, f (script and person), f (reset), g: 8 tests, in Chromium and Firefox. WebKit not run: the macOS session is locked (the check says so).
Lines held, each red alone on the new source in Chromium and Firefox: `#limitText` back to `textFor` (min set after the text is written, so only the message touches the pair); `parseISO(clean) === null` replaced by `true` (kk-Arab datetime, ISO date alone); the capture `input` listener moved to the part (red in Firefox too now, in 4 tests: the new `#typed` clearing reads `#typed` inside `changed`, which runs inside the base's handler); the probe's removal (a spy on `addEventListener`/`removeEventListener` counts keydown listeners put on and taken off nodes in the calendar: red with the removal deleted).

## Test changed

"the picker's own text reads back as its value" (L-273) typed the shown text through `typeIn`, which empties first; under the new rule that forgets the pair, so it now replaces the text in place (`retype`: select all, type). Same assertion.

## Q44

Editing only the time of the picker's own datetime text gives byte-identical values at 4f76e09a and here (kk-Arab, de, en; Chromium and Firefox; probe run in the snapshot only, not kept).

## Picks, not confirmed

- A pair is tied to the mode and the `lang` at its write: untouched own text typed again after a `lang` change reads by the new language.
- The pair is recorded by `textFor`, which the base also calls to compare (`#reshow`) with no write; such a call replaces the pair with what would be shown. In practice the text then is the value (identity, no pair).
- `valueFor(#typed)` in `changed` decides whether the value is still the typed text.

## Left

WebKit not run for any of it. Q44 is open. A bubble listener on the grid is not seen (sentence now says so).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-274 (at a13f59c3, 2026-12-10)** failed it on one regression: the reset override and the mode-change line clear the picker's memory where nothing rewrites the part, so under kk-Arab with `dates="locale"` a default value never edited ("2026-10-12" shown for 10 December), after `form.reset()` or a mode set to datetime and back, takes 2026-10-12 and fires `change` at one character typed and erased (date and datetime, three engines; 4f76e09a kept it). Without the two `#wrote = NO_PAIR` the 91 tests stay green and those rows equal 4f76e09a (a trial, not applied). Plan defects, answered by the user (D133, D134): select all, Backspace, Undo brings the picker's own text back with the memory cleared, so the value becomes 2026-10-12 (Chromium, WebKit); a `lang` change (not followed, D130) drops the memory, so en-US "12/8/2026" under en-GB gives 2026-08-12 at a touch (three engines; 4f76e09a kept it, 418cfc20 as the head). A full check in a clone, 9,302 passes; the eight tests red on 4f76e09a in three engines; a route matrix of about 5,800 rows an engine equal 4f76e09a. Notes: test c's datetime half and test g's non-empty half cannot fail; `own.mode` and the mode clear cover each other; the `#typed` clears on mode and reset, the text half of the dates clear and the emptied clear in Firefox are unheld; a public `textFor('abc')` clears the memory; sentences in the manifest (line 158), `result.md`, the reset test's title, the queue's commit id (corrected). Its learning, for `kit/CLAUDE.md` (at its budget): when a fix clears a remembered write on an event, also drive that event where nothing rewrites the part.
