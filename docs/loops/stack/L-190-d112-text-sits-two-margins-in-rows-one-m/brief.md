# L-190: D112: text sits two margins in, rows one margin

Status: record.

Asked, in these words: "Option D"

Scope: `kit/components/input`, `kit/components/number`, `kit/components/textarea`, `kit/components/select`, `kit/components/combobox`, `kit/components/date-picker`, `kit/components/field`, `kit/components/option`, `kit/components/menu-item`, `kit/components/listbox`, `kit/components/menu`, `kit/blocks/jig/jig.js`, `kit/test`, `docs/model.md`.

## What to build (D112, the user's "Option D", 2026-12-06; supersedes D111's H / 4)

Text sits two margins, `--text-edge` (2M, `tokens/control/control.css`), from the outer edge of what it sits in. Whole pixels at every size: no half pixels remain from D111.

- Input, number, textarea, select, combo box and date picker: an empty end is `2M − B` inside the border, so the text starts 2M from the outer edge (today H / 4 − B; `--<id>-end-width`, the textarea's paddings). An end with an icon, chevron or button stays a square H cell.
- `ui-field`'s label and help: inset 2M (today H / 4), so they stay on the text's line; an exact-ratio em fallback at F = 16.
- `ui-option` and `ui-menu-item` rows: an empty end is one margin, M (today H / 2), so in a select's, combo box's or menu's list (padding I = M − B, border B) the row's text starts 2M from the list's outer edge, on the box's text line. Their icon and mark cells are unchanged.
- `ui-listbox` pads `max(I, 2px ring room)`: say in `result.md` where that puts its text off 2M (at 10px, default theme) and leave it unless it is one line to fix inside scope.
- `ui-button` is NOT changed: it keeps its H / 2 empty ends (D112, the user's answer).
- The jig's rule P5 (`kit/blocks/jig/jig.js`) holds help text on the input's text at 2M (L-189 set H / 4).
- Tests: update every expectation that holds H / 4 or a row's H / 2 (geometry, field, input, number, select, textarea, combobox, date-picker, option, menu, listbox, the select test's 12.5 list offset becomes 0); the field test L-186 added reads 2M at 10, 14 and 22px, ltr and rtl, and a new assertion reads a select's open list's first row text on the box's text line (within 0.5px) at 10, 14 and 22px. Red on the old CSS for each.
- `docs/model.md`: the inset rows state 2M and D112; remove D111's third rounding exception there.
- Manifest, class and stylesheet together; read `kit/CLAUDE.md` first.
- A screenshot: the select sheet with its list open and the field sheet, Chromium, 14px.

Gate: `node scripts/stack.mjs done L-190 --only geometry,field,input,number,textarea,select,combobox,date-picker,option,menu,menu-item,listbox,block-jig,caret-placeholder` (drop names with no test). Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
