# L-082: result

Status: record.

`ui-combobox` takes `multiple`: A2UI's ChoicePicker with `variant: "multipleSelection"` and `filterable: true` (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/, read on 2026-11-28: "Binds to an array of strings ... Toggle selections ... If filterable is true, render a text input ... filter the visible options using a case-insensitive substring match").

## Built

- `kit/components/combobox/combobox.js`: the `multiple` prop (attribute); `values` (a frozen array, a property only); `formValue()` one FormData entry per value; `problem()` required means none chosen; `restore()` and a form reset; toggling by a click or Enter keeps the list open; the created `chips` part before the text (after a leading icon and the list), one chip per value; a press on a chip removes it; Backspace on empty text removes the last, its repeats do not; `aria-multiselectable="true"` on the list. The chips part's own mutations are left out of the observer that bumps the options, so the chips' writes do not loop.
- `kit/components/combobox/combobox.css`: the multiple box grows by lines (`flex-wrap`, `min-height` H, padding the inset), chips one nested height (S) with the track ground and ink, hover the press step under `@media (hover: hover)`, a chosen option's track ground in the list (the active one keeps the tint). Thirteen new public properties, each in the manifest.
- `kit/components/combobox/combobox.manifest.ts`: the prop, the chips part, the events' new key, a seventh `keys` line with two keymap rows (Enter toggles in, Enter toggles out); Backspace is in `behaviour`, since the rows run again on a disabled box, where focus is on the page and a Backspace in WebKit went back a page (the first run's WebKit conformance line timed out on it), an example, a behaviour paragraph; the "Not in this version" sentence no longer names a multi-select combobox.
- `kit/components/option/option.manifest.ts`: the `selected` state names the combobox, single and multiple.
- `kit/test/combobox.test.js`: six tests: "multiple, geometry at 10, 14 and 22px" (none chosen H, one chip H with the chip S, M in, the text 2M after it; wrapped lines H + k(S + M)), a click's toggle and the form, the chip press (and readonly, disabled), Enter held and Backspace held, required and the filter and a refusal, the DOM order and the single mode untouched.

Geometry (S = 2F − 8, H = 4F − 26, M = (H − S) / 2): at 10, 14 and 22px a chip is 12, 20, 36 tall; the box with one line 14, 30, 62; each more line adds S + M (the row gap is the gutter, M at the default factor): 13, 25, 49. Every figure whole.

## Picks, not confirmed (with the A2UI property each answers)

| Pick | A2UI |
|---|---|
| `multiple` on `ui-combobox`, a boolean attribute | `variant: "multipleSelection"` (with `filterable: true`; a non-filterable multiple choice stays `ui-listbox multiple`) |
| `values`, a frozen array in the order chosen (not option order, as `ui-listbox` has) | `value`, a DynamicStringList |
| A toggle that went through empties the text by a property write (no event); the toggled option becomes the active one (a click makes it so, as in `ui-listbox`) | the filter input |
| Change reasons: `item-press` for a toggle, `press` for a chip, `input-change` for Backspace | two-way binding of `value` |
| Chip lengths: S tall (`--nested-height`), padding M, a gutter after each, the X `--icon-sm` an inset after the label, the nested radius; line gap the gutter; text least width 2H | none (A2UI leaves geometry to the renderer) |
| Chip ground the track (neutral 4), hover the press step (neutral 5) under `@media (hover: hover)` | "distinct background" |
| The text's own `input` and `change` still fire for typing in the filter (key `value`); the choice's key is `values` | two-way binding of `value` |
| `minlength` and `maxlength` do not make a multiple box invalid; `maxlength` still stops typing | none |
| Required is none chosen | `checks` with `required` |
| The placeholder shows beside chips while the text is empty | `label` |
| A chip's name is "Remove <label>" (English), its text the label, with an X | "Selected chips should have a distinct background" (displayStyle chips) |
| A held Backspace that empties the text removes no chip; only a fresh press does | none |
| A chip press opens nothing | none |
| The `value` attribute is still the text's default; no attribute sets the values | none |
| A chosen option's ground in the list is the track (neutral 4) | "distinct background" |

## Breaking changes

None. Single mode writes nothing new: no chips part, no `aria-multiselectable`; its tests stay as they were. For the news: `ui-combobox` gains `multiple` and `values` (additive).

## Check

The scope was widened by the orchestrator after the first report (`kit/test/cases.js`, `kit/test/beforechange/combobox.js`, `demo/index.html`, `kit/choices.ts`, `kit/components/icon/marks.js`), and the layer was finished in it:

- Reach: `ui-combobox` gains `:state(chosen)` (a value is chosen, with multiple). `cases.js` gains two EXTRA cases, a multiple box driven to chosen (Tab, Down, Enter, Down: a chip drawn, the chosen row on its own ground, not the active one) and a chip under the pointer; `apply()` takes a case's own `prepare` keys (as a State.drive) before its state's driver, for the second. Both property reach lines pass in three engines.
- The agent: `static agent` lists `values` and `multiple` under state and `setValues` under actions (value first, then label ignoring case; disabled and unknown left out; reason `imperative`; false without multiple). `kit/test/beforechange/combobox.js` matches it and gains six rows: a click and Enter toggling in, a chip press, Backspace, setValues, and setValues in single mode.
- The X glyph is `X` in `kit/components/icon/marks.js`, imported.
- The demo: a "Labels" field with a multiple combobox in the pickers section's "Find issues" form, whose form data shows the values as an array. `kit/choices.ts`: the choice `several-of` (`ui-listbox multiple` for a short list, `ui-combobox multiple` for a long one typed to filter), named by a new `avoid` on the combobox manifest.
- Red first: with HEAD's `combobox.js` put back (mine kept aside and restored, `cmp` equal), `--only combobox` failed all seven new tests in all three engines (the six of the first report and the restore and embedded test); every other combobox test passed.
- A new test covers restore() (FormData and null), :state(chosen), and embedded with multiple.

Runs on the final tree: `npm run build`; `npm run check:static` exit 0, 432 passes, no FAIL or skip, four stale lines (the site, the demo, the jig and the Runs board; republishing is the orchestrator's). `node scripts/check.mjs --only combobox,option,beforechange,pages,site`: 2,814 passes, 793 in each engine; its only FAIL lines were two beforechange refused rows in each engine, whose `state` read `open`, which the gesture's own ArrowDown changed before the refused toggle. The rows now read the values and the text; rerun alone, `node scripts/check.mjs --only beforechange` exits 0: 2,421 passes, 662 in each engine (30 of them ui-combobox's), no FAIL or skip.

## Screenshots

`docs/loops/stack/L-082-…/shots/`: the site's combobox sheet with the multiple example, two chips chosen and the list open, at 14 and 22px text, light and dark, in Chromium, and at 14px light in Firefox and WebKit. I read six of the eight sheet shots (Chromium 14px light and dark, 22px dark, Firefox, WebKit) and both wrapped shots. Seen: the chips sit M in, before "Add a city", with the X; the box one control tall; Amsterdam (chosen) on the track ground, Bern (chosen and active) tinted; the three engines alike. The specimens are pinned at 14px, so the 22px sheet shots show the same box in a wider single column; two more shots (`combobox-multiple-wrapped-22px-{light,dark}-chromium.png`) force the specimen's scope to 22px and the box to 15em with four chosen: four lines, the box 209px tall, which is H + 3(S + M) = 62 + 3 × 49, the chips wrapping and the text with the chevron on the last line. The sheet shots were taken before the last manifest wording edits (the Settings notes for `name` and `required`). The demo (`demo-pickers-1280-{light,dark}-chromium.png`, `-light-firefox`, `-light-webkit`, all four read): three labels chosen in the Labels field at 1280px, the box two lines, 55px tall (H + S + M = 30 + 25 at 14px), the form data printing the three values as an array, the three engines alike.

## Found

- Two chosen rows next to each other in the list read as one block of the track ground (no gap between rows), as the listbox's selected rows do.
- The placeholder shows after the chips while the text is empty (a pick).
- Chips are out of the tab order (APG has no multi-select combobox pattern; the chevron's precedent), so a keyboard user removes a chip only by Backspace from the end.
- The jig's built page went stale too: it bundles `icon/marks.js`.
