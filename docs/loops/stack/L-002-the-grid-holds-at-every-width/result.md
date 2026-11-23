# L-002 result: the grid holds at every width

Status: record.

The user's words: "and nothing seems to respect the grid system". Seen at 820px on `#/components/button`: the Settings table's Type, Default and Role fell between column lines, because its spans were shares of ten (the body beside a label) while a folded body is all twelve.

## Spans, per table kind, in both layouts

`SPANS` in `site/pages.mjs` (`{ beside, folded }`), twinned by `SPAN_TWIN` in `scripts/site-check.mjs`. Beside is a body of ten columns, folded a body of twelve. A column empty on every row is not drawn and its span goes to the last column, in both sets. Every folded span is 2 or more: at the narrowest grid (two sidebars, 32F + 32) a column of one is a twelfth of that less two insets, 30px at 14px text, too narrow for a word.

| table | beside | folded |
|---|---|---|
| settings | 2 1 1 1 5 | 3 2 2 2 3 |
| parts | 2 1 1 1 1 4 | 2 2 2 2 2 2 |
| events | 2 8 | 3 9 |
| states | 2 4 4 | 3 4 5 |
| a11y | 4 6 | 4 8 |
| keys | 3 7 | 4 8 |
| properties | 3 3 4 | 4 3 5 |
| rules | 2 8 | 2 10 |
| exports | 2 4 4 | 3 4 5 |
| regions | 2 1 7 | 3 2 7 |
| uses | 5 5 | 6 6 |
| constants | 3 2 5 | 4 2 6 |
| derived | 2 2 1 1 1 3 | 2 2 2 2 2 2 |
| index | 1 3 5 1 | 2 3 5 2 |
| index-lite, stories | 1 3 6 | 2 3 7 |
| news | 1 9 | 2 10 |
| readout | 4 4 2 | 4 4 4 |
| layers | 2 6 2 | 2 8 2 |

Specimens: 3 + 3 + 4 of ten beside. Folded, 4 + 4 + 4 of twelve while four columns are at least `--recipe-specimens-figure-min` (a sidebar), else one a row on all twelve.

## The switch

A container query on the part, `@container sheet-part (width < 72em)`: the label's fold (12F x 12 / 2) written as a width in the part's own text size. The part is an `inline-size` container (`container: sheet-part / inline-size`). The table headings' folded shares are in `sheet.css`; the specimens' folded rule is in `specimens.css` under the same query (it holds the figure's least width). `th[data-span-folded="N"]` is a share of twelve of the table; `data-span` stays the index recipe's share of ten. The em is the container's own text size; the sidebar's query does the same (`@container shell-app-sidebar (width < 8em)`).

**Limit.** It follows the label only while `--recipe-sheet-label-min`, `-columns` and `-label-span` are at their defaults. I tried no `var()` in the query (the spec does not allow one); the clamp technique cannot pick a pair of attribute-keyed numbers without a private name declared outside the block, which `check` refuses. The sheet's manifest says so.

## The narrow behaviour, and its width

One behaviour for every table: a table is a column grid while the box it is given is at least `--recipe-index-min-width` (two sidebars, 32F + 32: 340, 480, 736px at 10, 14, 22px text; the property already existed). Under it, it keeps that width and scrolls sideways in its body; its columns are the same shares of its own width, so its cells are no longer on the page's lines. Rows are never stacked. Stated in the index recipe's manifest. The check decides which it is from live values (the body's columns against the table's computed `min-inline-size`) and asserts the table is exactly that wide and its body scrolls. At 14px text that is a sheet under 470px, so at 380 and 410 viewports a table scrolls; at 600 and up it is a grid.

## What changed, besides the spans

- `sheet.css`: the part is a container; a list in a body has no indent or marker and a row gap (`--recipe-sheet-list-gap`; it sat 40px in, text at line + inset + 40); an index block's table is on the lines too (`block-index > table`, Home and Components were 5px in); a table directly in a story is shifted by `position: relative` instead of a negative margin, because Firefox read a percentage width on a negative-margin grid item as the grid area plus the margins (the read-out table 10px too wide, its Pixels column cut).
- `story.css`: `grid-template-columns: minmax(0, 1fr)`, so a table at its least width scrolls in the body instead of widening the story's one column.
- `site.css`: a story is a scope of its own text size (a tier), so `--grid-inset` there is 7px at 14px text, not 5: its tables and figures padded 2px too far (the "0.8 to 14px off" the review measured, with the span error). The page now hands the index and specimens recipes its own inset, table least width and figure least width (`--recipe-index-inset`, `--recipe-index-min-width`, `--recipe-specimens-inset`, `--recipe-specimens-figure-min` on `main#page > article`; the figure's least width also differs in a tier scope, so a story's lone figure went a whole line at 820) and an exhibit (`[data-specimen]`) resets them. `fitWalk` now reads the page's inset for a row on the page and the exhibit's own for a row inside one.
- Manifests: sheet (two properties, one example with a list and specimens, notes), specimens, index (narrow behaviour, `data-span-folded`), story. `site/CLAUDE.md`.
- `kit/test/recipe-sheet.test.js`: the one-query line now says "no media query, one container query"; a new test at 10, 14, 22px sets the table headings and a row of specimens at T, T + 40F, 2T (ten) and T - 1, 5T/6 (twelve) and a width where four columns are under a figure's least.

## What the check now measures (`gridWalk`, `scripts/site-check.mjs`)

Widths 380, 600, 768, 820, 1024, 1280, 1600, 2000 (`GRID_WIDTHS`); every page at 1280 and 2000, `GRID_PAGES` (Home, `/components`, button, tabs, the sheet recipe, the index block, the app shell, the control tokens, the three stories) at all eight. In three engines. Per part it walks every text-bearing block of the label and the body (a Range over the first glyph run, not the border box): label on line 1 + inset; a body block, a list item and a line of code on line 3 beside or line 1 folded, + inset; every th and td on the line its span says in that layout (colspans summed; end-aligned figures by their right edge); a figure's box on its columns (3, 3, 4 beside; 4 folded; the whole line when it does not fit), its caption and exhibit at line + `max(inset, 4px)` (the 4px is the focus ring's reach, which the inset is under at 10px text); a field's and the index search's box; an exhibit's own nested sheet is skipped, and so is a fixed or absolute first child of an exhibit (the toast). A table is a grid or scrolls (above). The headings' `data-span` and `data-span-folded` are compared with the twin. A part that measures nothing fails. Per page it prints how many elements it measured: 7,026 elements in 2,292 parts over 252 page views per engine (the old walk measured 0 of 3 children on a story).

## The red proofs

- **Today's tree, 820px `#/components/button`** (saved: `scratchpad/red-820-button.txt`): "a cell "Type" of settings (Type, folded) runs 173..247, not column lines 4..6 (210..333.33)", its text at 178, expected 215; Default at 252, expected 338.33; Role at 326, expected 461.67. The whole run: 16,226 off the grid, mostly the missing `data-span-folded`.
- **A cell's inline padding removed** (index.css): "a cell "Attribute" of settings (Attribute, beside) has its text at 224.98, expected 230".
- **A figure given 3px extra start padding** (specimens.css): "the specimen "10px" (beside, 3 columns) caption has its text at 232.98, expected 230", and the exhibit.
- **A span changed in the stylesheet, not in `SPANS`** (`data-span-folded="3"` read as four): at 820 "a cell "Attribute" of settings (Attribute, folded) runs 25..236.42, not column lines 1..4 (25..210)", and the Type, Default, Role cells.
- **A table passing the last column** (30px added to its width): "the settings table ends at 1254.98, past column 12 (1225)". It fails alone in the sense that its own sentence names column 12; the table box and the cells fail too, since they move with it.

Each was run on the live server in Chromium (`walk.mjs`, scratchpad), then restored; the three engines run the same function in `check`.

## What I saw (screenshots in `scratchpad/L-002-shots/`, Show grid on, dark)

`#/components/button` at the Settings table: **1340** (beside), **1024** and **820** (folded): every column head and cell starts one inset (5px) inside a drawn line, Attribute at 30 under the line at 25, Type, Default, Role and Note on the lines 4, 6, 8 and 10 at 820. **600**: the same, columns narrower; Type and Default hold "boolean" and "default" with little to spare. **410**: the table is at its least width and scrolls (the Note column is off-screen); its columns sit between the drawn lines, as the manifest says they will. `#/stories/every-length` in **Firefox at 1280**: the read-out table is box to box on the lines; Token at 230, Line at 630, Pixels end-aligned at 1220, no column cut.

## Found

- The field's label inside a story (`ui-field`, `Text size`, `14px`) starts 14px in from its box: the component pads its label to the control's text edge. The walk measures the field's box (on the line) and not its label. Not changed.
- The nested-scope inset: any recipe inside a tier scope (a story) pads by that scope's `--grid-inset`. The site now pins the page's; a page that uses the sheet and stories elsewhere must do the same, or the sheet recipe should hand it down (`check` refuses a styling rule that declares another recipe's public name).
- A recipe's reach case links only its own stylesheet, so a property the sheet owns for specimens could not be shown to restyle anything; the figure's least width stayed the specimens recipe's.
- Firefox: a percentage `inline-size` on a grid item with a negative margin resolves against the grid area plus the margins. Any other recipe that does it inside a grid has the same fault.
- Folded `parts` and `derived` tables are twelve narrow columns (2 each), so their prose column is two columns wide at 820; it holds, but reads as a thin column.
- The 10px text size was not walked (the walk runs at the site's size); the 4px figure pad at 10px is allowed in the code and was not seen.
- `docs/STATE.md` still says the label folds at 82F - 90 and "gutter of 2M" in places (the orchestrator folds it in).

## Not done

- The full `npm run check` (the orchestrator's). No Firefox or WebKit screenshots other than the one Firefox read-out.
- No change to `kit/core/specimens.js` or `kit/blocks/index`: the specimens script's `data-whole` was left as it was (it measured the live figure; the walk agrees with it at every width).
- The em in the container query is a literal 72 (see Limit).
