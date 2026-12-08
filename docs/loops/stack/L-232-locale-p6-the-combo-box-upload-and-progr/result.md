# L-232 result: Locale P6, the combo box, upload and progress words

Status: record.

Built (`docs/loops/locale/plan.md`, P6; D127, D130):
- `ui-combobox`: phrase `removeChip` "Remove {label}"; the chips effect reads it tracked, so a chip is rewritten when the name differs, not only the text.
- `ui-upload`: phrases `chooseFile`, `chooseFiles`, `clearFiles`. The created button's words follow `multiple` and the table; the created clear part is rewritten only while it still holds the kit's last write (an author's part and a page's own text stay). A behaviour sentence says the CSS stand-in still reads "Choose file(s)" before the script, so a translated label changes the button's width at define.
- `ui-progress`: phrase `percent` "{percent}%" for `aria-valuetext`.
- Each manifest gains `consumes: ["LocaleContext"]` and `phrases`. Three tests, one per file, with no provider (today's text) and under a `fr` table, live, and another language's table.

Proof: `node scripts/stack.mjs test L-232 --only combobox,upload,progress` green, 789 passes; `--static` green, 510 passes. Red before: see "Red, measured" below.

Picks, not confirmed:
- No `note` on a phrase: the catalog refuses one (P2's allow-list), so the sentences live in the manifest's behaviour and part text.
- The clear part's rewrite compares with the kit's last write; an empty part is also the kit's.
- Percent is the rounded whole number, as before; the table decides the sign and spacing.

Left: engines were read from the stack's summary only; the three tests run in the three engines through the check. The upload's pre-script stand-in is still English CSS.

## Red, measured

A snapshot of HEAD with the layer's paths laid over (`stack.mjs snapshot L-232`), the six component files (`combobox`, `upload`, `progress` `.js` and `.manifest.ts`) restored to HEAD there, the three new tests kept; `node scripts/check.mjs --only combobox,upload,progress` printed nine FAIL lines, one per test per engine:
- `FAIL  chromium|firefox|webkit: ui-combobox: locale, a chip is named "Remove <label>" with no provider; under a fr table "Retirer <label>", live; ...`
- `FAIL  chromium|firefox|webkit: ui-progress: locale, the value text is "40%" with no provider; a table can say it another way, live, ...`
- `FAIL  chromium|firefox|webkit: ui-upload: locale, the words are Choose file(s) and Clear with no provider; under a fr table translated, live, ...`

With the layer's own sources: `789 passes, --only combobox,upload,progress`, "L-232 alone is green". The snapshot was removed. The red is read from the test names; the assertion messages were not quoted, so which assertion first failed is not known (the fr-table ones are the expected cause).
