# L-273 result

Status: record.

## What changed

D132 built in `kit/components/date-picker/` (the class and the manifest) and `kit/test/date-picker.test.js`, replacing L-271's form-first `dateIn()`.

- A text reads in this order: the text the picker itself last wrote in a date form (`#wrote`, set in `textFor` only when the text differs from the value; a limit in a message goes through the private `#shows` and writes nothing), then ISO, then the language's form. `dateIn` is ISO first. The full-ISO-with-T branch of `valueFor` is gone: `readDateTime` with ISO-first `dateIn` reads the same text, so the branch could not be red alone.
- Review item 1: a value typed or written as ISO is the same after `dates` turns on (no re-read changes it, no event).
- Item 2: `#shownDate` reads the language's form only for text the person typed (`value === #typed`, the `#typed` listener now in the capture phase on the element so the calendar's effect sees it first); a written date alone shows as ISO and Enter writes T00:00.
- Item 3: the picker's own text reads back as its value, so type-and-erase restores the value and fires nothing at blur.
- Item 4: the key probe. The calendar takes Enter and Space at its grid, after everything below it. A probe on the grid's child in the event's path (added at the calendar's capture, removed after the dispatch) reads `defaultPrevented` after every page listener on the calendar (capture), the grid (capture), a row and the day. A cancel the calendar would honour is honoured.
- Items 5, 6: tests use `kk-Arab` (year-day-month with hyphens in all three engines); each unheld line has a test red alone.
- Item 7: sentences in `date-picker.js` header, `#shownDate`, and the manifest (the date's form sentence, the datetime sentence and the new sentence on a date typed alone).

## Red proofs (a snapshot of HEAD's `date-picker.js` under the new tests; three engines each)

Red on HEAD (six tests, by its review: the bidi, written and mode test too) in Chromium, Firefox and WebKit: ISO read before the form (kk-Arab, alone and with a T); ISO typed before the opt-in kept after it; value by attribute with type and erase at blur; a written date alone shown as ISO and completed to T00:00; a cancelled Enter or Space on the calendar or grid (capture), a row or the day (capture and bubble).
Mutations of the new source, each red in three engines: own-text rule removed (own text reads back); `dateIn` form-first (three tests); `value === #typed` removed from `#shownDate` (a written 9.12.2026 shows a day); the datetime guard removed (a mode turned to date shows a day by the form); `noBidi` removed from `#shownDate`; the probe removed (cancel test).
"A date typed alone in the form shows" (L-271 note 2) and the shown-day listener's clauses stay green.

## Picks, not confirmed

- `#wrote` holds one pair and is set only when a form text differs from the value; it is never cleared, so after a clear and a retype the pair still reads back.
- `#typed` is read by `#shownDate`; the capture listener on the element is the pick that orders it before the base's handler.
- The probe is removed by `setTimeout`, not a microtask (a trusted event's microtask runs before the event reaches the grid).

## Left

- A page's cancel in the bubble phase on the grid or the calendar, registered after the calendar's own listener, runs after the grid's handler, where the calendar has already chosen and its own `preventDefault` looks the same: it cannot be told and is not honoured; the tests skip those two cases by that reason. A bubble-phase cancel on the grid or the calendar is not honoured, whenever it was registered (corrected by its review).
- Typing in kk-Arab, ky, ug or kk-CN's own form gets the ISO reading (D132's accepted cost); an own text typed after a clear is read back only while the pair stands.
- Check run: see the report.
