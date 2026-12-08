# L-229 result: Locale P3, the calendar's and date picker's names as phrases

Status: record.

Built (`docs/loops/locale/plan.md` P3; D127, D130):
- Calendar: `static phrases` `previousMonth` "Previous month", `nextMonth` "Next month"; `consumes: ["LocaleContext"]` and `phrases` in the manifest. The two `aria-label` attributes left `static parts`; one effect per control writes `this.phrase(key)` only while the attribute is absent or still the kit's own last write (`#named`), so an author's name, on the part or set later, is kept and a table change renames live. Intl's language is `langOf(this)`. The behaviour sentence and the `prev`/`next` part sentences no longer say "English".
- Date picker: phrase `chooseDate` "Choose date", `consumes`, and the popup's `aria-label` written the same way (an author's `aria-label` or `aria-labelledby` on the calendar is kept).
- Tests: `kit/test/calendar.test.js` and `kit/test/date-picker.test.js` each add a provider element and one test: no provider (today's names under `lang="fr"`), a provider with no table, a `fr` table (only the fr instance), a live table change, an author's name kept (on a part, and one set later).

Proof: `--only calendar,date-picker` green (738 passes); `--static` green (510). Red before: with the write guard replaced by `false` (the names never written), both new tests fail in Chromium and Firefox, and the two "roles are named and owned" conformance lines too (WebKit not read from the log excerpt).

Picks, not confirmed: the phrases carry no `note` (the catalog refuses a phrase note); the author check is "attribute present and not the kit's last write"; `lang=""` now reads the browser's language via `langOf` (the plan's one breaking case) where it read the document's before.

Left: a `lang` change after connect is not followed (D130); the title and weekday names are still drawn once per paint from Intl.
