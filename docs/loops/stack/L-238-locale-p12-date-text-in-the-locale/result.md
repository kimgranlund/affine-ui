# L-238 result: Locale P12, date text in the locale (date mode)

Status: record.

Built (D127, D130; plan step P12):
- `<ui-locale dates>` (`inherit`, `iso`, `locale`, default `inherit`): inherit provides nothing, so a locale above shows through; an unknown value reads as inherit. A manifest prop, value notes, an example ("Dates in the language's own form") and a behaviour line.
- `ui-date-picker`, mode date only, under `dates: "locale"`: the text is the language's form. Order, separators and whether the day and month are padded come from `Intl.DateTimeFormat(lang, {year, month, day: "numeric", calendar: "gregory", numberingSystem: "latn", timeZone: "UTC"}).formatToParts` (padding read off 8 January), bidi marks removed from the literals; the year is four digits. All three engines gave the same parts for every proof language (probed): en-US "12/8/2026", en-GB "08/12/2026", de "8.12.2026", ko "2026. 12. 8.", hu "2026. 12. 08.", fa "2026/12/8", th "8/12/2026", ar with U+200F in its separators.
- Reading (`valueFor`): ISO always (bidi marks removed); else the form with one or two digits for the day and month, a four-digit year, white space around a separator optional, the leading and trailing literal optional (ko's final period); a text that is no real date (31.02.2026), or not in the form, is returned as it is, so it is badInput and kept after focusout.
- Value stays ISO: property, form value, beforechange detail, input and change, the calendar (attributes) and the agent. Choosing a day writes ISO; the `input` event's `data` is the text shown.
- A write is canonical only (D130): `changed()` and `setValue()` read locale text in mode time only (`#timeFor`); locale date text written is kept and invalid, also at connect (the `value` attribute).
- Messages: `formDay` "dd", `formMonth` "mm", `formYear` "yyyy" phrases (class and manifest); the bad-date message reads "Please enter a date as dd.mm.yyyy." under de, "mm/dd/yyyy" under en-US, "yyyy. mm. dd." under ko; the limits in the range messages are in the language's form.
- Live change of `dates`: the picker's effect (beside L-258's clock effect) re-reads the value through the seam when `dates` changed and the value is still the text the person typed (`#typed`, set by input events on the part, never by a script); the text is shown again at once unless the part has focus (the base's focusout rewrite then). Nothing fires. It does not depend on which element came first: a picker typed in with no provider and moved under the opt-in reads it when it arrives.
- No opt-in, datetime and time: unchanged (mode gate; test types a language's form into a datetime picker).
- `kit/test/preupgrade/locale.js` (new): the new example's hug box is narrower once the script has run (the text changes from ISO to the form), listed as a move with its reason.

Tests: `kit/test/locale.test.js`, eight (three engines, WebKit run: the screen was unlocked), and three rows in `kit/test/beforechange/date-picker.js`.
- No opt-in (no provider, bare, unknown, inherit, iso, iso inside locale): ISO, a language's form is badInput; en-US as it says.
- Forms: 13 languages against the three hardcoded strings, hu, and Intl's own `format()` for the rest; no bidi mark; ko starts with the year and ends with a period; fa and th Gregorian; value, form value, calendar ISO; year 0999; datetime and time unchanged and datetime not reading the form.
- Typing: "24.12.2026" gives "2026-12-24" with ISO in the last beforechange and input and one change; 16 forms (one digit, padded, ISO, white space, en-US, en-GB, ko with and without the trailing period, hu, ar with marks, he with marks, fa, th), each shown in the form after focusout.
- Bad input: "31.02.2026" and nine more are badInput, kept after blur, with the message "dd.mm.yyyy" (and the language's order elsewhere); the words are phrases; limits in the form.
- Choosing a day: ISO value, locale text, the input event's data, datetime keeps the time.
- Writes: property, attribute and `setValue` of locale text kept and invalid through focus, blur and a live change away and back; ISO written shows in the form; an agent's ISO write fires ISO.
- Live change: both directions, nothing fired; while focused the text waits then is rewritten at focusout; typed text read again on a change to locale (valid, shown, nothing fired), a written value not; while typing the value is read at once; a picker moved under the opt-in reads typed text and keeps written text; each element takes its nearest lang.
- rtl (he) and `ui-input` and `ui-textarea` untouched.
- beforechange rows: Enter on a day under the opt-in (ISO detail, the text in the event), an agent's ISO setValue, an agent's setValue of the language's text (bad input, kept).

Red under mutation (each alone, `--only locale`, sources restored byte for byte, checked with cmp; the FAIL list printed by the gate is capped at 12 lines):
- opt-in gate off (always the form): the no-opt-in and live tests, three engines; and, under `--only beforechange`, three existing rows (Enter, Space, click) and not only the new ones;
- `calendar: "gregory"` dropped: the forms test, three engines;
- bidi strip off: the forms and typing tests, three engines;
- writes read as locale text (`changed`, `setValue` through `valueFor`): the writes and live tests, three engines;
- typed-only check off: the writes and live tests, three engines;
- `dates` change not re-read: the live test, three engines;
- 31.02 read as a date: the bad-input test, three engines;
- trailing separator mandatory: the typing test, three engines;
- padding ignored: six tests, Chromium and Firefox in the printed lines (WebKit's lines cut by the 12-line cap);
- the input event's data ISO: the choosing test, three engines, and the new beforechange row, three engines;
- the message's form ISO: the bad-input test, three engines;
- the text not shown after the re-read: the live test, three engines;
- `dates` not provided by `<ui-locale>`: eight tests and the pre-upgrade example line, Chromium and Firefox in the printed lines (cap);
- limits in ISO: the bad-input test, three engines;
- date gate off (datetime reads the form): the forms test, three engines (it was green until the datetime typing assertion was added).

Checks run: `node scripts/stack.mjs test L-238 --only date-picker,calendar,locale,locale-core,validation-messages,text-field`: 1,005 passes, green, three engines; `--only beforechange`: 2,577 passes; `--static`: 518 passes, 0 FAIL, 0 skip.

Picks, not confirmed:
- `dates` is the prop's name (D130's) and sits last of the four formats in the class.
- The form is read from Intl at 8 January 2026, and a language whose parts lack a day, month or year once each (none seen) shows ISO.
- A separator is the language's literal with optional white space around it; no other separator is read (24/12/2026 under de is badInput); a trailing separator is optional only where the language has one (ko, hu, bg's " г."); de takes no trailing period.
- Bidi marks are removed from the text shown as well as read.
- The year is exactly four digits when typed.
- Only text the person typed (an input event) is read again on a change of `dates`, never a script's, an attribute's or an agent's: a value written is kept at connect and across live changes (the plan's "re-read of a typed value" and D130's "canonical only" both hold); `#typed` is private to the picker and a script writing the very same text as typed is read.
- The text is shown again at once by a write in the picker's effect (the base's `#sync` skips a text that already reads as the value, and the effect runs after the base's own); focused, the base's focusout does it.
- Range messages (`min`, `max`) are shown in the language's form.
- The `input` event's `data` for a chosen day is the text shown.
- The `aria-valuetext` of P11 has no counterpart: a date's value is not announced differently (the plan lists none for P12).
- The pre-upgrade move is listed rather than the example given a set width.

Left, found:
- `ko` in Node's ICU (26.13) gives "2026/12/8" with no period, where all three browsers give "2026. 12. 8.": the plan's "ko with its trailing period" is held with Intl's own text in the engines; Node-side tooling that formats a date will differ.
- A script's write that happens to equal the last typed text is read again on a change of `dates`.
- `datetime` stays ISO text (P13).
- Not driven: IME in the date box under the locale form, a real Safari, a screen reader on the shown text.
- WebKit ran in all of the above (unlocked); the batch gate has still not seen it.
