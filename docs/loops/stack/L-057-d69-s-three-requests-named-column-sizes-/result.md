# L-057: result

Status: record.

D69's three open requests for the site, built: named column sizes, a view of the raw primitives, and interaction rows in Size by state. Not committed by the builder.

## What changed

1. **Column modes** (`table-spans`, the user's "hug", "fill", "wide", "wider", "widest" etc.). A table is declared by modes (`SIZES_OF` in `site/pages.mjs`), resolved to whole columns by `spansOf` against `MODES`; `SPANS` is derived from them. Each mode, beside (of ten) / folded (of twelve):
   - `hug` 1 / 2: a figure or one short word (the folded floor lifts it to two);
   - `wide` 2 / 2: a short value in code;
   - `name` 2 / 3: a name in code that needs one more column folded at the narrowest grid;
   - `wider` 3 / 3: an index's name (block-index's list is these three columns);
   - `token` 3 / 4: a token's name;
   - `widest` 4 / 4;
   - `fill`: what the others leave, shared evenly, the columns over going one each to the last fills.
   A column that takes a dropped column's spans reads `fill`, since it now holds what the others leave. Without that, a Read by table with no blocks column had Patterns marked `name` with 4 / 6. Both derivations and the heading line hold this.
   A table must have a fill; a fill under one column beside or two folded throws (so no folded column is under two, and the sums are always ten and twelve). A dropped column still gives its spans to the last column. Each heading now carries `data-size` (its mode) beside `data-span` and `data-span-folded`; the index pattern and `site.css` are untouched (they read the spans).
   Every table's spans are as before except two: `pairs` folded 6 + 6 is now 4 + 8 (widest, fill), and `rule-levels` folded 2, 4, 4, 2 is now 2, 4, 2, 4 (hug, widest, wide, fill).
   Check: `SIZE_TWIN`, `MODE_TWIN` and `spansTwin` in `scripts/site-check.mjs` are a second derivation (the walk's `SPAN_TWIN` is now derived from them); a new static line holds every heading's mode and spans, and a fixture line holds that both resolvers refuse no fill, a fill folded under two and an unknown mode, agree on a split fill, and that the heading line catches another mode and another span.
2. **The raw primitives** (`read-by-part`, "a tab or some other way of showing the raw primitives"). A part, "Primitives", at the end of every token sheet whose group has a primitive layer, its lede the layer's `what`:
   - geometry and type groups (nine of ten; motion has no primitive layer): each token the group's guidance puts in the primitive layer, in sheet order, its raw value and Feeds, every derived token of any group whose formula reads it (a blank Feeds is a primitive no formula reads). A derived primitive's formula the Derived table already printed is blank here (the sheet prints a sentence once; the type group's `--s-sm`, `--s-md`, `--s-lg`).
   - Colour, whose primitive layer is no token of its manifest: the 31 source families of `tokens/color/source/radix/`, three rows each (1 to 12, a1 to a12, 050 to 950), each step a `span.badge` swatch drawn by its raw source value (`light-dark(light, dark)` or the tonal value) inline, 93 rows and 1,333 swatches. `siteData()` now carries `palettes` (`colorSource()`).
   Check: `expected()` derives the rows, the lede and every swatch value a second time; fixtures: a primitive row dropped, the part cut, a swatch drawn by another value.
3. **Interaction rows** (`matrix-rows`, "Also show hover, press and focus, or one row per variant"). Each control of Size by state now has, after its attribute states, a row per other value of a `variant` setting (only `ui-button`: default, quiet; primary is the example's, the base row), then three rows, hover, press and focus, of the base markup at 10, 14 and 22px, each figure marked `data-operate`. A static page cannot hold 27 hovers or focuses, so these rows are live specimens to operate; at rest they draw as the base row does, and the How part says so and how to see each. The matrix is 147 specimens (was 60). Membership is unchanged (decided by attribute states).
   Check: the twin (`matrixOf`) derives the variant and interaction rows, and a page rule holds each specimen's `data-operate`; fixtures: an interaction row unmarked, a variant row dropped. A browser line in three engines drives every marked specimen at 1280px: from the opposite state, a trusted mouse move (`:hover`), a press (`:active`, then released away and Escape) or a Tab from its caption (Alt+Tab in WebKit; `:focus-visible` inside the control); the pointer must be over the control and its box must not move.

The sheet's `once()` now also knows each formula the Derived table prints, on both sides. Its only removals on the token sheets are the three type formulas, plus one motion rule sentence as before.

Red first: the interaction line failed in Chromium and Firefox with a temporary `site.css` rule that hid the marked specimens ("hover, 10px: not :hover after a trusted move | … over something else"); the rule is removed. The mode lines failed on the build before the generator changed (`check:static`, two FAIL); the primitive and matrix twins failed against the old built file (no primitives tables, no Primitives part, 0 of 1,333 swatches, 60 specimens of 147).

## Check

- Final tree: `npm run build` exit 0; `npm run check:static` all checks passed (393 passes, no `skip`).
- `npm run check` exit 1, 4,891 passes, one FAIL: "webkit: the screen is unlocked, so its test mouse lands where it is sent", because "the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run". Chromium had 2,248 passes and Firefox 2,247, one more in Chromium as designed. WebKit had 0, so the three-engine condition is not met.
- An earlier full run failed Firefox's interaction line on the text controls ("press, 10px: not :active after a trusted press"). Firefox sets no `:active` on editable content, so a press into a text part now counts when that part takes focus. For `ui-input`, `ui-number` and `ui-textarea`, the press row's proof is therefore focus.
- `stale`: the site, demo and jig pages and the Runs board ("3 rows behind the records"). The demo, jig and board lines were there before this layer.

## Picks, not confirmed

- The mode names past the user's five (`name`, `token`) and every mode's two widths; `wide` is 2 in both layouts rather than one more folded, so `parts` and `derived` keep their spans.
- The two tables whose folded spans moved (`pairs`, `rule-levels`).
- Primitives as a part at the end of each token sheet, not a tab or a sheet of its own; the column name Feeds and its reading (derived tokens only, not kit stylesheets, which Read by lists).
- Colour's primitives as swatches with their raw value inline, not through `tokens/tokens.palettes.css` (the site does not link it); the step label is ink on every swatch, so on the darkest steps (11, 12, a11, a12, 800 to 950) it can hardly be read (D74: nothing measures contrast).
- Variant rows only for a setting named `variant`; the default value written by removing the attribute.
- Three interaction rows (one per state), not one combined row; the driven line at 1280px only.

## Now false in docs/STATE.md

- "The site … A component sheet …": the token sheets now end with a Primitives part.
- The matrix: "60 live specimens" is now 147, with variant and interaction rows; "No stable manifest has `drive` on a state …" stands.
- `site/CLAUDE.md` is updated for the modes, the Primitives part and the matrix rows.

## Not done

- No tab: the primitives are a part (the brief allowed a part).
- Screenshots in Chromium only (1280 and 400px), saved in `shots/`.
