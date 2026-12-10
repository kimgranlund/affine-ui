# L-309: the review of L-305's fixes (D142 in every language), result

## Changed
- `kit/components/date-picker/date-picker.js`: `readTime` hands a text its first pattern does not match (a 24-hour clock's pattern knows its own separator and ":") to the language's 12-hour reader (`clock.alt`), so a 12-hour time with its day period reads whatever its separator is (as ".", oc, nds, dz). The clause `before && after ||` is gone (the alt reader refuses a text with a word on both sides itself) and `value !== ''` in `textFor`'s pair (an empty value shows '' and reads as no date, so the pair was `NO_PAIR` either way). Header sentence corrected.
- `kit/components/date-picker/date-picker.manifest.ts` (157, 159) and `kit/components/locale/locale.manifest.ts` (16, 72): sentences say a 24-hour clock reads a 12-hour time with its period whatever its separator and a 12-hour clock reads a 24-hour time as ISO `hh:mm` only.
- `kit/test/date-picker.test.js`: three tests: time mode under h23 (as, oc, dz, nds; the text is the picker's own under h12), datetime h12 to h23 with a one-digit edit, and "a change of hour-cycle reads typed text again" (en, "12/8/2026, 9:35" bad input under h12, valid 2026-12-08T09:35 under h23).
- `.claude/rules/typed-text-readers.md`: the learning line. `docs/loops/stack/L-305-*/result.md`: five expectations in `locale.test.js`; the pick "9:35 with no AM/PM under h12 stays bad input".

## Which engines reach the language tests
Playwright's Chromium has no data for as, oc, dz and nds (`twelveHour()` returns null, the loop skips): it reaches none of the new language assertions. Found by making the test throw once while building: Firefox and WebKit reached `as` (the throw named it) and the full tests then ran green for as, oc, dz, nds where the engine had data.

## Mutations (snapshot copy, `check.mjs --only date-picker`)
- Old `readTime` (fallback removed, `before && after ||` back): red in Firefox and WebKit on both language tests; Chromium green (no data).
- Datetime clause of the reread effect replaced by `true`: red in Chromium, Firefox and WebKit on "a change of hour-cycle reads typed text again".
- ISO pair's `dates === 'locale'` replaced by true: GREEN in all three. It cannot be held: without the opt-in the part has no form, `valueFor` returns the text and the pair is replaced by the next `textFor` once `dates` turns on (its `dates` field differs), so no route reads it. Left in place as a statement of intent; the clause is not redundant in code but is unobservable.
- Erase no longer clears the pair (the en-GB `erased` route): red in Chromium and WebKit, green in Firefox. Cause: green in Firefox because its erase already replaces the pair: the base empties a part left holding a lone `<br>` through `textFor('')`; the assertion cannot go red there under this mutation.
- The two redundant clauses deleted; the suite stays green without them, and the review's nodesweep (175 languages, three clocks, 26.4 M time texts): 2,832 new reads under a 24-hour clock, each a time with one day-period word (am, pm, a, p, as and dz words), 0 differing from the same text under that language's h12; 0 differences under a 12-hour clock; the review's datetime sweep cannot reach the new path (it writes no time with the 12-hour separator); extended to do so, 4,784 new reads under a 24-hour clock, each a full date, a gap and a 12-hour time with one day-period word, 0 differing from h12.

## Did not run
Full `npm run check` and build (batch's); WebKit pointer owed none (session unlocked); real Safari. Q50 and Q44 behaviour untouched (D143).
