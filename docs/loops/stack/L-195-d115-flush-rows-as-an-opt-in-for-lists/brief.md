# L-195: D115: flush rows as an opt-in for lists

Status: record.

Asked, in these words: "D stays default, add flush as opt-in"

Scope: `kit/components/listbox`, `kit/components/menu`, `kit/components/select`, `kit/components/combobox`, `kit/components/option`, `kit/components/menu-item`, `kit/test`, `demo`.

## What to build (D115 in docs/decisions.md; after D112, L-190 and L-191)

An opt-in `flush` (boolean attribute and prop) on `ui-listbox` and `ui-menu`, and on `ui-select` and `ui-combobox` for their lists: the list has no padding, its rows run from border to border, and a row's empty end is `2M − B` (`--text-edge` less the list's border), so the row's text sits two margins from the list's outer edge, on the box's text line, as under D112's default. Icon and mark cells keep their sizes. Rows' radius is 0 in a flush list; the list keeps its own radius and clips the first and last rows' grounds (`overflow: clip`, and say how the focus ring stays visible).
- Manifest, class and stylesheet change together, each manifest's `props` names `flush` with its note; `kit/choices.ts` or an `avoid` only if the guides ask.
- A demo element for one flush list, if `demo/CLAUDE.md` asks for a state shown.
- Tests: a flush listbox and a flush select's open list at 10, 14 and 22px, ltr and rtl, in three engines: no padding, rows the list's inner width, a row's text 2M from the list's outer edge, the first row's ground clipped to the corner; red before (the attribute does nothing).
Gate: `node scripts/stack.mjs done L-195 --only listbox,menu,select,combobox,option,menu-item`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
