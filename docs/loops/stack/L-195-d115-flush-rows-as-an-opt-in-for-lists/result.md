# L-195 result: D115, flush rows as an opt-in for lists

Status: record.

## Built

`flush`, a boolean attribute and prop, on `ui-listbox`, `ui-menu`, `ui-select` and `ui-combobox` (the last two for their list). With it the list has no padding, its rows run from border to border and are square (`--row-radius: 0px`), and a row's empty end is `--text-edge` less the list's border (2M − B), so a row's text sits 2M from the list's outer edge, on the box's text line, as under D112. Icon and mark cells are unchanged.

- The rows read a new channel `--row-end` (set only by a flush list on its own tag, like `--row-radius`): `ui-option` (`--option-end-width`, `--option-end-padding-inline`) and `ui-menu-item` (`--menu-item-end-width`) default to `var(--row-end, var(--margin))`, so a list without `flush` is byte for byte as before.
- Each list gained its own properties, in the manifests and the token blocks: `--<id>-flush-end-width`, `--<id>-flush-max-height` (eight rows and the border; the default cap counted the padding), and the listbox's `--listbox-flush-active-ring-offset`.
- Clipping: the lists already scroll (`overflow` auto), which clips rows to the list's rounded inner edge, so the first and last rows' grounds take its corner; no `overflow: clip` was needed.
- Focus ring: a listbox's active option is ringed outside its row, which a flush list would cut at its sides. In a flush listbox the ring is drawn inside the row, by `outline-offset: calc(-1 * var(--_listbox-ring-room))` (the ring's width). Select, combobox and menu rows show the active row by a ground, so nothing is cut.
- Menu: a flush menu has no padding, so a submenu is offset by the border alone (its first row still level with its item, ltr and rtl) and a separator has no margin.
- `scripts/check.mjs` (outside the brief's scope list, needed): `--row-end` is a channel, a list may declare `--row-radius` and `--row-end` on `<tag>[flush]` as well as the tag, and the no-offset line (D66) accepts the one inward offset `calc(-1 * var(--_listbox-ring-room))`, with a fixture that a literal inward offset still fails.

## Proof

`kit/test/flush.test.js` (listed in `kit/test/suite.js`): a flush listbox and a flush select's open list at 10, 14 and 22px, ltr and rtl, and a combobox list and a menu at the three sizes ltr. Each holds: padding 0, every row the list's inner width and starting at the border, the text 2M from the outer edge (expected from the formulas), square rows, the list's own corner and clipping, the height n rows plus the border (capped at eight), the select's text on the box's text line, the listbox's ring inside its row, and a list without the attribute still padded.
Red before: with every `[flush]` in the four stylesheets renamed, 10 of the file's 10 browser lines were red in Chromium and Firefox. Restored after.

## Picks, not confirmed

- The channel's name `--row-end`; the property names above.
- A row with an end part takes `--row-end` on both sides of the end part's content (`--option-end-padding-inline`), so the end part's text also sits 2M from the edge; the gap between label and end part grows by the same.
- The inward ring for the listbox only, its width the ring room.
- The flush cap of eight rows is 8H + 2B.

## Not verified

- WebKit: the screen was locked, so its lines did not run (owed to the batch).
- No pixel read of the clipped corner: the test holds the list's radius and overflow and square rows, not painted pixels. No screenshots taken.
- Not tried: a flush menu under rtl, a submenu of a flush menu by eye, a flush combobox `multiple` or embedded, a flush list under a material, a page's own `--row-radius`.
- No demo element and no manifest example (an example's flush box moved 2px before the script; the listbox's stand-in does not know `flush`).
