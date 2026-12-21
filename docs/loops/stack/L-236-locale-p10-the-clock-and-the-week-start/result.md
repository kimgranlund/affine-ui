# L-236 result: Locale P10, the clock and the week start

Status: record.

Built (D127, D130, D87):
- `<ui-locale>` gains `hour-cycle` (`inherit`, `locale`, `h12`, `h23`) and `week-start` (`inherit`, `0` to `6`), both default `inherit`. Inherit provides nothing, so a locale above shows through; an unknown value reads as inherit. The table and the two formats are one provided value.
- `ui-date-picker` mode time: the clock is the provider's `hourCycle` when `h12` or `h23` (passed to `Intl.DateTimeFormat`), else the language's own (D87). The cache is keyed by language and cycle. A change of the provider's cycle shows the time in the new form at once, unless the part has focus (focusout does it then). The value stays ISO hh:mm.
- `ui-calendar`: the first column is its own `week-start` attribute, else the provider's, else 1. The date picker passes its own attribute only when present, and passes it whatever its value.
- Manifests: locale (two props, an example, a behaviour line); the calendar's and picker's sentences say the order.

Tests (`kit/test/locale.test.js`, six, three engines; `date-picker.test.js` one assertion changed):
- no provider: 9:30 PM under en, 21:30 under fr, 오후 9:30 under ko, Monday first; a locale that sets neither changes nothing;
- `h23` gives 21:30 under en and ko, `h12` gives 9:30 PM under fr and de, `locale` the language's; typing ISO under h23 is valid, a 12-hour text is badInput; the value stays 21:30;
- nearer provider wins, a live change of `hour-cycle` applies and returns; an unknown value is inherit;
- `week-start` 0 puts Sunday first; an own attribute wins (3, and 1 pins Monday); nested locale; live change; an own attribute added or removed later;
- arrow keys, Home and End under a Sunday-first week;
- the picker passes its own `week-start` only.

Red under mutation (each run alone, Chromium, Firefox and WebKit all red; files restored byte for byte):
- the cycle option dropped from `clockFor`: the h23/h12 test and the live test;
- the picker's live effect off: the live test;
- the calendar ignoring the locale: the week test, the keys test and the picker test;
- the locale always winning over an own attribute: the week test and the picker test;
- the picker passing `week-start` always: the picker test;
- the calendar's effect not following the own attribute or the locale: the week test.

Picks, not confirmed:
- An own `week-start` is the attribute being present. A property set back to the default 1 by script removes the attribute (the base reflects defaults as absent), so it inherits; `setAttribute('week-start','1')` pins Monday.
- `ui-date-picker` passes `week-start="1"` on when its own attribute is 1; before, it passed none. The picker test's old assertion ("the default week start is no attribute") now reads '1'.
- `hour-cycle="h12"` under a language with no day period reads as that language's twelve-hour form where Intl gives one; `h11` is not offered.
- The attribute values on `<ui-locale>` are strings, `0` to `6`, so the manifest prop is an enum, not a number.
- The picker's live rewrite skips a focused part and a non-time mode; a datetime picker does not follow the cycle (D87, datetime stays 24-hour until P13).
- `provideLocale`'s `hourCycle: "locale"` is the language's own, as the core's default.

Left: `docs/STATE.md` not touched. A language change after connect is not followed (D130).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-236 (at green-105)** failed it: a change of the provider's clock re-judges the picker's validity but not its value, so "9:30 PM" typed under h23 becomes valid and is submitted after a switch to h12 (three engines), and the value depends on the define order. Notes: the calendar's focus stays on the cell, not the date, when the first column moves (old code, newly reachable); three sentences; eight unheld lines. Fixes: L-258 (the picker re-reads its value through the seam on a clock change, so define order no longer matters; the calendar's focus follows its date; the sentences; tests for the unheld lines). Not reviewed.
