# L-258 result: review fixes, L-236

Status: record.

Built:
- `date-picker.js`: a change of the provider's clock reads the value again through the seam (`valueFor`), so a 12-hour text typed under h23 becomes its ISO value, valid and submitted as ISO, when h12 applies; a value read before its provider (built apart, then connected) is read again at connect, so the define order no longer matters. Nothing fires. The picker's own live rewrite and its focusout rewrite are gone: the base's `#reshow` (L-237) shows the text again at once, or at focusout while the person is typing. The effect has no guards: `valueFor` leaves any other mode's text and an empty value as they are.
- `calendar.js` `#paint`: the day that holds focus is read before the cells are rewritten; when the first column moves, focus goes to the cell that now holds that date (`preventScroll`), so it no longer stays on the cell, drops to `body` or lands on an `aria-hidden` cell.
- Manifests: locale's clock sentence, the calendar's and picker's `weekStart` (own attribute first, else the page's locale, else 1; an own attribute that is no weekday reads as 1; the picker passes it only when present), the picker's clock note (the page's locale may set the clock; a change applies at once, the value read again).

Tests (Chromium and Firefox; WebKit owed, the screen is locked), each red under its mutation (each alone, sources restored):
- value re-read off: the clock-change test (live route, typing route, the apart-then-connected route);
- focus following off: the calendar focus test (own attribute and provider, first, middle and last day);
- `#own.value` out of the paint effect: the own-attribute test (an own 1 beside a locale 0, added and removed);
- week-start always provided, and `hour-cycle="locale"` not provided: the inherit/locale test;
- `localeAt` fallback: removing the try/catch is red in "built apart"; replacing it with a default locale is equivalent (a detached tree has no provider), so it cannot be red.
- Also: line 114's read-back is now a write of "9:30 PM" read as 21:30; the end of the live test asserts h23 again; a test drives the clock and the week through `provideLocale` with a real calendar and picker.

Pick, not confirmed: an own `week-start` of "monday", "" or "9" pins Monday over the locale (the attribute is present, so the calendar reads its own, which is no weekday, so 1).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-258 to L-261 (at green-107)** passed L-258, L-260 and L-261 and failed L-259 on one regression: `<ui-locale>`'s new record filter (direct children only) drops every characterData record, whose target is the script's text node, so a table edited in place (`data`, `nodeValue`, `appendData`) is no longer followed (three engines); nothing held the filter. A full check in a clone, 9,092 passes. Holds: the L-236 faults gone (15 of 17 mutations red in three engines), reconnects follow the table both ways, framed pointer steps counted. Notes: the date picker's `localeAt` fallback can be red (a provider on a detached root) and is unheld; "the define order no longer matters" holds only for a value the later clock can read; the calendar's `preventScroll` unheld; a clean run still records 2 never-landed steps, a drag from inside a frame to outside it; `scriptType` splits names on JS white space (`&nbsp;`), `toMarkup` passes `<!--<script>` in script text and an unchecked tag name; the calendar's and locale's sentences. Picks the four layers left, not confirmed: an own `week-start` of "monday", "" or "9" pins Monday (L-258); the locale observer watches every descendant (L-259); framed steps read by `elementFromPoint`, and a script text holding its own end tag throws (L-260). Fixes: L-262 (`<ui-locale>` passes characterData records again, held by a test that counts its reads over a child calendar's repaints; the `localeAt` fallback and `preventScroll` held, the latter red in Chromium and Firefox only, as WebKit does not scroll for `focus()`) and L-263 (a step between a framed press and its release counts as framed, 0 never landed in three engines; `scriptType` splits on HTML white space; `toMarkup` refuses `<!--` in script text and a tag name outside `[A-Za-z][A-Za-z0-9-]*`, picks). Not reviewed.
