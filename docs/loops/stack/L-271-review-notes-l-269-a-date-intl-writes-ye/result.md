# L-271 result

Status: done.

## What changed

- `kit/components/date-picker/date-picker.js`
  - Note 1: `dateIn(text, form)` reads a text by the language's own form first and ISO second; `valueFor` (date mode, and the date part of a full ISO datetime) and `readDateTime` use it. Where Intl writes year-day-month (ky in Firefox and WebKit, "2026-08-12" for 8 December), the shown text reads back as 8 December. ISO the form cannot read (a month 25) is still ISO. Design: form first, ISO the fallback, since a text that fits the form is what the form wrote; for a language whose form is ISO-shaped and ambiguous, the form wins.
  - Note 2: `#shownDate()`: in datetime under the locale's dates a date typed alone in the form (en "12/8/2026", de "8.12.2026") is the calendar's value, so the shown-day choice completes it to T00:00.
  - Note 4: the shown-day listener honours a cancelled event (keydown cancelled before the calendar saw it, recorded by a capture listener since the calendar cancels its own Enter after; a click's `defaultPrevented`), takes only a real datetime as complete (`split('datetime', ...).ok`, so "T24:00" and "T99:99" are completed) and takes only a `[data-date]` inside its own calendar.
  - Note 5: `readDateTime`'s JSDoc corrected.
- `kit/components/calendar/calendar.manifest.ts`, `kit/components/date-picker/date-picker.manifest.ts`: the copy-limit behaviour line (note 7, D131), in upload's words but for "the locale" alone.
- `kit/test/date-picker.test.js`: six tests (notes 1 to 4). `kit/test/upload.test.js`: the reconnect test reads the clear part's word after the reconnect, a table change and a multiple toggle (note 6).

## Red proofs (copy from `stack.mjs snapshot L-271`, one change each; engines where red)

- Form first reversed (ISO first): ky test red in Firefox and WebKit; in Chromium Intl writes 12/8/2026 and the test holds the round trip, so it is green there by design.
- `#shownDate` removed: the typed-alone test red in Chromium, Firefox, WebKit.
- Space clause removed; each of the Shift, Alt, Control and Meta guards removed alone: the Space and modifiers test red in three engines each.
- aria-disabled clause removed: the limits test red in three engines; the shape test for a complete datetime (early return back to the old regex): red in three; aria-selected clause removed: the limits test (a second proposal) red in three; the capture-recorded cancel removed (`cancelled.has` false), the click `defaultPrevented` removed and `cal.contains` removed: each red in the page-cancels test in three engines.
- `#clearWord` moved into `connected()`'s closure (note 6): the upload reconnect test red in three engines.

## Picks, not confirmed

- Form first, ISO second, over "ISO only where the form is not ISO-shaped".
- A cancelled keydown is told by a capture listener on the calendar, so a page's bubble-phase cancel on the day itself is not seen (the calendar cancels its own Enter after it, so the two cannot be told apart there). A page cancelling at capture, or on the click, is.
- A datetime typed alone in an ISO text under ky shows in the calendar as the form reads it (8 December and 12 August are the same text there).

## Left

- A page's bubble-phase cancel on the day itself still lets the shown day be chosen.
- WebKit ran (the screen was not locked at the check).
- A full ISO datetime ("T" between date and time) is taken as ISO even under a year-day-month language: Intl never writes a "T", so it is no form text.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-271 and L-272 (at b96480a8, 2026-12-09)** passed L-272 and failed L-271 on two regressions from reading the language's form before ISO: a date typed as ISO before the locale's dates turn on (a live attribute, or `locale.define.js` loading late) silently becomes another day under ky, ug (Firefox, WebKit) and kk-Arab (three engines), 2026-12-08 to 2026-08-12, with no event; and a date alone written by attribute or script in datetime mode is shown in the calendar by the form, so Enter writes 2026-08-12T00:00, against the manifest's "a write is canonical only". A full check in a clone, 9,251 passes; about 10,500 rows an engine over 28 languages differ from 418cfc20 only in those languages and the calendar's shown day, and 0 of 5,124 without the opt-in. Notes: a typed character on a focused attribute value then flips it too; a cancelled Enter on the calendar, a row or the day still completes the shown day; the ky test cannot bite in Chromium (kk-Arab would); the "ISO that only ISO reads" test cannot fail on its name; three lines unheld (`#shownDate`'s mode guard and `noBidi`, the full-ISO branch); typed ISO under those languages means another day, validity against min and max with it (the pick's cost); sentences in the manifest, `date-picker.js`, `result.md`, the test and commit titles; two queue commit ids. The fix is L-273, by the user's answer (D132): `dateIn` reads ISO first; `#wrote` holds the picker's last form text with its value and `valueFor` reads it back first; `#shownDate` reads the form for typed text only; a probe in the event path honours an Enter or Space cancelled at capture on the calendar or grid, or on a row or the day in either phase (a bubble-phase cancel on the grid or calendar registered after the calendar's own listener cannot be told from its own and is not honoured); the ky tests moved to kk-Arab so they bite in three engines; the full-ISO `T` branch removed as dead under ISO first; six tests red on the old source and six mutations each red in three engines. Picks, not confirmed: `#wrote` one pair, never cleared (own text typed after `value = ''` still reads back); the capture `input` listener; the probe removed by `setTimeout`. Not reviewed. Its learning, for `kit/CLAUDE.md` (at its budget): when a reader's precedence changes so a stored value can read as another, drive every path that feeds it text read under the old rule.
