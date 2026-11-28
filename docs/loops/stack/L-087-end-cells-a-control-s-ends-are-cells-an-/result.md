# L-087: End cells (result)

Status: record.

Built from the brief, D85 and the prototype `prototypes/end-cells/`, with the coordinator's two additions (the margin floor, a tracked label). No check, mutation or screenshot was run, at the user's word: every test below was written from the formulas and has not run. `npm run build` ran once and passed.

## What was built

A form control's ends are cells and the control has no padding of its own. Symbols: H = 4F − 26, M = F − 9, S = 2F − 8, B = 1, r the control's own radius (F − 6 by default).

- **An end with an affix** is a cell H square from the outer edge: the column is H − B (`--<id>-cell-width`), and the affix fills it with one B more on the label's side, so its glyph is centred on H / 2 and the label starts at H. A pressable affix (the combo box's chevron, a nested icon button) fills the cell as its press area.
- **An end with text wider than a square** (a unit, a kbd, a text affix, a nested text button, a switch) is its content and M on each side (M − B at the outer edge), at least H.
- **An end with nothing** is E = max(min(r, H / 2), M), less B inside the border (`--<id>-end-width`). It reads the component's own `--<id>-radius`.
- **The label** has no padding and keeps its ellipsis where it had one (the select's value, rows).

Per control:
- `ui-button` (md, and so the toggle group's chips): an inline grid of three columns, `minmax(E − B, auto) auto minmax(E − B, auto)`, flowing by column on one row. `::before` and `::after` hold the end columns (row 1), so the bare text flows into the middle; the icon of `:state(icon-start)` is placed in column 1, that of `:state(icon-end)` in column 3, each `--button-cell-width` wide. One icon alone (both states, `:only-of-type`) spans the three, H − 2B, a square. Size sm, a nested control, keeps its padding.
- `ui-select`: the same three columns. Its icon and its chevron each fill a cell; the end columns grow from E to a cell when one is placed, so no state was needed.
- `ui-input`, `ui-number`, `ui-combobox`: a flex row, not grid columns, because an end may hold more than one affix (the input's children are `count: "many"`, and the validator, outside this layer's scope, does not refuse two). An empty end is a `::before` or `::after` box E − B wide, shown by the new states. Each affix is its own cell, as listed above.
- `ui-date-picker`: it takes no affix and has no indicator today, so both ends are empty: `::before` and `::after`, E − B each. No indicator was invented.
- `ui-option`, `ui-menu-item`: still block rows padded by exactly the cell widths, because a bare label in a flex or grid row loses its ellipsis and the label may not be wrapped. The icon, the mark and the chevron are absolutely placed in H-square cells (a row has no border), and an option's end part is a flex cell of at least H.
- **Tracked label:** `--button-letter-spacing` (default `0px`) sets the button's `letter-spacing` and an equal `text-indent`, which the label's anonymous box inherits. The space after the last letter is then balanced and the letters stay centred, with no negative margin. The kit sets no letter-spacing on any control's label. A page that tracks a button sets this property; one that sets `letter-spacing` on the tag directly leaves the label one spacing off centre (the manifest says so). No other control got the property: a text control's label is typed text, where a text-indent would move the caret.

## States added (for the manifests; no `:has()` left in these files)

- `:state(affix-start)`, `:state(affix-end)` on `ui-input`, `ui-number`, `ui-combobox`. They are set by `UITextElement` when a subclass declares `static ends = true`. A state is on while an element child drawn before (or after) the text part is not hidden, not a popover, and not the list, calendar or chips part. A mutation observer on children and on `hidden`, `popover` and `data-part` keeps them current.
- `:state(icon-start)`, `:state(end)` on `ui-option`, one effect each, following its children.
- `:state(icon-start)`, `:state(submenu)` on `ui-menu-item`, set where it already follows its children and its submenu.
- `ui-button` needed none: `icon-start` and `icon-end` were enough.
- The `:has()` rules removed: `ui-number:has(> ui-icon)`, `ui-option:has(> ui-icon)`, `ui-option:has(> [data-part="end"])`, `ui-menu-item:has(> ui-icon)`, `ui-menu-item:has(> [data-part="chevron"])`.

## The border (the brief's question)

The cell takes the border into account. The column is H − B and the affix inside carries one more B on its inner side, so the glyph lands exactly on H / 2 of the outer square and the label exactly at H. That is today's position: B + I + S + M = H.

The prototype centred in the column and drew every glyph 0.5px off at every F. That is a half pixel, which the rule against rounding treats as a wrong constant.

A filled nested icon button has its own border on both sides plus the extra B, and these come out the same: B + B + (H − 4B) / 2 = H / 2.

## Lengths that move (from the outer edge; F = 10, 14, 22; H = 14, 30, 62)

| What | Before | After | Δ |
|---|---|---|---|
| Text at an empty end of a rounded button, input, number, select, combo box, date picker | 2M: 2, 10, 26 | r: 4, 8, 16 | +2, −2, −10 |
| Width of a text-only rounded button | text + 4, 20, 52 | text + 8, 16, 32 | +4, −4, −20 |
| Text at the end of a pill (a page's `--button-radius: H / 2`) | 2, 10, 26 | 7, 15, 31 | +5 each end |
| Text after an affix cell, glyph centre of an icon or chevron | H; H / 2 | unchanged | 0 |
| Leading icon's box (not its glyph) | S at M: 12, 20, 36 | H − B at B: 13, 29, 61 | box only |
| Icon alone in a button: the icon's box | S: 12, 20, 36 | H − 2B: 12, 28, 60 | box only; button still H |
| Select chevron box | S, M from the end | H − B, B from the end | box only |
| Combo box chevron (its press area) | S × S | (H − B) × (H − 2B) | larger press area |
| Input text affix at the start ("http://") | 2M: 2, 10, 26 | M: 1, 5, 13 | −1, −5, −13 |
| Number unit | 2M from the edge | centred in an H cell when short, M when long | varies |
| kbd in an input | its content | at least as wide as tall (S) | new floor |
| Check box md or sm in an input | M from the end | centred in an H cell: (S − mark) / 2 further in, 0.5, 1.5, 3.5 at md | fractional, as the switch's centring margin already was |
| Nested text button, switch | unchanged | unchanged | 0 |
| Plain option or menu-item text, from the row's edge | M: 1, 5, 13 | r − M: 3, 3, 3 | +2, −2, −10 |
| …from the list's edge | 2M: 2, 10, 26 | r: 4, 8, 16, the box's text | aligned with the box |
| Checkable menu item with an icon: text | 2H − M | 2H | +1, +5, +13 |
| Option end part | gap G + content + M | content + M each side, at least H | same where the content is wider than S |
| Combo box multiple: first chip, chevron end | M: 1, 5, 13 | r: 4, 8, 16 | +3 |
| Combo box multiple: text after a chip | 2M | M (the chip gap) | −1, −5, −13 |

## Breaking for a page (for the next version's news)

Removed properties:
- `--button-padding-inline`, `--button-gap`, `--button-icon-padding-inline`
- `--input-gap`, `--input-padding-inline`, `--input-text-padding-inline`
- `--number-gap`, `--number-padding-inline`, `--number-icon-padding-start`
- `--select-value-padding-inline`, `--select-value-icon-padding-start`, `--select-icon-margin`, `--select-chevron-size`, `--select-chevron-margin`
- `--combobox-padding-inline`, `--combobox-text-padding-inline`
- `--date-picker-padding-inline`, `--date-picker-text-padding-inline`
- `--option-gap`, `--option-padding-inline`, `--option-icon-size`
- `--menu-item-gap`, `--menu-item-padding-inline`, `--menu-item-mark-size`

New properties:
- `--<id>-cell-width` on button, input, number, select, combobox, option and menu-item
- `--<id>-end-width` on all eight controls
- `--input-affix-padding-inline`, `--number-unit-padding-inline`, `--option-end-padding-inline`
- `--button-letter-spacing`

Changed meaning: `--combobox-chevron-size` now applies with `multiple` only (the chevron and icon boxes on a wrapped line); `--input-switch-margin` and `--input-switch-sm-margin` now also centre a nested check box.

Other breaking changes:
- `ui-input`, `ui-number`, `ui-combobox` and `ui-date-picker` now use their own `::before` and `::after`, and md `ui-button` uses both of its own as well.
- An md `ui-button` is `display: inline-grid` (sm stays `inline-flex`). A page rule that set `display: flex` or `gap` on a button changes its layout.

## Picks, not confirmed

1. The cell takes the border (above), not the prototype's 0.5px offset.
2. Rows stay block boxes padded by the cell widths (for the ellipsis), not grid columns.
3. Text controls are flex rows of cells, not three grid columns (several affixes per side).
4. The empty end reads the component's own radius, never `--radius-start` or `--radius-end`, so a control inside a `ui-join` keeps its ends.
5. **The margin floor (the coordinator's addition 1)** applies to the bordered controls: E = max(min(r, H / 2), M). It does not apply to rows. For a row the floor is not neutral: r − M = 3 < M from 12px up, so it would keep a row's text at one margin and break the alignment of a row's text with the box's text, which `select.test.js` holds ("option text lines up with the box's text"). The coordinator expected rounded controls to be unchanged by the floor; that holds for controls (r ≥ M always) but not for rows. Rows therefore have E = min(r − M, H / 2), with no floor. A page that sets a row's radius to 0 puts its text on the row's edge, M from the list's edge. This needs the user's word.
6. Tracking is balanced by `text-indent` from one property, on the button only (addition 2).
7. An md checkbox nested in an input is centred in a square cell. A switch keeps its old place: margin M before it, and its slot-centring after.
8. A kbd in an input is at least square (`min-width` = its height).
9. A nested sm button with text keeps its look. Only an icon-only one (both icon states) fills its cell, with its end corners on the box's inner curve, r − B with no floor. Inside a join, where the box's end corner is square, it keeps that curve.
10. A multiple combo box pads every line by E at both ends. Its icon and chevron there are slot boxes, not cells, because a wrapped line cannot start in a cell.
11. The date picker gets no indicator (STATE: the kit has no calendar glyph).
12. New state names: `affix-start` and `affix-end` (a text control's affix may be text, not an icon), `end` (option) and `submenu` (menu item).

## Confirmed by construction (the coordinator's question)

- **A cell stays square whatever the corner.** The column is `--<id>-height` less B in a control `--<id>-height` tall, and only the empty end reads the radius. A pill, a square corner and a `corner-shape` squircle a page sets (which changes the drawing, not `border-radius`) all leave the cells H × H.
- **A tall control** (a larger `--<id>-height` at the same text size) widens its cells to its height, because `--<id>-cell-width` is that height less B. The glyph keeps its icon size (`--icon-*`, unchanged), centred. Its empty end follows min(r, height / 2), floored at M.

None of this has been rendered; it follows from the formulas.

## Tests changed (not run)

- `kit/test/geometry.test.js`: 14px button, icon, trailing icon, icon-only and input lines, from the formulas.
- `kit/test/button.test.js`: the state test reads the column widths (29, 7) and the lone icon's square instead of paddings.
- `kit/test/input.test.js`: a nested text button's start text at 8; a leading text affix at 5.
- `kit/test/number.test.js`: the unit and icon cells, and an empty end at r.
- `kit/test/select.test.js`: the box's text, chevron and icon cells at 14 and 22px; option rows' icon cell and empty-end text.
- `kit/test/combobox.test.js`: text at E, the chevron cell, the icon cell, and the multiple line's E and chip gap.
- `kit/test/date-picker.test.js`: text at E from both ends, date and time modes.
- `kit/test/menu-item.test.js`: the empty end, mark and chevron cells.

## Found

- **`kit/blocks/command/command.css`** (outside this layer's scope) restyles the combo box. It pads the field and its text part and sets a margin on its icon. With this layer, the icon is a cell and `::before` adds an empty end where there is no icon, so the palette's field text moves. Two `block-command.test.js` lines ("the field's text starts where a command's does", lines 90 and 110) also compare it with a row's padding, which is now E (3px) instead of M. They will likely fail until the block is brought onto cells, by setting `--combobox-cell-width` and `--combobox-end-width` or dropping its own paddings. That is a follow-up layer.
- `kit/CLAUDE.md`'s Rules line "an icon box is `--slot` square, one `--margin` from the outer edge, text two" is now false for form controls. It is outside this layer's scope and was left unchanged.
- The text part has no padding now, so a caret at the very end of an overflowing field sits on the part's clipped edge (`overflow: hidden`). Before, the M padding gave it room. Not measured.
- D85's consequences column says row text moves "3px further in". By the formulas it moves 2px closer at 14px from the list's edge (10 → 8), where it now meets the box's text.
- A nested icon button's end corners in a `ui-join` follow the input's own radius, not the join's square joint corner, so its hover ground would show rounded corners against a square box end.

## Changed files

- `kit/components/button/button.css`, `button.manifest.ts`
- `kit/components/text/text.js`
- `kit/components/input/input.css`, `input.js`, `input.manifest.ts`
- `kit/components/number/number.css`, `number.js`, `number.manifest.ts`
- `kit/components/select/select.css`, `select.manifest.ts`
- `kit/components/combobox/combobox.css`, `combobox.js`, `combobox.manifest.ts`
- `kit/components/date-picker/date-picker.css`, `date-picker.manifest.ts`
- `kit/components/option/option.css`, `option.js`, `option.manifest.ts`
- `kit/components/menu-item/menu-item.css`, `menu-item.js`, `menu-item.manifest.ts`
- `kit/test/geometry.test.js`, `button.test.js`, `input.test.js`, `number.test.js`, `select.test.js`, `combobox.test.js`, `date-picker.test.js`, `menu-item.test.js`
- `docs/model.md` (an "End cells" section; the Edges bullet)
