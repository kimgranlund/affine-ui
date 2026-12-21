# L-229 result: Locale P3, the calendar's and date picker's names as phrases

Status: record.

Built (`docs/loops/locale/plan.md` P3; D127, D130):
- Calendar: `static phrases` `previousMonth` "Previous month", `nextMonth` "Next month"; `consumes: ["LocaleContext"]` and `phrases` in the manifest. The two `aria-label` attributes left `static parts`; one effect per control writes `this.phrase(key)` only while the attribute is absent or still the kit's own last write (`#named`), so an author's name, on the part or set later, is kept and a table change renames live. Intl's language is `langOf(this)`. The behaviour sentence and the `prev`/`next` part sentences no longer say "English".
- Date picker: phrase `chooseDate` "Choose date", `consumes`, and the popup's `aria-label` written the same way (an author's `aria-label` or `aria-labelledby` on the calendar is kept).
- Tests: `kit/test/calendar.test.js` and `kit/test/date-picker.test.js` each add a provider element and one test: no provider (today's names under `lang="fr"`), a provider with no table, a `fr` table (only the fr instance), a live table change, an author's name kept (on a part, and one set later).

Proof: `--only calendar,date-picker` green (738 passes); `--static` green (510). Red before: with the write guard replaced by `false` (the names never written), both new tests fail in Chromium and Firefox, and the two "roles are named and owned" conformance lines too (WebKit not read from the log excerpt).

Picks, not confirmed: the phrases carry no `note` (the catalog refuses a phrase note); the author check is "attribute present and not the kit's last write"; `lang=""` now reads the browser's language via `langOf` (the plan's one breaking case) where it read the document's before.

Left: a `lang` change after connect is not followed (D130); the title and weekday names are still drawn once per paint from Intl.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-229 to L-257 (at green-104)** passed sixteen layers and failed L-229, L-231 and L-232 on one fault: the date picker, the carousel and upload keep the memory of their own last write in `connected()`'s closure, so after a disconnect and reconnect they take their own earlier text for the author's and stop following the locale (three engines; the calendar and the command palette keep it in a class field and follow). Notes: L-257's read-back is blind inside an iframe, so a clean run records 12 steps "never landed" (block-trigger's framed drags among them), and a WebKit kit fault would read as the environment's; the re-send moves only, never presses (0 in 1,834 steps), and the 1 s wait covers only the browser's own `:hover` and `:active`; the calendar now names an author's own `prev` and `next`; two stray `-E` manifest copies are committed; `pageScriptProblem` passes three decoys and refuses `application/json; charset=utf-8`; `toMarkup` escapes a script's text; five lines a mutation left green. Old, made visible by the locale: a same-task move across a `<ui-locale>` keeps the old words (context is bound at connect). Fixes: L-259 (the components: each memory a class field, the calendar names only its own parts, `<ui-locale>` follows a child script's `data-part`, the `-E` files gone) and L-260 (framed pointer steps counted apart, `pageScriptProblem` parses the type, `toMarkup` writes script text raw, four unheld lines held); L-261 holds the validator's `locale-not-between` clause against the built catalog. Not reviewed.
