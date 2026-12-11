# L-195 result: D115, flush rows as an opt-in for lists

Status: record.

## Built

`flush`, a boolean attribute and prop, on `ui-listbox`, `ui-menu`, `ui-select` and `ui-combobox` (the last two for their list). With it the list has no padding, its rows run from border to border and are square, and a row's empty end is `--text-edge` less the list's border (2M − B), so a row's text sits 2M from the list's outer edge, on the box's text line, as under D112. Icon, mark and chevron cells keep their sizes; an end part's outer side takes the same 2M − B.

- Each list gained, in its manifest and token block: `--<id>-flush-end-width` (listbox, menu, select-list, combobox-list), `--<id>-flush-max-height` (eight rows and the border; the default cap counts the padding), and the listbox's `--listbox-flush-active-ring-color`. `--text-edge` joined the four manifests' `tokens`.
- The rows are styled by the list's own flush rules (`ui-listbox[flush] ui-option:not(:state(icon-start))` and so on), reading the list's private names; `ui-option` and `ui-menu-item` are unchanged, so a list without `flush` is byte for byte as before. A page's `--option-end-width` and `--option-radius` do not reach a flush row.
- Clipping: the lists already scroll (`overflow` auto), which clips the rows to the list's rounded inner edge, so the first and last rows' grounds take its corner; no `overflow: clip` was needed.
- Focus ring: a listbox's active option is ringed outside its row, which a flush list would cut at its sides. The kit's no-offset line (D66) allows no inward offset, so in a flush listbox the active row takes an inset line the ring's width (`--listbox-ring-room`) in ink (`--listbox-flush-active-ring-color`) and no outline. Select, combobox and menu rows mark the active row by a ground, so nothing is cut.
- Menu: a flush menu has no padding, so a submenu is offset by the border alone (its first row still level with its item, ltr and rtl) and a separator has no margin. Rows in a `role="group"` are reached since L-198 (the first build's selector reached direct children only, so a grouped row had the square corner and not the padding); a submenu's own rows are not.

## Proof

`kit/test/flush.test.js` (listed in `kit/test/suite.js`): a flush listbox and a flush select's open list at 10, 14 and 22px, ltr and rtl; a combobox list and a menu at the three sizes, ltr. Each holds, from the formulas: padding 0, every row the list's inner width and starting at the border, the text 2M from the outer edge, square rows, the list's own corner and clipping, the list's height n rows plus the border (capped at eight), the select's text on the box's text line, the listbox's active row marked by an inset line, and a list without the attribute still padded.
Red before: with every `[flush]` in the four stylesheets renamed, all 10 browser lines of the file were red in Chromium and Firefox; restored after. The static check and the gate (`--only listbox,menu,select,combobox,option,menu-item,flush`) passed at 80a3c926.

## Picks, not confirmed

- The names above; the end part's outer padding 2M − B; the inset ink line for the active row (not the accent ring); a flush row ignores a page's per-row properties.
- The flush cap, 8H + 2B.

## Not verified

- WebKit: the screen was locked, so its lines did not run (owed to the batch).
- No pixel read of the clipped corner: the test holds the list's radius, its overflow and square rows, not painted pixels. No screenshots.
- Not tried: a flush menu under rtl, a submenu of a flush menu, a flush combobox `multiple` or embedded, rows with an icon or an end part in a flush list, a flush list under a material, a flush menu's checkbox or radio rows.
- No demo element and no manifest example: an example's flush listbox moved before the script as a default listbox with a chosen value does (1.5, 2.1 and 3.6px at 10, 14 and 22px: the chosen row's weight; the listbox's stand-in does not know `flush`), so the preupgrade line refused it.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Flush lists (L-195, D115, 2026-12-06).** An opt-in `flush` on `ui-listbox`, `ui-menu`, `ui-select` and `ui-combobox`: no padding, rows border to border at radius 0, a row's empty end 2M − B. Picks, not confirmed: a flush listbox's active row draws an inset line the ring's width in ink in place of the outside ring; the cap 8H + 2B; an end part's outer padding 2M − B; a flush menu's submenus offset by the border alone. No demo element and no manifest example (the pre-upgrade line refused the example). Not seen: the clipped corner's pixels, icon and end-part rows, rtl menus, materials.
