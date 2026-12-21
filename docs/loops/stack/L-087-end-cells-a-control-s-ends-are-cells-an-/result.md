# L-087: End cells (result)

Status: record.

This stack layer was built from the brief, D85 and the prototype `prototypes/end-cells/`, then changed twice by the coordinator's messages:
- A tracked label is balanced. This was kept.
- A one-margin floor on the corner-radius end was asked for and then dropped by the user's answer below.

**No check, mutation or screenshot ran**, at the user's word: every test below is written from the formulas and has not run. The only things run were `node --check` (a syntax parse) on each edited script, and `npm run build`, four times: before the user's answer changed the rule, after it, and twice in the widened scope (after a first palette version, then after its fix to whole pixels). All passed.

## The user's answer (2026-11-28), which sets the rule

> "square would still use 1/2 height as margin"; for menu and list rows, "1/2 height margin".

The user also confirmed that the cell sits inside the 1px border: the label is exact and the glyph is 0.5px off on bordered controls.

So an empty end is half the control's height, H/2, on every shape: pill, rounded box and square, and on option and menu-item rows at their own height. It no longer follows the corner radius, and the margin floor sent before is gone.

## What was built

A form control's ends are cells and the control has no padding of its own. H = 4F − 26, M = F − 9, S = 2F − 8, B = 1.

- **An end with an affix** (an icon, the chevron, a menu mark, a nested icon button) is a cell. It is H square from the outer edge and sits inside the border: the column is H − B (`--<id>-cell-width`) and the affix fills it. The label beside it starts exactly at H; the glyph is centred in the column, at H/2 + B/2. A pressable affix (the combo box's chevron, a nested icon button) fills the cell as its press area. One icon alone in a button spans the three columns, H − 2B, so its glyph is exactly on H/2.
- **An end with text wider than a square** (a unit, a kbd, a text affix, a nested text button, a switch) is max(H, content + 2M). That is its content and M on each side, with M − B at the outer edge.
- **An end with nothing** is H/2 from the outer edge (`--<id>-end-width` = H/2 − B inside the border; H/2 on a row, which has no border). It reads the component's own `--<id>-height`, so a taller control widens it.
- **The label** has no padding and keeps its ellipsis where it had one (the select's value, rows).

Per control:
- `ui-button` (md, and so the toggle group's chips): an inline grid of three columns, `minmax(H/2 − B, auto) auto minmax(H/2 − B, auto)`, flowing by column on one row.
  - `::before` and `::after` hold the end columns in row 1, so the bare text flows into the middle.
  - The first icon of `:state(icon-start)` goes in column 1 and the last of `:state(icon-end)` in column 3, each one cell wide.
  - With both states and one `ui-icon` (`:only-of-type`), the icon spans all three columns.
  - Size sm, a nested control, keeps its padding.
- `ui-select`: the same three columns. The icon and the chevron each fill a cell; an end column grows from H/2 − B to a cell when one is placed in it, so no state was needed.
- `ui-input`, `ui-number`, `ui-combobox`: a flex row, not three grid columns, because an end may hold more than one affix. The input's children are `count: "many"`, and the validator, outside this stack layer's scope, does not refuse two. An empty end is a `::before` or `::after` box, shown by the new states.
- `ui-date-picker`: it takes no affix and has no indicator today, so both ends are empty (`::before`, `::after`). No indicator was invented.
- `ui-option`, `ui-menu-item`: still block rows, padded by exactly the cell widths, because a bare label in a flex or grid row loses its ellipsis and the label may not be wrapped. The icon, the mark and the chevron are placed absolutely in H-square cells; an option's end part is a flex cell of at least H.
- **A tracked label:** `--button-letter-spacing` (default `0px`) sets the button's `letter-spacing` and an equal `text-indent`, which the label's anonymous box inherits. The space after the last letter is balanced, the letters stay centred, and no margin is negative (D42). The kit sets no letter-spacing on any control's label. A page that tracks a button sets this property; one that sets `letter-spacing` on the tag directly leaves the label one spacing off centre (the manifest says so). No other control got the property: a text control's label is typed text, where an indent would move the caret.

## States added (no `:has()` is left in these files)

- `:state(affix-start)`, `:state(affix-end)` on `ui-input`, `ui-number`, `ui-combobox`. `UITextElement` sets them when a subclass declares `static ends = true`. A state is on while an element child drawn before (or after) the text part is not hidden, not a popover, and not the list, calendar or chips part. A mutation observer on the children and on `hidden`, `popover` and `data-part` keeps them current.
- `:state(icon-start)`, `:state(end)` on `ui-option`, one effect each.
- `:state(icon-start)`, `:state(submenu)` on `ui-menu-item`.
- `ui-button` needed none.
- Removed: `ui-number:has(> ui-icon)`, `ui-option:has(> ui-icon)`, `ui-option:has(> [data-part="end"])`, `ui-menu-item:has(> ui-icon)`, `ui-menu-item:has(> [data-part="chevron"])`.

## The border

The cell sits inside it, as the user confirmed. The label is exact (at H after a cell, at H/2 at an empty end). Every glyph in a bordered control's cell is 0.5px past H/2, at 7.5, 15.5 and 31.5 at 10, 14 and 22px; it was H/2 before. Rows, which have no border, and a lone icon are exact.

## Lengths that move (from the outer edge; F = 10, 14, 22; H = 14, 30, 62)

| What | Before | After | Δ |
|---|---|---|---|
| Text at an empty end: button, input, number, select, combo box, date picker; any corner (pill, rounded, square) | 2M: 2, 10, 26 | H/2: 7, 15, 31 | +5 |
| A text-only button's width | text + 4, 20, 52 | text + 14, 30, 62 | +10 |
| Text after an affix cell | H | H | 0 |
| Glyph in a bordered cell (icon, chevron) | H/2: 7, 15, 31 | H/2 + 0.5 | +0.5 |
| A lone icon's glyph in a button | H/2 | H/2 | 0 |
| A leading icon's box (not its glyph) | S at M: 12, 20, 36 | H − B at B: 13, 29, 61 | box only |
| A lone icon's box | S: 12, 20, 36 | H − 2B: 12, 28, 60 | box only; the button is still H |
| Select chevron box | S, M from the end | H − B, B from the end | box only |
| Combo box chevron (its press area) | S × S | (H − B) × (H − 2B) | larger |
| Input text affix at the start ("http://") | 2M: 2, 10, 26 | M: 1, 5, 13 | −1, −5, −13 |
| Number unit | 2M from the edge | centred in an H cell when short, M when long | varies |
| kbd in an input | its content | at least as wide as tall (S) | new floor |
| Check box md or sm in an input | M from the end | centred in an H cell | (S − mark) / 2 further in: 0.5, 1.5, 3.5 at md |
| Nested text button, switch | unchanged | unchanged | 0 |
| Plain option or menu-item text, from the row's edge | M: 1, 5, 13 | H/2: 7, 15, 31 | +6, +10, +18 |
| …from the list's edge | 2M: 2, 10, 26 | M + H/2: 8, 20, 44 | one margin past the box's text, which sits at H/2 |
| Row icon glyph, row text after an icon | H/2; H | H/2; H | 0 |
| Checkable menu item with an icon: text | 2H − M | 2H | +1, +5, +13 |
| Menubar bar item (a menu item): text, width | M; text + 2M | H/2; text + H | +6, +10, +18; width +12, +20, +36 |
| Option end part | gap G + content + M | content + M each side, at least H | same where the content is wider than S |
| Combo box multiple: first chip, chevron end | M | H/2 | +6, +10, +18 |
| Combo box multiple: text after a chip | 2M | M (the chip gap) | −1, −5, −13 |

## Confirmed by construction (not rendered)

- A cell stays square whatever the corner. No end reads the radius, so a pill, a square corner and a `corner-shape` squircle a page sets (which changes the drawing, not `border-radius`) leave the cells H × H and the empty ends H/2.
- A tall control (a larger `--<id>-height` at the same text size) widens its cells and its empty ends to its height, because both read that height. The glyph keeps its icon size (`--icon-*`, unchanged), centred in the cell. Four lengths read the token, not the element's height, because they resolve on a part of label size: the nested button's cell and corner in an input, and the number's unit width. They do not follow a page's `--input-height` or `--number-height`.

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
- `--<id>-cell-width` on button, input, number, select, combobox, option and menu-item.
- `--<id>-end-width` on all eight controls.
- `--input-affix-padding-inline`, `--input-kbd-margin-inline`, `--input-button-margin-inline`, `--input-button-cell-width`, `--input-button-radius`.
- `--number-unit-min-width`, `--number-unit-padding-inline`.
- `--option-end-padding-inline`.
- `--button-letter-spacing`.

Changed meaning:
- `--combobox-chevron-size` now applies with `multiple` only.
- `--input-switch-margin` and `--input-switch-sm-margin` now also centre a nested check box.

Other breaking changes:
- `ui-input`, `ui-number`, `ui-combobox`, `ui-date-picker` and an md `ui-button` now use their own `::before` and `::after`.
- An md `ui-button` is `display: inline-grid` (sm stays `inline-flex`), so a page rule that sets `display` or `gap` on a button changes its layout.

## Picks, not confirmed

1. Rows stay block boxes padded by the cell widths, for the ellipsis, not grid columns.
2. Text controls are flex rows of cells, not three grid columns, since a side can hold several affixes.
3. A check box md nested in an input is centred in a square cell; a switch keeps its old place.
4. A kbd in an input is at least square (`min-width` is its height).
5. A nested sm button with text keeps its look. Only an icon-only one (both icon states) fills its cell, with its end corners on the box's inner curve, r − B. Inside a join, where the box's end corner is square, it keeps that curve.
6. A multiple combo box pads every line by H/2 at both ends. Its icon and chevron there are slot boxes, not cells, because a wrapped line cannot start in a cell.
7. The date picker gets no indicator (STATE: the kit has no calendar glyph).
8. State names: `affix-start` and `affix-end` (an affix may be text, not an icon), `end` (option) and `submenu` (menu item).
9. Tracking is balanced by `text-indent` from one property, on the button only.
10. The label-size parts' four lengths read the tokens, not the host's height (see above).

## Tests changed (not run)

- `kit/test/geometry.test.js`: 14px button, icon, trailing icon, lone icon and input.
- `kit/test/button.test.js`: column widths (29, 14) and the lone icon's square.
- `kit/test/input.test.js`: a nested text button's start text at 15; a text affix at 5.
- `kit/test/number.test.js`: unit and icon cells; empty ends at 15.
- `kit/test/select.test.js`:
  - the box's text, chevron and icon at 14 and 22px;
  - a row's icon cell and its text without an icon (H/2);
  - the box-to-row text offset, now one margin (it had asserted alignment).
- `kit/test/combobox.test.js`: text at H/2, the chevron cell and its glyph at (H + B)/2, the icon cell, a multiple line's H/2 ends and the chip gap.
- `kit/test/date-picker.test.js`: text H/2 from both ends, in date and time modes.
- `kit/test/menu-item.test.js`: the empty end, the mark cell and the chevron cell.
- `kit/test/menubar.test.js`: a bar item's text at H/2.

## Widened scope (the coordinator, after the first report)

The scope grew to `kit/blocks/command`, `jig/jig.src.html` and `kit/CLAUDE.md`.

- **The command palette** (`command.css`, `command.manifest.ts`) is on end cells at the control height H, not at a row's H + M. Half of H + M is a fractional pixel wherever M is odd (17.5 at 14px), which the no-rounding rule forbids, so each row keeps the option's own cells inside its H + M height: an icon cell H and an empty end H / 2.
  - The field keeps the list's slot as its padding. It gives the combo box `--combobox-cell-width` = H and `--combobox-end-width` = H / 2 through a new `--block-command-cell-width` (H). Its own `::after` (H / 2) stands for the end, since the chevron is not drawn.
  - So the field's icon and text sit where a row's do: text at S + H / 2, or at S + H after an icon cell that starts at S.
  - Removed: `--block-command-field-icon-margin`, `--block-command-field-text-padding-inline`.
  - Added: `--block-command-cell-width`.
  - Defaults changed: `--block-command-group-padding-inline` is now H / 2, over 14; `--block-command-empty-padding-inline` is now S + H / 2.
  - Lengths, from the dialog's inner edge, at 10, 14 and 22px:

    | What | Before | After | Δ |
    |---|---|---|---|
    | Row text, field text and a heading's text | S + M: 13, 25, 49 | S + H / 2: 19, 35, 67 | +6, +10, +18, as every row |
    | The field's icon cell | at S + M | at S, H wide | |
    | Text after an icon | S + 2M + S: 26, 50, 98 | S + H: 26, 50, 98 | 0 |

  - Pick, not confirmed: palette rows use the control's half height, not half their own H + M, which would be a half pixel at every even text size.
  - `kit/test/block-command.test.js`:
    - a row's empty start and the heading's padding on both sides are H / 2;
    - the field's icon cell starts at S and is H wide, and its text starts at S + H.
- **The jig:** `.host .rail ui-button { display: flex; }` is gone. The rail, a flex column, now says `align-items: stretch`; a rail button is a flex item, blockified and stretched, and keeps its grid of end cells.
- **`kit/CLAUDE.md`:** the geometry line now gives the end-cell rule (D85, D86) and points to `docs/model.md`. The file stays at 60 non-blank lines, and the line is 64 words.

## Found

- (Built since, under "Widened scope".) **`kit/blocks/command/command.css`** restyles the combo box. It pads the field and its text and gives the icon a margin. With this stack layer:
  - the icon is now a cell;
  - `::before` adds an empty end where there is no icon;
  - the rows' padding is H/2.

  So the palette's field text moves, and `block-command.test.js` lines 90 and 110 ("the field's text starts where a command's does") will likely fail. A follow-up stack layer should bring the block onto cells, through `--combobox-cell-width` and `--combobox-end-width` or by dropping its own paddings.
- (Built since.) **`jig/jig.src.html`** set `.host .rail ui-button { display: flex; }`. An md button there loses its grid columns and has no padding, so the label touches the edges. This is outside the scope.
- (The first half is built since.) **`kit/CLAUDE.md`**'s Rules line "an icon box is `--slot` square, one `--margin` from the outer edge, text two" is now false for form controls. The menubar's and other manifests' sentences about a bar item's text "one margin in", if any, were not read. Both are outside the scope.
- **Mixed rows in a list:** with H/2 ends a plain row's text sits at H/2 and an icon row's at H, so a mixed list is still uneven, as before.
- **A list row's text no longer lines up with its box's text:** it sits one margin further in, at M + H/2 against H/2.
- **The caret at the end:** the text part has no padding, so the caret at the very end of an overflowing field sits on the part's clipped edge. Not measured.
- **A press in an empty end** now lands on the host, so the caret goes to the end. That strip is H/2 wide (31px at 22px), where the text part's own padding used to take the press.
- D85's consequences column ("radius F − 6"; "3px further in a row"; pills "+5") is superseded by the user's answer: every empty end is now +5 on a control and +6, +10, +18 on a row.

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
- `kit/test/geometry.test.js`, `button.test.js`, `input.test.js`, `number.test.js`, `select.test.js`, `combobox.test.js`, `date-picker.test.js`, `menu-item.test.js`, `menubar.test.js`, `block-command.test.js`
- `kit/blocks/command/command.css`, `command.manifest.ts`
- `jig/jig.src.html`
- `kit/CLAUDE.md`
- `docs/model.md`: an "End cells" section, and the Edges bullet.
