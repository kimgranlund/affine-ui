# L-074 result: the palette's left gaps

Status: record.

Built in the main checkout, uncommitted. Screenshots in `shots/` beside this file (ignored by git): `after-demo-light-<size>-<width>w-<engine>.png`, the demo's palette opened.

## What changed

- **Narrow widths (`kit/blocks/command`).** The filters scroll sideways in their one line (`overflow-x: auto`, scroll bar hidden, chips `flex: none`); the footer's hints wrap inside the footer's fixed height and the hints that do not fit fall below its clip, so the first ones (move, run) stay; the dialog keeps at most one slot from the viewport's sides (`--block-command-inset`, new; it was the dialog pattern's page margin, which left 256px at 380px with 22px text); a hint's keys and word are spaced by `--block-command-footer-hint-gap` (new). Manifest properties and the behaviour sentence updated.
- **Ellipsis (`kit/components/option`).** A row with an end part moves its bare text into a `span[data-part="label"]` (the option does it, once, in its children effect); the label has its own ellipsis and shrinks; the end part is `flex: none`, fixed at the end edge and whole. Manifest: a `label` part by the element, the end part's and behaviour sentences.
- **Select and listbox.** Their `#labelOf` is `optionLabel()`: the select box's shown text, `items()`, `setValue`, the typeahead and the value from text leave the end part out.
- **Demo.** Phosphor's `x` registered in `demo/icons.js` in bold, regular and light (the paths copied from `site/site.js`, which L-069 recalled from Phosphor 2.1.1: `node_modules/@phosphor-icons` is not installed); the palette has a close part.
- **Tests.** `kit/test/block-command.test.js` (the label's ellipsis and the end part at 10, 14, 22px; the narrow dialog: filters scroll, footer hints wrap below the clip, set height; the inset; the width line now uses the slot), `select.test.js` and `listbox.test.js` (an end part is not a label: box text, items, setValue, typeahead).

## Added by the review of L-067 to L-073 (scope widened)

- **Read-only palette shows no focus (blocking).** `block-command` sets `caret-focus` only while its combobox is not `readonly` (it also watches the `readonly` attribute); the field's `outline: none` moved under `block-command:state(caret-focus)`, so a read-only field draws the combobox's own `:focus-within` ring (a ring at offset 0 on a field flush with the dialog: only its lower edge shows). Test: `block-command: a read-only palette shows where focus is`.
- **A keycap in an end part sat at the top of the row (blocking).** The end part is now `display: flex; align-items: center` with a gap (`--option-end-gap`, new, M / 2, replacing the spaces between keys), so keycaps and notes centre on the row's middle. Test: `block-command: a keycap in an end part sits on the label's line` at 10, 14 and 22px (the plain combobox list was not measured separately: it uses the same option rule).
- **The gate's caret-focus exemption has a fixture** in `kit/test/conformance.test.js`: an editable element inside `:state(caret-focus)` passes; a non-editable one inside, and an editable one outside, fault.
- **Every option hidden by script while the embedded list has focus**: the combobox's closing effect sends focus to the text part. Test in `combobox.test.js`. Manifest sentences in `command.manifest.ts` and `combobox.manifest.ts` follow.
- Failing first: with the three fixes reverted by hand (option.css end rule, `command.js` caret-focus, combobox focus return), the keycap, read-only and focus-return tests failed in Chromium (`expected 85.5, got 84`; `expected false, got true`; `expected [false,"none",true], got [false,"none",false]`). The conformance fixture's fault path was not mutated.

## Picks, not confirmed

- **Filters scroll, not wrap**: a wrapped row would change the set height (11H + 3S + 12M + 3B) and move the list.
- **Footer drops hints, not wraps**: the last hints leave in order (Esc, then Run); a hint wider than the footer is clipped.
- **Dialog inset one slot** at narrow widths (the user did not say).
- **A read-only palette keeps the combobox's own ring** (the coordinator's pick), partly clipped by the dialog.
- **The end part's gap** is M / 2 between items.
- **The option wraps the author's text**: a DOM change, only in a row with an end part; a `label` part the author writes is used.

## What I saw

Chromium: 380px at 22px (`after-demo-light-22px-380w-chromium.png`): the dialog is wider than before, the field's close `x` is drawn, the filters show "All" and "Sections" and the rest scroll, the rows' labels end in an ellipsis ("Overl...") with their notes whole, the footer shows the first hint alone. 768px at 14px: whole, all three hints. Firefox and WebKit: one shot each at 380px, 22px.

## For docs/STATE.md

- The L-069 "left" items on narrow widths, select and listbox reading an end part, the lost ellipsis and the demo's missing close are done; a demo line for the palette's close was not run in the required set.
- `kit/test/option.test.js` does not exist and `kit/test/suite.js` (out of scope) would need it: the option's tests are in `block-command.test.js`.
