# L-083: A2UI parity: time in the date picker

Status: record.

## Built

`ui-date-picker` gains `mode`: `date` (default, as before), `datetime` or `time`. Files: `kit/components/date-picker/date-picker.js`, `date-picker.manifest.ts`, `kit/test/date-picker.test.js`. No stylesheet change: the box is the same box, so no length was added. `kit/components/calendar` is untouched.

## Picks, not confirmed (each with the A2UI property it answers)

- `mode` enum `date | datetime | time` answers `enableDate` and `enableTime` (date only, both, time only; "neither" has no meaning, so the enum cannot say it). A pair of booleans was the other option.
- Value forms (A2UI's ISO 8601 `value`): `yyyy-mm-dd`, `yyyy-mm-ddThh:mm` (the T is required; a space is badInput), `hh:mm`. 24-hour clock in every locale; no 12-hour form, seconds or zone. The text is not reformatted.
- In `datetime`, choosing a day keeps the time already typed, else writes `00:00`. `min` and `max` are read as dates there (their date part); in `time` they are `hh:mm`.
- In `time` the calendar never opens (`open = true` does nothing), and the text part is `role="textbox"` with no `aria-haspopup`, `aria-expanded` or `aria-controls`.
- Up and Down step the hour (caret before the colon) or the minute (after), wrapping inside the part, only in `time` mode (in `datetime` Down opens the calendar). Empty or invalid becomes `00:00`. Written through the change path (reason `input-change`).
- Keymap: a line and two rows (Up, Down in `time`), 3 rows in all more than before.

## Report items

- Demo: the demo's date picker holds only a date; a demo element for a time mode is a need this layer did not meet (the demo is outside its scope). Suggest `<ui-date-picker mode="datetime">` and `mode="time"` in the Day field's neighbour.

## Plan defect (one red line)

The reach line "each case reaches its state and holds still" (kit/test/cases.js, outside this layer's scope) crosses every enum value with the `open` state, so `mode=time · open` fails in all three engines: a time-only picker never opens, by design. The fix is one line in `cases.js` beside `READONLY_SHUT`: skip `open` when `v.attrs.mode === 'time'` for `date-picker`. L-078 also edits `cases.js`, so the orchestrator should make it. No other line of this layer is red: the date-picker tests (29, three engines), props, headless, examples, keymap (11 rows) all pass. Other red lines in the partial run are L-078's (`list`: catalog leak of `--list-max-size`, `/components/list` table and specimen width) and L-082's (`/components/combobox` keys table, Firefox).

## Screenshots

`shots/`: the component sheet in Chromium (14px light and dark; the "22px" files are at the page's 14px text, since the text size was not set: not a 22px reading), Firefox and WebKit (14px light). Read: the sheet shows the new summary and Use sentence; the new examples sit below the fold and were not captured. The demo has no time element, so none was taken.

## Orchestrator's completion (2026-11-28)

- **`kit/test/cases.js`:** a time-only picker has no `open` case.
- **`demo/index.html`:** gains a `mode="datetime"` picker and a `mode="time"` picker.
- **Check on the finished code:** `node scripts/check.mjs --only date-picker,pages` had no FAIL in Chromium, Firefox or WebKit.
- **Proven red:** with HEAD's `date-picker.js` back in place, three of the new tests, the keymap line and the props line fail in all three engines. The finished file was then restored.
