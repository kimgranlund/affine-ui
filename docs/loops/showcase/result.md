# showcase: result

Status: built, partly. A first builder was cut off mid-work; a second finished it. What is below is what the tree holds.

## Decisions of the user, 2026-11-23 (decisions, not picks)

- A twelve-column grid. Columns are equal and fluid: the viewport's width less the page margin each side, a gutter of 2M between. Fixed in F: type, leading, the page margin, the gutter, the measure (44F), part padding, the 1px rule. A column's width is the one length not a line in F, never rounded. `tokens/grid/` holds `--grid-columns: 12` (the user's input) and `--grid-gutter` (2M); no column or page-width token.
- A label on two columns where it sits beside its body, the body on ten. Specimens of 10, 14 and 22px on 3 + 3 + 4. Tables on the ten body columns at most. Part labels in mono capitals. Nothing folded behind a disclosure on a component sheet.

## Built

- **Tokens.** `tokens/grid/` (CSS, manifest, registry line), the first builder's; notes filled in the other groups' manifests.
- **index recipe.** `table.index[data-grid]`: fixed layout, each heading `data-span` (of `--recipe-index-columns`, 10); the table is one gutter wider than the ten columns and starts one gutter before them, so a cell's text begins and ends on column lines and the table's rules end at column 12 (the rule under a cell is a background, so the first cell's starts at the text). `span[data-part=text]` keeps prose to one measure. No hover fill on a row without a link (already so).
- **sheet recipe.** Label on the body's first line (`--recipe-sheet-label-line-height`), an ink rule under the head (`--recipe-sheet-head-rule-color`), `table[data-grid]` exempt from the body's max-content rule.
- **story recipe.** `data-ruled`: code between two line-colour rules, no box, bench or corner, wrapping; no accent rule at a formula.
- **specimens recipe.** `data-wide`: a specimen takes the whole line.
- **block-index.** The row's link is found anywhere in the row (it was the first cell), so a sheet-number column can come first.
- **Site.** Every page on the grid; the bar (wordmark, tabs between hairlines, the current one `aria-current="page"` and underlined in ink, version in mono) sharing the sheet's edges; sheet numbers (H, T, C, R, B, A, N); component sheets: head, Use, Specimens, Markup, Do and do not (counter-examples as pairs), Examples, Settings, Events, Accessibility, Keys (Key / Does), Parts, States, Properties, Rules, Behaviour; token sheets lead with the derived table (name, line, 10 / 14 / 22, formula); block and app-shell sheets show a live specimen (except `NOT_LIVE`) and its markup; layer indexes for components, recipes, blocks, tokens, stories; Home: head, THE RULE, LAYERS (a table), START (the files block), NEW, INDEX; three stories (`every-length` with a live slider, `manifest`, `start`); "Show grid" in the panel (stored); an empty column is not drawn and an empty cell prints an en dash; the wording pass (no backticks, "Who writes it", "Its children", events with detail as a code line, no Kind column or boxed tags).
- **Tiers on the site.** Brand on Home's head body, Content on a story's parts, Product elsewhere.
- **Fixed from the first builder.** The derived-figure probe read column `3 + i`; the columns are `2 + i` (the check was red on every token sheet).

## Check lines, each proven red once

All in `scripts/site-check.mjs`; the grid line is `gridWalk`, run per engine at 1280 and 2000px on all 92 pages (also driven by hand for all three engines, 22px text too).

- *Starts on a column line* (label, body, figure, table heading): cell padding made 3px too wide, rebuilt: "Attribute column of settings starts at 243.33, no column line", and the Type and Default columns after it. Restored: no line.
- *Bar and parts share the sheet's edges*: bar margin +4px: "the bar runs 42..1242, the sheet 38..1242". Restored.
- *No table passes column 12*: table 40px too wide: the columns start off their lines (the end test shares the line). Restored. The end rule itself was not mutated alone.
- *A specimen that scrolls its box is `data-wide`*: the calendar removed from `WIDE`: "a specimen (22px) scrolls its box (474 in 395)". Restored.
- *Empty note fails*: the grid group's note emptied: "every token constant says why it is what it is" FAIL. Restored.
- *Backtick*: `rich` made to leave its backticks: "a backtick is printed" on Home and a component sheet. Restored.
- Fixtures in `siteProblems` were updated (the Layers fixture now breaks the Layers table; the code-sample fixture counts three).
- Tolerance in the grid line is 1/16px, not 1/64: a column edge sums up to five widths each snapped to 1/64 (measured 0.02 to 0.05 off in Chromium).

## Picks

- The lede is the user's, unchanged (`site/copy.mjs`). Layer sentences are written for this site, each true of this tree. Letters: H Home, T tokens, C components, R recipes, B blocks, A app shells, N stories.
- News: 0.32.0 (D35, in `docs/decisions.md`), 0.30.0 (D26, in `docs/decisions.md`), 0.31.0 from git history only, as the first builder found (package.json at commit 9cb9a04); I did not read git (the sandbox refuses it), so 0.31.0 stands on the first builder's word.
- The bar at 380px wraps its tabs onto lines, the wordmark and version stay whole; no sideways scroll (held by the check).
- Home's index takes the ten columns, so it keeps no room for a row preview (it was 9H beside the rows); a preview opens over a row there. The room check now covers the modal only.
- `body { margin: 0 }` in `site.css`: the 8px body margin shifted the sheet off the page margin (the published frame already zeroes it).
- Table column spans: name 2; type, default, role 1 each; note the rest; in `SPANS`. A column empty on every row is dropped and its span goes to the last column.
- `NOT_LIVE`: `block-jig` (looks parts up by id in the document) and `block-trigger` (the site already has one) stay code.
- `WIDE` (22px specimens that do not fit four columns at 1280): calendar, otp, tabs, recipes table, index, preview; and the index recipe's and preview recipe's 14px examples.
- Tiers sit on the head's body and the story's parts, not the article: a tiered article's label folds (12F grows) and the columns stop being two.
- The sheet's label-min stays 12F (its tests hold it): at 22px text a label folds above its body at 1280px.

## Not done

- Home's INDEX is one table in sheet order, not grouped under layer headings.
- Specimens keep a rule per specimen with the gutter open, not one shared rule per row.
- No "Colour by role" or "Three tiers" story. No free-column placement of specimen beside Use at 1280 and up. No Copy button on code (it is selectable, focusable and named).
- The trigger's default place is the bottom-right of the viewport, not changed; it can sit over a table's last column.
- The kicker / head type roles were not re-measured; the tier effect on Home's head is slight.
- Rules between table rows are inside the cell box as a background; `data-grid` tables have no hover rule change beyond the existing tint, which overhangs one gutter at the start.
- Recorded as found: at F = 10 the gutter 2M is 2px while the row gap has a 4px floor.
- Behind main's `serve.mjs`: this lane redirects `/` to `/demo/`; the site is at `/site/dist/site.html`.

## Seen in the screenshots (Chromium, `scratchpad/showcase-shots/`)

Component and token sheets read on one grid; tables line up sheet to sheet; the bar and rules share edges; code is ruled, not boxed. Still wrong or unlooked at: Home's 10px specimen is tiny by design; the events sentence of `beforechange` repeats its detail (the manifest's own prose); the specimen rule is per specimen; engines other than Chromium were driven by the grid check, not looked at.
