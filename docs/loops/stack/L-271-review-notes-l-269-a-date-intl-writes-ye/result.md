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
