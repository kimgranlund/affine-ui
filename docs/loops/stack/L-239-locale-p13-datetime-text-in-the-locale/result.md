# L-239 result: Locale P13, datetime text in the locale

Status: record.

Built (D87, D130; plan step P13):
- `ui-date-picker` in mode datetime under `dates: "locale"`: the text is the date's form (L-238's), Intl's own joining text, then the time in the clock in force (the provider's hour-cycle, else the language's own). en "12/8/2026, 9:30 PM", en-GB "08/12/2026, 21:30", de "8.12.2026, 21:30", en with h23 "12/8/2026, 21:30". The value stays ISO `yyyy-mm-ddThh:mm` (property, form value, beforechange, input, change, calendar, agent).
- The joining text is read from `Intl.DateTimeFormat(lang, numeric date + hour + minute).formatToParts`: the literals between the last date field and the first time field, bidi marks removed, less the date form's own trailing literal (ko "2026. 12. 8." plus " "). A language that puts the time first gets a space (not seen in a proof language).
- Reading: ISO `yyyy-mm-ddThh:mm` directly; else every place the date could end is tried: left of it a date in the form or ISO, right of it (after white space, a comma, the joining text or a "T") a time in the clock's form or ISO hh:mm. So "T" or a space is read, a 12-hour time under h23 and a date alone are badInput.
- Choosing a day keeps the typed time (unchanged code; the text shown is the new form). A write stays canonical only (`#timeFor` reads time mode only), so locale text written is kept and invalid.
- The typed-text re-read (L-238's effect) now also runs in datetime on a change of `hourCycle`; typed text only, nothing fired.
- Messages: `dateTimeBad` names the whole form ("dd.mm.yyyy, hh:mm", "mm/dd/yyyy, h:mm AM or PM"); a limit in datetime shows its date in the form. With no opt-in nothing changes.
- Manifest: the behaviour sentence "Not in this version: a 12-hour clock in datetime" lost that clause; a new behaviour line for datetime; the value and the date-form lines amended. Header comment amended.

Tests (`kit/test/date-picker.test.js`, eight, three engines): en round trip and forms read (T, space, no comma, "9:30pm"); de, en-GB, en h23, de h12; nine languages equal Intl's own text and read back (ar with its marks); rtl choose a day; a day chosen keeps the time; live change of dates and hour-cycle, typed re-read with nothing fired, a script's write kept; messages; no opt-in (five tables).
Red under mutation (Chromium and Firefox; WebKit was run for form-off, cycle and joiner, red as well; the screen was locked for the rest of that sweep, so WebKit's red is not shown for the others): datetime form off (6 FAIL), "T" read removed (1), hour-cycle re-read removed (1 per engine), joining text a plain space (6), keep-the-time removed (3), `setValue` reading locale text (1), bidi marks not removed (1), the clock not used for the time (5), the typed-text guard removed (1). The rtl test and the no-opt-in test have no mutation of their own.

Changed outside the scope, necessary: `kit/test/locale.test.js` held three assertions of the old datetime behaviour under `dates="locale"` (ISO text, "datetime does not read the form"); they now expect "8.12.2026, 09:30" and "9.12.2026, 09:30". The stack's copy carries only the layer's declared paths, so the orchestrator must add `kit/test/locale.test.js` to this layer's files; I ran the whole list with `node scripts/check.mjs --only ... --webkit-owed` in the tree (green, 848 passes an engine), and `stack.mjs test L-239 --static` is green (518).

Picks, not confirmed:
- The joining text is Intl's, so de is "8.12.2026, 21:30" (comma), not a space.
- Reading tries every split of the text; a language with the time before the date is not read (shown date first with a space).
- Limits in a datetime message show the date part in the language's form (min and max stay dates).
- A change of `hourCycle` re-reads typed text in datetime only (date mode has no clock).
- `findLastIndex` is used in the joiner (Chrome 97, Firefox 104, Safari 15.4, inside the floor).
Left: `fa` (Persian Intl format is not compared, as L-238); IME and a real picker not tried.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-239 and L-247 (at green-110)** passed L-239 and failed L-247 on one plan defect: two static lines read only `jig.js` for the tags the jig writes, so eight tags written by `jig.view.js` alone (`ui-switch` among them) can leave `uses` and the define file with the static check green; the full check's built-jig line still catches it. Holds: the jig page and Tune equal green-108 over 70 steps in three engines; the view line bites on seven mutations; date and time modes equal green-108 in 1,449 cells an engine; 16 of 17 of L-239's mutations red in three engines. Notes: with no `view` named, an `innerHTML` back in the class passes, and "an example per region" is held by nothing; the canvas has no example (its nested field has help and no label, which the validator refuses: the user's call); the jig never rebuilds its option lists; L-239's sentences say German joins with a space (a comma) and keep "Not in this version"; `locale.manifest.ts` says datetime is unchanged; a chosen day drops a typed time whose date does not read; Intl's own "9:07" under a 24-hour clock is not read; `noBidi` unheld; reading a long paste is quadratic (70 to 85 ms at 8,000 characters). Fixes: L-264 (the written-tags lines read the view too, red on `ui-switch` removed; no block's class writes `innerHTML`, view or not; "an example per region" not built, since no manifest field names the regions, though L-264's commit title says it holds one) and L-265 (a chosen day keeps the time of text whose date does not read; a 24-hour clock reads a one-digit hour and Finnish "21.30"; `noBidi` held by a patched `formatToParts`; datetime reading capped at 64 characters; the sentences; picks, not confirmed: the cap, a one-digit hour in time mode in every language). Not reviewed. The canvas has an example since L-266 (the user's "Add hidden label"): its nested field takes `label="Website" layout="hidden"`, and the view line builds and validates the whole canvas (red with the label removed). Not reviewed.
