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
| The X glyph is a local constant in `combobox.js` (Phosphor X bold), as calendar and disclosure keep theirs; `icon/marks.js` is outside the scope | none |

## Breaking changes

None. Single mode writes nothing new: no chips part, no `aria-multiselectable`; its tests stay as they were. For the news: `ui-combobox` gains `multiple` and `values` (additive).

## Check

`node scripts/check.mjs --only combobox,option,beforechange,pages,site` after the last edit (the static sections included; `npm run check:static` itself was not run apart): exit 1, 2,778 passes (781 in each engine), three `stale` lines (the site, the demo, the Runs board: republishing is the orchestrator's) and six FAIL lines, all one cause: "every listed property restyles its component … set on the element" and "… set on an ancestor reaches …", in each engine, for the nine chip and multiple-list properties (`--combobox-multiple-selected-bg`, `--combobox-chip-gap`, `-padding-inline`, `-glyph-gap`, `-glyph-size`, `-radius`, `-bg`, `-fg`, `-hover-bg`). No reach case draws a chip: `kit/test/cases.js` (outside the scope, L-078 is editing it) has a STATES entry for the combobox, so a manifest `drive` is ignored, and nothing in markup chooses a value. Plan defect: `cases.js` drives `ui-combobox` only into open, user-invalid, focus-visible and hover, and each claim is a state on the root; an extra case there is still driven by `open` (Tab, ArrowDown), which chooses nothing. A fix needs a root state that a value is chosen (say `:state(chosen)`, not built here) with a driver (Tab, ArrowDown, Enter) and its claim in `cases.js`, or a markup way to start with values, which the brief did not ask for. Every combobox test passed in three engines, the six new ones among them; the conformance rows passed in WebKit after the Backspace row was taken out. An earlier run with `option,listbox,select,block-command,site` passed those suites; its other FAIL lines were L-078's `ui-list` (catalog, specimen width, site table).

The new tests were not run red first against a build without the feature; each asserts what single mode lacks (values, chips, a list left open), so each should fail on the base; that was not run.

## Screenshots

`docs/loops/stack/L-082-…/shots/`: the site's combobox sheet with the multiple example, two chips chosen and the list open, at 14 and 22px text, light and dark, in Chromium, and at 14px light in Firefox and WebKit. I read six of the eight sheet shots (Chromium 14px light and dark, 22px dark, Firefox, WebKit) and both wrapped shots. Seen: the chips sit M in, before "Add a city", with the X; the box one control tall; Amsterdam (chosen) on the track ground, Bern (chosen and active) tinted; the three engines alike. The specimens are pinned at 14px, so the 22px sheet shots show the same box in a wider single column; two more shots (`combobox-multiple-wrapped-22px-{light,dark}-chromium.png`) force the specimen's scope to 22px and the box to 15em with four chosen: four lines, the box 209px tall, which is H + 3(S + M) = 62 + 3 × 49, the chips wrapping and the text with the chevron on the last line. The sheet shots were taken before the last manifest wording edits (the Settings notes for `name` and `required`). The demo has no multiple element (outside the scope), so no demo shot.

## Found

- The agent descriptor is pinned by `kit/test/beforechange/combobox.js` (outside the scope), so an agent sees only the text: no `values` in its state and no `setValues`. A follow-up layer should add both there and in `static agent` together.
- No demo element and no `kit/choices.ts` option for the multiple mode (outside the scope; the brief's "add it to the demo and choices" does not fit a mode of an existing component). Plan defect for a follow-up if wanted: a choices option "several choices from a long list" naming `ui-combobox[multiple]`.
- Chips are out of the tab order (APG has no multi-select combobox pattern; the chevron's precedent), so a keyboard user removes a chip only by Backspace from the end.
