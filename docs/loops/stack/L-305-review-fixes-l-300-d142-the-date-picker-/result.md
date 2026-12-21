# L-305: the review of L-300's fixes (D142), result

## Changed
- `kit/components/date-picker/date-picker.js`
  - `Clock` gains `alt`: for a 24-hour clock (h23 or a 24-hour language), the language's own 12-hour clock (null where it has none). `readTime` reads a time with a day period under a 24-hour clock through `alt` (its words, am, pm, a, p; ko "오후 9:30"). So under h23 "12/8/2026, 9:35 PM" reads as 2026-12-08T21:35, valid, in datetime, and "9:35 PM" in time mode.
  - A change of `hour-cycle` leaves the picker's own text as it already did (D140); with the reader above, an edit of it, focused or not, reads and fires one `change` (at the blur, as any edit).
  - A 24-hour time under a 12-hour clock: read as it is today, so `21:35`, `13:05` (ISO `hh:mm`, two digits) read; `9:35` with no period is bad input. State, not a guess (D142 "where it is unambiguous").
  - ISO-form languages (sv, fr-CA, lt, en-CA): chose keeping. `textFor` now remembers a text equal to its value too when `dates` is `locale` and the value is a real date (a text that is no date is not remembered, or turning dates on would never read it). After a language change sv's "2026-12-08" is no longer rewritten at focusout. No manifest exception needed.
  - Deleted the dead clause `own.text !== ''` in `textFor` (a `NO_PAIR` has value '' and writes '' either way). `own.value === value` kept and now held.
  - Sentences: the header (time, datetime), `connected()`'s clock comment (~693), `#wrote`'s unchanged.
- `kit/components/date-picker/date-picker.manifest.ts`: the clock paragraph (reads either clock, `9:30` alone is badInput, what stays in datetime), the date's form paragraph (ISO-form languages too), the datetime paragraph (a time with a day period reads under h23; the own text stays on a clock change).
- `kit/components/locale/locale.manifest.ts`: `hourCycle` note, and the hour-cycle bullet (a datetime picker's text stays; a time picker shows in the new clock at once).
- `kit/test/date-picker.test.js`: new tests (below); the en-GB test now ends on assertions; five older expectations that encoded "a 12-hour time under a 24-hour clock is bad input" now say it is read (D142).
- `kit/test/locale.test.js`: five expectations of the same old rule updated.

## Tests, red on the old source (HEAD's `date-picker.js`, the new tests over it)
In Chromium, Firefox and WebKit (Firefox and WebKit counted from the FAIL lines of the same run):
- "after hour-cycle h12 to h23 the 12-hour text stays and a one-digit edit reads" (en, unfocused and focused): red.
- "the same in ko" (marker 오후, edit of the minute): red.
- "time: a 12-hour time with its period typed under h23 reads, en and ko, and a 24-hour time under h12": red (the en h23 rows).
- "an ISO-form language's own text stays (sv then en-US)": red.
- Green on the old source, by design: the 24-hour-time-under-h12 test (de), the en-GB routes `over` and `erased` (they hold behaviour D132 to D134 already give).
- The older updated expectations are red on the old source as well.

## The en-GB test (finding 4)
Three routes after 0, 1 and 2 touches, each on a fresh mount: `new` (typed "13/8/2026": reads in en-GB, 2026-08-13, with a change), `over` (select all and type the text on screen "12/8/2026": reads as its own, 2026-12-08, no change fired), `erased` (select all, Backspace, then type "12/8/2026": the erase took the memory, so en-GB reads it, 2026-08-12). Why they differ: D134 ties the memory to the text while it shows; D132/D133 empty it with the value.

## Mutations (snapshot copy, `check.mjs --only date-picker,locale`, three engines run; red lines by name)
- `alt` read removed (`readTime` returns null): chromium red on "mode time follows the nearest lang", "datetime under the locale dates: de, en-GB and en…", "a change of dates or of hour-cycle…", "after hour-cycle h12 to h23…", "the same in ko", "time: a 12-hour time…", "ui-locale clock: hour-cycle h23…"; webkit 9 FAIL lines (Firefox too).
- ISO pair removed (`dates === 'locale' && split(...).ok` to false): red on "an ISO-form language's own text stays (sv then en-US)".
- `own.value === value` removed: red on "choosing a day keeps the typed time…", "a change of dates or of hour-cycle… ISO written shows in the form", "a write whose text is its value forgets the earlier pair (L-274 c)", the new "a script's other value replaces the text on screen", "a form reset that rewrites the part records the new text", "ui-locale dates: choosing a day…".
- `own.text !== ''` was not mutated: deleted as dead (equivalent by reading; the full test file stays green without it).

## Picks, not confirmed
- "9:35" with no AM or PM under h12 stays bad input (a 24-hour time is read there as ISO `hh:mm` only; D142's "where it is unambiguous").
- The ISO-pair condition (`dates === 'locale'` and the value a real date) so no-opt-in pickers keep no memory.
- After an edit that reads, the base shows the clock in force at the blur (datetime "12/8/2026, 21:35"): the base's standing rule for text read in another form, not changed here. Only the text left alone stays.
- A 12-hour `alt` only where the language has dayPeriod forms; `ar` was not tested separately (ko covers a non-AM/PM marker).

## Did not run
- The full `npm run check` and `npm run build` (batch's). Static check ran via `stack.mjs test L-305 --static` (see the report). Real Safari not run.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-305 (2026-12-10, at 7c5d050a's files over 8cd4fcb9)** failed it on one finding; L-305 is in 0.40.2, published. Blocking, D142 unmet in four languages: where a language's 12-hour time separator is neither ":" nor its 24-hour one (as ".", dz, nds ".", oc "h"), `readTime`'s first pattern is built from the clock's own separator, so the text never reaches the other clock's reader: after a clock change "অপৰাহ্ন 9.30" edited to 9.35 is bad input, its raw text submitted and `change` fired (Firefox, WebKit; the same at 0.40.1; Playwright's Chromium has no data for these languages). The new latitude holds: 26.4 M time and 4.5 M datetime texts over 175 languages and three clocks read nothing new but a time with exactly one day-period word, equal to its reading under that language's h12; 400,000 rows an engine through `valueFor` the same; writes and attributes as typed text; D142's route in 21 languages both ways; the ISO-form languages' only change is the text staying. Picks held: "9:35" alone under h12 stays bad input; text shown in the clock in force at blur; the ISO pair. Notes: a rewritten test lost its hold ("a change of dates or of hour-cycle reads typed text again": its datetime clause replaced by `true` stays green; the missing row is en, h12, "12/8/2026, 9:35" becoming valid at h23); after a language change a one-digit edit moves the date (kept, D143); old: an h11 hour 0 is bad input after a clock change; unheld: the ISO pair's `dates === 'locale'`, two redundant clauses, the en-GB `erased` assertion in Firefox; sentences in `locale.manifest.ts` (16, 72), `date-picker.js`'s header, `date-picker.manifest.ts` (157, 159), `result.md` (five expectations in `locale.test.js`, not four; a pick left out). Its learning, for `.claude/rules/typed-text-readers.md`: when a reader hands text to a second format's reader, also hand it text the first pattern does not match, and sweep languages whose two formats differ in separator in Firefox and WebKit. The fix is L-309.
