# L-001 result: gutterless grid with token padding

Status: record.

The user's decisions of 2026-11-23: "switch to gutterless columns with token padding" ("thats why we have a global tokens system"), and, during the build, "keep text flush with the rule ends" (relayed by the coordinator; it replaces the brief's "rules run the sheet's full width").

## What changed

- `tokens/grid`: new derived `--grid-inset` = `--grid-gutter` / 2 (M; line F - 9; 1, 5, 13px at F = 10, 14, 22). Rules rewritten: a column is a twelfth of the sheet's width, the grid has no gap, what is placed on it pads itself by the inset.
- **The page and the site (`site/site.css`).** The visible edge of everything is the page margin P (`--site-left`, `--site-right`, which keep their meaning: where text starts and ends, trigger reserve included). `main#page > article` takes `margin-inline: -inset`, so the twelve columns span P - inset to width - P + inset, and the first column's text lands on P. The bar has the same margin, pads its row by the inset, and its ink rule is a background from inset to inset (it was a border). "Show grid": no `column-gap`, a hairline of the edge role at each of the thirteen column lines (`border-inline-start` per span, an end line on the last), so the outer two lie one inset outside the text edge.
- **Sheet.** No `column-gap`. Label `span / columns` of the line, body the rest; the fold is `100% < label-min * columns / span` (72F at the defaults, was 72F + 5 gutters). Label and body pad by the inset (the body keeps its bleed and adds the inset to its start and end padding). The plain head pads the same. A full rule is the part's top-border room kept transparent, with the line drawn by a `::before` from inset to inset, so rules, text and the bar are flush at P and width - P. A `table[data-grid]` or `div.specimens`, directly in a body or directly in a story in it, takes `margin-inline: -inset` (and a table `inline-size: 100% + 2 inset`), so its box is on column lines and its cells and figures pad themselves. Property `--recipe-sheet-gutter` became `--recipe-sheet-inset`.
- **Index (`[data-grid]`).** The workaround is gone (table one gutter wider with a negative start margin, the first cell's shortened rule). `inline-size: 100%`; every cell, first and last included, pads the inset on both sides; the row rules are one line across, from the text of the first cell to the end of the last cell less the inset (first, last and only cells have a shorter background; the neighbours' are whole). `--recipe-index-gutter` became `--recipe-index-inset`.
- **Specimens.** No `column-gap`; spans are pure shares of ten (3/10, 3/10, 4/10, whole when folded or `data-whole`); a figure pads one surface padding above and below and `max(inset, 2px + 2px)` at its sides. The `data-joined` reach is gone: figures touch. A row's rule runs from one inset in at its first figure to one inset short at its last (`:first-child` / after a figure with no `data-joined`; no `data-joined` for the last). The script still writes `data-joined`. `--recipe-specimens-gutter` became `--recipe-specimens-inset`.
- Story, preview and the plain table recipe: read, nothing built on the gap, nothing changed.
- **Check (`scripts/site-check.mjs`).** `gridWalk` computes the lines as `left + k * width / 12` and asserts: label, body child, table cell and figure content text at a line + the live inset; a table's and a figure's box starts and ends on lines; a part's rule and the bar's rule run from the first column's text to the last column's end less the inset; the sheet's text edges equal the page padding measured from the viewport (this closes the hole that nothing held the page padding). `hierarchyWalk` and `fitWalk` follow the new rules and rows. One static line: no `gap` or `column-gap` with a gutter in sheet, index, specimens or `site.css`, and each of the three recipes reads `--grid-inset`, with a fixture proving it can fail.
- Tests: `recipe-sheet`, `recipe-specimens` and `tokens` use the new arithmetic (a twelfth of the width, content at line + inset, rule inset at both ends, fold at 72F). None deleted. The sheet's property test uses 480px so that sixths are exact.
- Manifests of grid, sheet, index and specimens, and `site/CLAUDE.md`, follow.

## Removed

The table workaround; `--recipe-sheet-gutter`, `--recipe-index-gutter`, `--recipe-specimens-gutter`; the `data-joined` rule across a gutter; every use of `--grid-gutter` in the recipes (the token stays, the site's reserve still reads it); the sheet's `border-top` colour.

## The two red proofs

1. The static line: `column-gap: var(--grid-gutter)` put on the sheet's parts. `check:static` failed: "FAIL site: the grid has no gap ... kit/recipes/sheet/sheet.css sets column-gap: var(--grid-gutter), a gutter on a grid that has none" (and the manifest line named the token). Restored.
2. `gridWalk`: the sheet's rule drawn across the outer insets (`left: 0; right: 0`) and one body cell given no inline padding, in one run of `--only site`. Chromium, Firefox and WebKit failed with "/ at 1280px: the rule above a part runs 25..1225, the first column's text starts at 30 and the last column's end less the inset is 1220" and "a cell "The system: the cons" of layers has its text at 424.98, no column line + 5"; the hierarchy line named "a part's rule runs 25..1225, not from ... (30..1220)". Restored; the lines pass.

## What I saw (screenshots in the scratchpad, `L-001-shots/`)

At 1340 dark and 1340 light (Home), 820 and 410 dark, with Show grid on: the label, the body text, the table's cells, the specimens' captions and the code start one inset (5px at 14px text) inside a drawn column line; the outer hairlines lie 5px outside the text edge and every rule (bar, head, parts, table rows, code rule) starts and ends on the text. At 820 and 410 the parts fold (label above body), the text is at the page margin and the figures stack one to a row. One thing seen wrong and fixed: Home's story specimens (inside a `section.story`) were still inset twice (caption 10px in); the sheet's rule now reaches the story's own tables and specimens.

## Found (outside this layer)

- `gridWalk` skips `section`, `div`, `ul`, `ol` in a body, so a story's specimens and tables are not held (the check passed with them wrong); widen it in another layer.
- At 10px text the inset is 1px, under a focus ring's reach (4px): the specimens pad `max(inset, 4px)`, so their text there is 3px off a column line + inset; the grid walk runs at the site's size only.
- Computed `background-size` with a `calc()` is not resolved to px, so the check reads what a rule cuts off 100% by a pattern (`calc(100% - Npx)`); a part's rule is a pseudo-element for that reason.
- `docs/STATE.md` says "gutter of 2M" in places and the 82F - 90 fold; the orchestrator folds it in. The published hashes are stale (three `stale` lines).
- The coordinator's "pure fractions" label basis measures 1/64px under at some widths (`calc(100% / 6)` snaps down); `TOL` covers it.

## Not done

The full `npm run check` (the orchestrator's). No look in Firefox or WebKit by eye. Row previews, the modal index and the jig were not looked at.
