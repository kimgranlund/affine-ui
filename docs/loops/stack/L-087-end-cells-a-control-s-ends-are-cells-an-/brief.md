# L-087: End cells: a control's ends are cells, an empty end follows the corner (D85)

Status: record.

Why: the user picked "Empty ends follow the corner" on the "Control End Cells" page (https://claude.ai/artifact/BwBL8i9g2yq8abUcfYqCr3, round 1, 2026-11-28) and chose "build". The rule is recorded in `docs/decisions.md` D85. The prototype `prototypes/end-cells/` (page.js, cells.css, and the builder's findings in its page prose) tried option B on the real kit elements. Reuse what it learned.

## What to build

Every form control with ends lays itself out as `[start] [label] [end]` grid columns, with no padding of its own:
- An end that holds an affix (a `ui-icon`, a chevron, a clear or remove button, the date picker's or select's indicator) is a square cell `--control-height` wide, with the glyph centred. A pressable affix fills its cell as its press area.
- An end that holds nothing is the control's corner radius wide: half the height on a pill, the control radius on a rounded box. The width comes from the same property the corner reads, so a page that changes the radius moves the end with it.
- An end that holds text wider than a square (a shortcut) is at least a square: its content plus a margin at each side.
- The label column has zero padding and keeps its ellipsis.

Controls:
- `ui-button` (and so the toggle group's chips);
- the text base (`ui-input`, `ui-number`);
- `ui-select`, `ui-combobox`, `ui-date-picker`;
- `ui-option` and `ui-menu-item` rows, at their own radius.

Where a control has no state that says an end holds an affix, add one (`:state(icon-start)` and `icon-end`, as the button has) rather than leaning on `:has()`. Say which ones you added. A bare text label cannot be placed in a grid column, so use what the prototype found: anonymous grid items, filler pseudo-elements, or the `label` part that options already take. Never wrap the author's text (`kit/CLAUDE.md`).

The 1px border: say whether the cell sits inside it (the glyph 0.5px off H/2) or the cell takes it into account, and why.

Update with it:
- the manifests: properties (any padding property that goes away, and the new cell properties) and notes;
- `docs/model.md`: one short section on end cells, with the formulas;
- the demo and the site only if markup changes.

Breaking for a page: property renames or removals, listed in `result.md` for the next version's news.

## How to finish

The user batches all testing at the end. Run no check, no mutation and no screenshot. Do update the geometry tests and any test that asserts today's paddings to the new positions, written from the formulas and not yet run. Run `npm run build` once.

## Rules

- Follow the root `CLAUDE.md` and `kit/CLAUDE.md`.
- Do not round.
- No negative margins.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Write `result.md` beside this brief, listing every pick and every length that moves, at 10, 14 and 22px.
