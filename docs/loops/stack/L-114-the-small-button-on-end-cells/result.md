# L-114: The small button on end cells

Status: record.

Asked: "Small button: Build sm on cells" (D89).

## Built

- `ui-button size="sm"` uses the md layout at its own height, one slot (`--nested-height`, S = 2F − 8: 12, 20, 36px). The cell is S − 2B and an empty end S / 2 − B, so a label starts S / 2 in (6, 10, 18px), or S − B beside an icon. It has no padding and no gap. An end icon fills its cell with its glyph on S / 2. One icon alone is a square. A badge, key or avatar is centred on the line, and a focused sm button is raised over a neighbour with an end icon, as at md.
- New properties: `--button-sm-cell-width` and `--button-sm-end-width`.
- Removed, breaking for a page (name each in the next news entry): `--button-sm-padding-inline`, `--button-sm-gap`, `--button-sm-icon-padding-inline`, `--button-sm-icon-box-size`. The manifest's token list drops `--gutter` and `--margin`.
- Sentences made true: the CSS header, the `button.js` header, the manifest's `size` notes, both states' `means`, the `--button-sm-height` note and the layout line.
- Tests: `ui-button: … size sm lays out its ends as cells of one slot, in ltr and rtl` (height, label start and end, glyph on S / 2, icon cell, width of a text-only button, at 10, 14 and 22px); `ui-toggle-group: … a group of size sm buttons …`; and a line in the input's nested-button test (label S / 2 in from each edge).
- Screenshots in `shots/` (Chromium and Firefox, 10, 14 and 22px): sm buttons of three variants, an icon button, one inside an input and a toggle group; read, nothing out of place.

## Picks not confirmed

- The sm layout is md's at S, not a new rule: empty end S / 2 − B. A text-only sm button is therefore wider by about S − 2M (10 to 20px at 14px) than the padded one. The nested "Copy" in an input is 10px wider at 14px.
- The nested button in an input keeps its margins (M each side) and its icon-button cell rules unchanged.
- The four removed properties are not aliased.

## Left

- `kit/components/icon/icon.manifest.ts` still names `--button-sm-icon-box-size` in the note on `--icon-box-size` (outside this scope); `docs/model.md` "End cells" still says "button md" only.
- Not run: WebKit (screen locked). Other sm buttons (the composer, the block-index Preview button, the jig) were not looked at; their tests are outside this scope.
- The 22px screenshot row wraps in the 900px frame; no layout fault.
