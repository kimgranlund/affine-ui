# L-003 result: page padding steps with the width

Status: record.

The user's words, in order, 2026-11-23: "the grid system also needs to adjust page padding at breakpoints"; "reduce page padding"; "use 20px" (the slot S on all four sides of `main`, no side strip for the trigger); "be consistent with how padding is done in main and header"; "no negative margins tricks". The amounts (slot regular, gutter compact) are the orchestrator's reading of those words.

## Tokens and the switch

- `tokens/grid`: `--grid-margin-regular` = `--slot` (S, 2F - 8: 12, 20, 36px at F = 10, 14, 22) and `--grid-margin-compact` = `max(--grid-gutter, --slot / 2)` (2F - 18 floored at F - 4: 6, 10, 26px). Neither reads `--tier`. Manifest, css and a test (`kit/test/tokens.test.js`, "the page padding steps", also inside `tier-content` and `tier-brand`) together.
- The switch is a container query on the root, `@container site-page (width < 72em)`, the sheet's own literal (`sheet.css`: `sheet-part`, 72em), so one number in two places. The em is the root's text size. It differs from the sheet's by the page's padding: the sheet folds at a part under 72F, the page goes compact at a viewport under 72F, so between 72F and 72F + 6F - 34 (50px at 14px text) the sheet is folded with the regular padding. The sheet's limit stands (it follows the label's defaults only).
- `site/site.css`: `body { --site-margin ... }` (the rules sit on the body: a query styles what is inside its container), `--site-left` and `--site-right` stay as aliases of it (the grid overlay and the check read them).
- One padding for both: `shell-app > :is(header, main) { padding-inline: calc(var(--site-margin) - var(--grid-inset)) }` (15px regular, 5px compact at 14px text): the columns start one inset before the text edge, the text lands on the page padding. Main's block padding is `--site-margin` (10px top at compact, 20px regular). The header's block padding is zero, the one difference: its height is the shell's token and the bar fills it. No negative margin in `site.css` after this layer except one that was not the page's (below). `main#page > article` and `.site-bar` lost their `margin-inline`.
- The trigger's strip is gone: `--site-reserve`, the `max(padding, reserve)` rules and the header's top reserve were removed. Where the trigger rests on the bottom edge (`data-rest~="bottom"`) `main`'s block-end padding is the margin + one control + one gutter (50px at 14px text compact, 60 regular); on the top edge the same at the head.

## The tiers and Q1

No tier reached the page's edge on the site: `--site-left` was read on the root, tier 1. Measured on the live page before the change, at 380 and 410px, every route: left 30px, right 60px (the trigger's reserve, `max(30, 60)`), the same at all three tiers since the page never sets one on the root. The brief's 45px is H times the Content tier: what a tier scope would give if the page read `--page-margin` inside one (30 x 1.5 = 45; Brand 60). Now the edge is 10px at 380 and 410px at every tier (compact) and 20px at 1280. A check puts `tier-content` on the body and asserts the compact padding does not move.

## The trigger's reserve (user's question)

The strip added to the right side's padding `max(30, 60) - 30` = 30px at 380, 820 and 1340px at 14px text (7.9%, 3.7%, 2.2% of the width; the left padding stayed 30). It was one control + a gutter - the margin, and is what the user was seeing as 60px against 30. At 22px text it was 120px of 380.

## The bar, compact

Wordmark and version on the first line, the tabs one line below that scrolls in itself (`overflow-x: auto`, no scrollbar, no wrap so no hairline at a line's end), the current tab centred by `site.js` on load and route change (the nav's own scroll, not the page's). A link's focus ring is inside its box (offset -2px) so the scroller does not clip it. Still a `nav` landmark, one Tab stop a link. Regular: unchanged. Measured 63px high (two lines) at 320, 380 and 410; the document does not scroll sideways at any of them.

## Picks (not the user's numbers)

Regular = S and compact = 2M, from the user's "use 20px" and "reduce page padding"; the floor at half a slot (compact is 6px at 10px text, not 2px, under a 2px focus ring's reach); the switch at 72em, the sheet's; names `--grid-margin-regular` and `--grid-margin-compact` ("margin" as the page's margin is H; they sit with the grid's gutter and inset); the foot room (margin + control + gutter); the tabs' centring; `--site-left` and `--site-right` kept as aliases; the bar's header block padding zero.

## The check (`scripts/site-check.mjs`)

`GRID_WIDTHS` gained 320. `gridWalk`, per page and width: `main`'s left, right and top padding plus the inset equal the live step (the slot from 72F up, else the gutter floored at half a slot); `--site-left` and `--site-right` equal it; the header's `padding-inline` equals the main's and the step less the inset; the bar's first item starts on the page padding; compact: wordmark and version on one line at the edge, the tabs one line below, nothing but the tab row scrolls, the page does not scroll sideways, the current tab is in the row; and a compact page under `tier-content` on the body keeps its padding. `restWalk` now tries the three bottom places at the foot of the page and the three top places at its head (it tried all eight, the side ones at both ends, against a strip that is gone); a side place floats over content.

Red proofs (live server, Chromium, the walk run by hand across 320 to 1280px; each restored): header `padding-inline: 0` failed with "the header's inline padding is 0px / 0px, the main's 5px / 5px" and "the bar runs 0..380, the sheet 5..375"; compact `calc(var(--tier) * ...)` failed with "under a content tier the compact padding is 10px + the inset, not 10px: a tier multiplies the page's edge"; the strip restored (`--site-right: max(margin, 60px)`) failed with "--site-left and --site-right are 10 and 60px, the compact step is 10px" at 380 and the same at 1280 ("20 and 60px"). On the old tree 410px would have failed at left 30, right 60, not 45.

## What I saw (screenshots in the scratchpad, `L-003-shots/`, Show grid on)

320, 380, 410 dark on `#/tokens`, `#/`, `#/components/button`; 1280 light on `#/tokens`. The padding is the compact value (text 10px from the edge); the bar is two lines, wordmark left and version right on the first, the tabs on the second with the current one underlined and in view, a hairline between tabs and none at an end; the trigger floats at bottom-right over the page edge with room below the last row. Nothing is clipped or wrapped badly in what I read. At 1280 the bar is one line, the text 20px from the edge, outer grid lines 5px outside. Not seen: Firefox or WebKit by eye.

## Found

- `dialog.site-everything > block-index` still has `margin: calc(-1 * var(--margin))` (it gives back the focus ring's room); not the page's, left.
- Recipes still hold negative margins for the next layer: the sheet's table and specimens (`margin-inline: -inset`, `kit/recipes/sheet/sheet.css`), the body's start bleed, the story's table shift, the index. Removing the article's margin broke none of them (the walk passes at nine widths).
- `h1[tabindex="-1"]` at 1280 shows "Tokens" with its last letter touching the box edge (fit-content width); not checked whether it is clipped; not this layer.
- The full `npm run check` was not run (the orchestrator's); `--only site,tokens,recipe-sheet` exit 0 with no FAIL, three engines. Three pages are `stale` as expected.
- The static vocabulary line reports counts moved (`docs/vocabulary.json`), not from this layer.

## Not done

The full check; screenshots in Firefox and WebKit; a `docs/STATE.md` update (orchestrator); Q1 is not answered, only given figures.
