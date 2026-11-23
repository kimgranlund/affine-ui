# dates-fix: fixes to `ui-calendar`, `ui-date-picker`, `ui-otp`

Status: record.

Lane `dates-fix`, from the reviewer's findings on lane `dates` (`docs/loops/dates/result.md`). Touches the three component folders, their tests and the `dates` result's line 5 (it now says committed). Proofs: each new test was run against the unfixed sources (copied from the merged tree) and failed in the engines named; each guard test by removing its line, running and restoring.

## Fixed

1. **Gregorian names** (`calendar.js`): every Intl formatter passes `calendar: 'gregory'`; the numbering system stays the language's. Test "Gregorian whatever the language's own calendar" (fa, ar-SA, th, en; expectations through Intl with the same option and `formatToParts`, never a literal). Red before in 3 engines: fa gave "۱۴۰۵ آبان ۲۷, چهارشنبه" for the 18th.
2. **Reopen shows the text's date**: `UICalendar.reveal()` (new, public, no manifest field exists for methods: it is in `behaviour`) re-homes the grid on the value's month, else today, clamped. The picker calls it with `?.` on every open, before focus, on the Down and the press paths. Test "each open shows the text's date" (Down; a press) and a new keymap row (before ArrowDown, PageDown, Escape; key ArrowDown; focus on 2026-11-18). Red in 3 engines: focus on 2026-12-18; the row fails "focus is on <span>". Removing the `reveal?.()` line reddens both. The older row at KEYS[2] stays, since it still checks the attribute.
3. **Held Space**: `#held` is the key held (Enter or Space), cleared by its own keyup, and the text's keydown swallows that key. Test "a held Space on a day": red in 3 engines (value "2026-11-19  ", two extra beforechange). Held Enter beside it.
4. **OTP never scrolls**: the text part is wider than the slots by `(cell - 1ch) / 2 + gap + border width` (the indent less one character, the last character's trailing letter spacing, a caret), all tokens (`otp.css`). Test at 10, 14 and 22px, full, after typing, ArrowLeft and a click on slot 2 and slot 5: `scrollLeft` 0, `scrollWidth - clientWidth <= 1` (WebKit reports whole pixels a fraction up), each character's centre within 1px of its slot's, the end caret inside the part. Red before: scrollLeft 4 in Chromium, 7 in WebKit, overflow in Firefox. The geometry test's "text lies over every slot" now says: starts at the first slot, wider by at least M and less than H.
5. **Sentences**: readonly (manifest, `date-picker.js`, the test now named for it and driving a real click on a day: focus stays in the text, nothing chosen, Escape, Alt+Up and a press outside close it). A press on a day while readonly needed `preventDefault` on mousedown (the days take focus): added, and removing it reddens the test. Enter closes an open calendar before it commits and submits (for every picker; red without the line). Paste: see Picks. Calendar's out-of-range value sentence in both files. Tab: documented, with a test (see Picks). `dates/result.md` line 5.
6. **Absolute range**: `#lo` and `#hi` return 0001-01-01 and 9999-12-31 when min or max is empty or beyond them, so `#clamp`, `#allowed`, the month controls and `step` follow. Test at both ends (every key stays; next and previous disabled; every date well formed). Red before: "next" not disabled at 9999-12-31.
7. **Agent id** `component: 'otp'` (`otp.js`, `kit/test/beforechange/otp.js`).
8. **Tests that could not fail alone**: "focus leaving ends the hold" drops the keyup (the key stays down, and is released in a `finally`): red in 3 engines with the blur listener removed. The calendar's `preventDefault` on Enter and Space guards the page's scroll on Space: new test "Space on a day chooses it and does not scroll the page" (a 4000px page): red in 3 engines with the line removed; the held-Enter test is renamed to what it asserts.
9. **Guards**: `toggle` (a page's `hidePopover()`, awaited by the `toggle` event, no key first): red in 3 engines without the listener. `position-try-fallbacks: flip-block` (picker fixed to the viewport's bottom, F = 10, 14, 22: calendar M above the box): red in 3 engines without it.
10. **Wide glyphs**: not fixable in one text node; stated as a limit in `otp.js` and the manifest ("the slots line up for characters of the font's digit width").

## Picks, none confirmed

- **Paste into `ui-otp` drops all white space** before cutting to `length` ("123 456" is complete). Done by a capture listener on the element that stops the base's paste listener and inserts with `execCommand('insertText')`, as the base does, so `beforechange` (one) and undo are the base's. The test dispatches a `ClipboardEvent` with a stubbed `clipboardData`, as `textarea.test.js` does: not a native paste.
- **Tab with the calendar open** enters it: three stops (previous, next, the day), stated in the manifest; not made to close it, because a Tab that closes depends on the popover hiding before the browser picks the next stop.
- **Enter closes an open calendar** in an editable picker too, not only readonly.
- **`reveal()`** is a new public method of `ui-calendar`.
- The OTP's extra caret room lies outside the host's box (about a gap and a margin past its end): a page that sets the OTP flush to its right edge may get a horizontal scroll. Not measured.

## Not done

Nothing in the brief. `gridNav`, English month names, a trigger button and OTP's any-character rule are untouched. `kit/test/conformance.js` was not edited.
