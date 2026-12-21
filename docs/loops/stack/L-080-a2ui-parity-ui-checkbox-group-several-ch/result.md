# L-080: result

Status: record.

`ui-checkbox-group`, A2UI's ChoicePicker with `multipleSelection` as check boxes: a group of `ui-checkbox` that holds one list of values. Built; `npm run build` exited 0. **By the user's word ("save all the testing until the end and do it as one batch") none of these was run: `npm run check:static`, `node scripts/check.mjs --only checkbox-group,pages,site`, the new tests (written, not run, no mutation), and the screenshots.** The tests have not been shown to fail first.

## Changed

- `kit/components/checkbox-group/`: `checkbox-group.js`, `.define.js`, `.css`, `.manifest.ts`, new.
- `kit/components/registry.ts` (section `a2ui`), `kit/choices.ts` (an option `ui-checkbox-group` on `several-of`), `kit/test/suite.js`, `kit/test/index.html`, `demo/index.html` (link, and a group in the invite form), `demo/demo.js` (define import).
- `kit/test/checkbox-group.test.js` (seven tests) and `kit/test/beforechange/checkbox-group.js` (nine rows; `beforechange.test.js` finds it from the registry, and it is outside the brief's scope list because the guide requires it for an agent key), new.
- `kit/test/cases.js`, `demo/icons.js` and `site/` unchanged.

## Picks, not confirmed, with the A2UI property each answers

| Pick | A2UI |
|---|---|
| Tag `ui-checkbox-group`, class `UICheckboxGroup`, base `UIFormElement`, role `group`, kinds `group` and `form-control`, status `experimental` | ChoicePicker, `multipleSelection`, `displayStyle: checkbox` |
| The boxes are the author's `ui-checkbox` elements (value, label), at any depth; the group writes each one's `checked` from its list, so a box's own `checked` attribute does not start it | `options` |
| `values`, a property-only array in box order, the change key; `value` property is the first or '' | `value` (array) |
| `value` attribute: the checked values as whitespace-separated words (a value with a space only by property); `defaultValue` is its property | `value` |
| A box's own change is taken over: its `beforechange` is cancelled and stopped at the group, the group proposes the list (reason `item-press`, or the box's own `imperative`), and input and change fire on the group only | not in A2UI |
| `name`: one form entry per checked value; nothing with no name or no value | the data path |
| `min`, `max` (numbers, 0 is none): `max` refuses a further check with no event; `min` makes the group invalid (rangeUnderflow) and does not refuse an uncheck; a list written above `max` is rangeOverflow | `minAllowedSelections`, `maxAllowedSelections` |
| `required`: at least one (valueMissing); with `min` the larger counts | not in A2UI |
| Actions `setValues(list)` (values or labels, drops disabled and unknown, cuts to `max`) and `items()`; agent key `values` | not in A2UI |
| Disabled group: boxes dimmed (`--checkbox-group-disabled-opacity`, 0.45, as the checkbox's) and pointer-less; the script refuses every press; the boxes keep their own tab stops | not in A2UI |
| Column layout with `--checkbox-group-gap` (the field gap), as `ui-radio-group` | not in A2UI |
| No `size` prop (a box has its own); no keymap (the group takes no focus; each box is its own tab stop) | not in A2UI |
| Choices: one `several-of` option; three `avoid` entries on the manifest (`ui-radio-group` for one choice, `ui-toggle-group` for the chips style, `ui-listbox` for many). `ui-toggle-group`'s and `ui-checkbox`'s manifests untouched | not in A2UI |

A2UI's `label`, `filterable` and `displayStyle: chips` are not built here (`ui-field` labels, `ui-combobox multiple` filters, `ui-toggle-group multiple` is chips). Every sentence is the builder's draft (D53).

## Risks to read first when the batch runs

- `attributeFilter` and the `accepts` kinds (`form-control`, `group`) were not checked against the validator; the manifest-vs-class comparison of props (`defaultValue`, `min`, `max`) is as `ui-listbox`'s.
- The invite form on the demo gained a group named `channels`; `agent-demo` counts relative entries, and the demo's form-data readout was not looked at.
- `box.checked` is written by an effect, which also subscribes to each box's `checked`; a box written by script is put back by the group (intended).
- Not tried: a box defined after the group (handled by `customElements.whenDefined`, untested beyond the arriving-box test), rtl, a nested group.
