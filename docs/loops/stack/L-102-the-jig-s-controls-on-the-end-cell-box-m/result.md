# L-102 result: the jig's controls on the end-cell box model

Status: record.

## Built

- **The Control schematic** (`kit/blocks/jig/jig.js`, `draw()`): drawn on the end-cell model (D85, D86). Its horizontal parts are border, cell, label, cell, border. A cell is a square H - 2B wide inside the border, its glyph centred in it, and the label starts at H - B. The old horizontal inset and gutter parts are gone. The vertical chain (border, inset, slot, inset, border) stays, since R1 holds it. Before: "inset 4, slot 20, gutter 5" around each glyph. After: "cell 28" with the glyph centred (icon-md 17 and icon-sm 14 on H / 2), label 38.43 beginning at H - B.
- **Menu rows** (`jig/jig.src.html`, `.menu button`): a row has no border, so its empty end is H / 2 on each side (15px at the panel's 14px, was 10px from `--text-edge`).
- **Switch to a kit component, or give the geometry:**
  - The panel's number, input, select, textarea and buttons are already kit components: nothing to change.
  - Menu rows: geometry from the token (`--control-height` / 2). Not `ui-menu`, since `jig.js` opens, closes and listens to the rows by id, so it is not a plain swap.
  - Stale comments in the source updated.
- **Test** (`kit/test/block-jig.test.js`): loads the built jig in a frame and, at 10 and 14px text, measures the schematic's two cells (square, H - 2B), the glyphs (centred), the leading cell (B in) and the label (H - B in), and a menu row's padding (H / 2 each side; the panel is fixed at 14px, so one size). Passes in Chromium, Firefox and WebKit (`--only block-jig`). Red before: shown by reverting the two changes (see the check lines in the report).
- Screenshots (Chromium, 1280px): `shots/jig-1280-chromium-before.png`, `shots/jig-1280-chromium-after.png`. The schematic's ends are now square cells with the glyph centred; the menu's text is 5px further in.

## Picks, not confirmed

- "Box model geometry" read as the schematic the jig draws (the dimensioned button), as well as its own controls.
- Menu rows H / 2 each side.
- Chrome left as it was (px-literal): the canvas tabs, the `.go` buttons, the sidebar demo's nav rows.

## Left

- The canvas tabs (px padding) and the `.go` buttons.
- Rule P5's wording ("a prefix one margin in") and R1 to R4's text say nothing of cells; no rule checks the cell.
- The schematic draws no empty end (H / 2) and no text-wider-than-a-square end.
- The test measures the menu row at 14px only.
