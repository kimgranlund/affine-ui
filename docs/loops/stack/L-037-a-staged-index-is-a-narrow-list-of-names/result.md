# L-037: a staged index is a narrow list of names beside a wide stage (D72, its first point)

Status: record.

Built by a builder in the main checkout, uncommitted. It finishes what L-036 left: the list is a narrow column of names and the stage takes the rest of the width, as in the user's picture.

## The contract

- **The tracks** (`kit/blocks/index/index.css`). The stage's track is the rest of the block past the list: `clamp(0px, min(100% − L − Smin, L − Lmin) × 99999, 100% − L)`, where L is `--block-index-list-width`, Lmin `--block-index-list-min` and Smin `--block-index-stage-min` (9H). The list's track is `minmax(0, 1fr)`, so it is L while staged and the whole block otherwise. The clamp reads only the container width, never the `staged` state, so the state cannot feed back into the track. `--block-index-stage-width` is gone.
- **The kit's defaults.** The list is a sidebar wide: `var(--shell-sidebar-width, 17em)`, which is 16F + 16. The list has no least width (`0px`): a list that is a length needs none. A page whose list is a share of its width names one.
- **The examples.** The manifest's "narrow" example is now 30em wide: at 40em, 640px less a 272px list leaves 368px, which holds 9H (342px), so it was staged. A new example, "a list under its least width: no stage", sets `--block-index-list-min: 20em`, so the reach lines see the least list bite.
- **Staged, the list is a column of names.** Each row draws only its first cell, and so does the head. Every other cell is `display: none`. The table drops the index pattern's least width (`min-inline-size: 0`). The item cell must now be the first: the manifest's "or one after a sheet-number column" is gone, and no page writes a sheet-number column.
- **The staged table's layout is `auto`.** WebKit keeps a fixed layout's column widths from before the cells were hidden, which left the name cell at 72px in a 240px list. It also reads a width from a head cell that is `display: none`, which ran the group headings 104px onto the stage on the site. An auto layout counts only the cells drawn. Three narrower guards written before it, all now deleted, were each mutated alone and stayed green in three engines (K1 to K3 below): `inline-size: 0` on a hidden cell, `inline-size: 100%` on the name heading, and `site.css`'s Status widths applied only while not staged. So nothing in `site.css` changed but the two properties and the moved rule.
- **When the state is read.** The block's ResizeObserver now watches the stage as well as the block. A property, or the text size, can flip the clamp without resizing the block, and in Chromium and WebKit the state then went stale.
- **The filter** walks text nodes, so it still matches the text of cells that are not drawn. A test proves it with "second".
- **The stage** shows the current row, whether hovered, pressed or focused.
  - **Caption.** The caption is a `div[data-part=caption]` holding a `p` for each of the row's other cells that has text, in cell order. Each `p` copies the cell's content, with the `data-part` marks dropped.
  - **Card.** Under the caption is the card, a `div[data-part=card]` holding the template's clone.
  - **What a row shows.** A row with no template shows its caption alone. A row with neither a template nor a caption shows nothing.
  - **Opening and keeping.** The stage still starts empty and keeps the last row shown.
- **One copy of each sentence is read, once.** The cells that are not drawn leave the accessibility tree with `display: none`. Their copy is on the stage, for the row shown, after the table in DOM order, which is the same order Tab already follows into the preview. No `aria-describedby` ties the row to it: see "Left".
- **Floating** is unchanged. With no stage, the table draws every column and only a row with a template opens. It floats the template's clone alone, with no caption, as L-036 built it.
- **The card is centred** in the stage.
  - **Width.** The preview is `max-content` wide, at least `min(stage-min, stage − 2 × padding)` and at most `stage − 2 × padding`. The stage's grid column is now `minmax(0, 1fr)`: with an `auto` column, a wide specimen grew the stage's grid area, so the `100%` cap read the specimen's own width.
  - **Sticky.** It stays sticky as in L-036. The whole group (caption and card) is the sticky box, so the two never part.
- **The preview pattern** (`kit/patterns/preview`) has two new optional parts, `caption` and `card`.
  - **With either part,** `div.preview` is a bare group: no edge, padding or ground of its own. The caption sits over the card, one gap apart, and the card takes the look.
  - **The caption adds no width** (`contain: inline-size`). The group is therefore as wide as the card's content wants.
  - **The caption's roles.** The first line is muted at the text's size. The other lines are muted at the label size, with the label's line height. They are not quiet: the colour manifest's `avoid` for quiet names "prose that is read, or a value", and a status is a value, while muted's `use` names "a table's secondary column". A first build had quiet; it was changed before the final check.
  - **New properties:** `--pattern-preview-caption-fg`, `--pattern-preview-caption-note-fg`, `--pattern-preview-caption-note-font-size` and `--pattern-preview-caption-note-line-height`.
  - **A new example,** "a caption over a card", for the reach lines.
  - **Why the parts sit inside the preview.** The block may not wrap the author's preview, and two sticky siblings (a caption beside the card) would part at the view's bottom.
- **The row fill now holds on a grid table.** The fill on the row that is open or focused lost to the grid table's first and last cell rule, `table.index[data-grid] :is(th, td):is(:first-child, :last-child)` at specificity 0,3,2. That rule's `background` shorthand resets the colour. So in L-036, on the site, a row filled only while the pointer was over it (the pattern's hover rule), and the row of a preview opened by a key, or kept after the pointer left, was not filled. The kit's tests never used a grid table. The rule now ends in `:nth-child(n)`, which raises its specificity and matches every cell.
- **The sheet** (`kit/patterns/sheet`). The rule that lets the stage stick moved here from `site.css`: a body that holds a `block-index:state(staged)` has `overflow: visible`. The pattern already names `block-index` in two selectors, and `kit/patterns/CLAUDE.md` forbids only a component from using a pattern, so a pattern naming a block is allowed. There is a test of its own and a note in the manifest.
- **`kit/core/popup.js`.** A comment only. The header now names two ways a popup's CSS can carry its place: an area (popover, tooltip, menu), or `anchor()` insets alone with `inset: auto` first, which is the preview's way. It says never to use both on one popup.
- **The site** (`site/site.css`) sets `--block-index-list-width: calc(3 * var(--site-column))` and `--block-index-list-min: var(--shell-sidebar-width)`. The rule moved to the sheet is gone from here. `site/pages.mjs` did not change.

## Widths, decided

The list is the Name column's three page columns: three of the sheet's twelve, and in the modal three of the index's ten. The stage is the rest of the body: seven of ten beside a label, nine of twelve folded, seven of ten in the modal. It is staged where the three columns hold a sidebar (240px at 14px text) and the rest holds 9H.

Measured in Chromium at 14px text:

| Where | List | Stage |
|---|---|---|
| Home or Components at 1280px | 313px | 729px |
| Home at 2000px | 493px | 1149px |
| The modal at 1280px | 348px | 812px |
| A layer page at 768px | not staged: three columns are about 190px, under a sidebar | none; every column is drawn and the preview floats |
| 380px | not staged | none |

The least list (a sidebar) is this layer's pick. Without it, at 380px nine of twelve columns hold 9H by a few pixels: the block would stage with a list about 90px wide, and at 768px with a list about 190px wide. The kit default has no least (`0px`), since its list is a length. A sheet is staged from about 960px wide at 14px text (L-036's three-column stage needed 1080).

## Picks, not confirmed

- The least list on the site is a sidebar, `--shell-sidebar-width`; the kit default list is a sidebar, with no least.
- The stage shows a caption of the row's other cells: the sentence muted at the text's size, the status muted at the label size (the label size is the pick; the role follows the colour manifest).
- The parts `caption` and `card` belong to the preview pattern, and the block fills the preview with both.
- The caption is outside the card and over it, not inside the card as in the picture.
- The cells that are not drawn leave the accessibility tree, and the stage is the copy. Nothing sets `aria-describedby`.
- The item cell is the first cell of its row.
- On a stage the card is `max-content` between its bounds. On Home that is the specimen's own width, often 9H, so the card is still small in a wide stage.
- The sheet pattern names `block-index:state(staged)`.

## Tests and red proofs

Kit tests (`kit/test/block-index.test.js`, `kit/test/pattern-preview.test.js`):

- **New: "the list is a column of names".** It runs on a grid table with `data-span` headings and a group heading across all three columns.
  - The head and each row draw their first cell only.
  - The table is a sidebar wide, not its pattern's two sidebars. The name cell and the group heading are the list's whole width.
  - "second", the text of a cell that is not drawn, still finds its row.
  - With `--block-index-list-min` above the list there is no stage, though the rest holds 9H.
  - At 300px every column is drawn again.
- **New: "the current row shows its other cells as a caption over its card".**
  - The caption copies the row's cells, keeping their `code` and dropping their `data-part`, and sits over the card.
  - The sentence is muted at the text's size and the status muted at the label size.
  - A row with a sentence and no template shows its caption alone, with its row filled.
  - A row with neither empties the stage.
  - Floating, a caption-only row opens nothing, and a row with a template floats the template alone.
- **New: "the card is as wide as its specimen wants".** A short specimen gives 9H. A 400px one gives 400px plus the card's edge and padding. A 2000px one gives the stage less its padding, centred.
- **New: "a sheet body that holds a staged index does not scroll".** That body is `visible`, and the other is `auto`.
- **New, in the preview pattern: "a bare group".** The group has no edge, padding or ground. The card has the grid inset, bench, edge and surface radius. There is one gap between the caption and the card. The group is `max-content` from the card and not from a long caption. The caption's roles, sizes and line height are checked.
- **Changed:** the stage test (the stage is the block less a sidebar; the list is a sidebar wide; the caption is the figure cell; the card's ground is read on the card), the fixture's note, and `open()`, which now reads the card's text on a stage.

Site (`scripts/site-check.mjs`):

- **The walk.** An index in `block-index` is expected to be staged exactly where its Name column's columns hold a sidebar and the body's other columns hold 9H. This is a second derivation, and the walk fails when `:state(staged)` disagrees with it.
  - Staged, the Name column takes its three columns and every other column 0. The table must run from the body's first column line to the end of the third, and no cell after the name may be drawn. The stage must run from there to the body's last column line.
  - Not staged, the table spans the whole body as before. L-036's `reachCols` is gone.
- **"row previews on the stage and floating"** at 1280, 1600 and 2000px on Home, Components and the modal:
  - The stage starts three columns after the list's start and ends at the sheet's end (in the modal, at the index's content end).
  - The list starts on a column line and draws no cell after the names.
  - The stage's caption equals the row's other cells, over a card.
  - The press now lands on the name cell's far end, since the second cell is no longer drawn.
- **"a stage beside the rows"**: only its message changed.

Red first, by mutation, each run in Chromium, Firefox and WebKit, then restored:

| Mutation | Turned red, in Chromium, Firefox and WebKit unless named |
|---|---|
| M1 staged cells drawn (the `display: none` dropped) | "the list is a column of names" |
| M2 no caption (`#captionOf` returns null) | the stage test, "a caption over its card" |
| M3 card fixed at 9H (`inline-size: max-content` dropped) | "the card is as wide as its specimen wants" |
| M4 L-036's track (three tenths) | the stage test, "column of names", "card width", and the reach lines (set on the element, and on an ancestor) |
| M5 sheet body scrolls (the sheet rule emptied) | "a sheet body that holds a staged index does not scroll" |
| M6 fixed table layout kept while staged | "column of names", in WebKit only: Chromium and Firefox recompute a fixed layout's columns once the cells are hidden, and WebKit keeps the old ones (the name cell 72px in a 240px list) |
| M7 preview not a bare group (the `:has` rule never matches) | the preview pattern's "bare group" and "card width" |
| M8 the row fill without `:nth-child(n)` | "a caption over its card" (beta's row not filled) |
| M9 no least list (the clamp's second term dropped) | "column of names" (a list under its least still staged), and the reach lines (`--block-index-list-min` restyles nothing) |
| M10 the stage not observed | "column of names", in Chromium and WebKit: in Firefox the block's own size changes too when the clamp flips |
| M11 the caption widens the group (`contain: inline-size` dropped) | the preview pattern's "bare group" |
| M12 the stage's grid area grows (`grid-template-columns: minmax(0, 1fr)` dropped) | "card width" (a 2000px specimen ran past the stage) |
| S1 the site's least list dropped (`site.css`) | the grid walk (at 380px the index is staged with a 92.5px list where the walk derives it should not be), the walk at each Settings width, "row previews" (at 768 and 380px in flow, staged) and "a stage beside the rows" (at 380px a 277.5px stage) |
| S2 no caption, on the site | "row previews": "the stage's caption is []; the row's other cells say [...]" |
| K1, K2 `inline-size: 0` on a hidden cell, `inline-size: 100%` on the name heading (`--only block-index,pattern-preview`) | nothing, in three engines: dead under the auto layout, deleted |
| K3 `site.css`'s Status widths applied while staged too (`--only site`) | nothing, in three engines: dead under the auto layout, deleted |
| A the staged cells drawn, on the site | the grid walk ("a staged index index draws "What it does", a cell after the name"), the walk at each Settings width, and "row previews" ("the list draws 137 cell(s) after the names") |
| B the site's list four columns | the grid walk (at 768px staged where the derivation says not; at Width 1280px "the stage runs 1000..1625, not column lines 6..13"), and "row previews" ("the stage starts at 640, not three columns after the list's start") |

Each source was restored after its run, and the site rebuilt after each site run. Not seen red alone: the "row previews" line's "the stage ends at the sheet's end" and "the list starts on a column line" (B moved the stage's start only).

## Not the picture

Screenshots are in `shots/`. Each was read after the last change to layout and compared with `the-users-picture.png`; the status's colour changed from quiet to muted after they were taken.

Taken in Chromium (all of these), Firefox (Home at 1280px, dark and light) and WebKit (Home at 1280px, dark and light, and the modal at 1280px). Each file is named `<page>-<width>-<scheme>-<engine>.png`:
- `home-1280-dark`
- `home-2000-dark`
- `home-1280-light`
- `components-1280-dark`
- `modal-1280-dark`
- `tokens-1280-dark`
- `patterns-768-dark`
- `patterns-380-light`

In the three engines the list, the stage and the card have the same boxes (the list at 223..536, the stage 729px, the card 270 × 83 at 765, 449). The rows are not the same height: Firefox's are a little taller (`ui-disclosure` at y 879 against Chromium's 865), as the lines that hold inline `code` are (a gap STATE.md already records).

What matches the picture:
- **The list is narrow, names only.** At 1280px it is about a quarter of the window (313 of 1280px) and draws no summary or status. The stage is the rest of the sheet, 729px; at 2000px it is 493 and 1149px.
- **The rows.** The current row is filled with the tint, edge to edge of the list, also on Home's grid table now. Group rows ("Components 45") stay.
- **The stage** is a ground of its own, wider than the list, with the card standing in it, not tied to its row.

Where it differs:
- **The card is small in a wide stage.** It is as wide as the specimen wants, and most specimens want 9H (270px at 14px text). So in a 729px stage it is a small card in the middle. The picture's card is about a third of the window wide.
- **The card's content.** The picture's card holds the name as a title ("Select"), the sentence, and Use and Settings parts. Here the stage shows the sentence and the status as a caption over the card, and the card holds the specimen only. There is no name title (the row's name is the filled row) and no Use or Settings.
- **The caption is outside the card,** over it, as the brief said; in the picture it is inside.
- **The ground.** The card's ground is the list's, as in L-036: in dark it is darker than the stage, and in the picture it is lighter.
- **A row with no specimen.** On Tokens and Stories the stage shows only the group's sentence, and the stage is as tall as the short list.
- **The rules.** A group heading's rule stops one inset short of the list's end (the index pattern's only-child rule), while a row's rule runs to the stage's edge, since its name cell is the first and not the last cell. It is visible as a 5px step under "Components 45".
- **At 768 and 380px there is no stage,** as before. At 380px the table keeps its least width (two sidebars) and scrolls in its body, so names break inside ("dialog.di / alog"). That is L-036's state, unchanged here. The 380px shot caught no preview open: the script's pointer missed its row after its own scroll. The site lines drive the float at 380px in three engines.

## Left

- No `aria-describedby` from a row's link to the stage's caption. A screen reader user moving down the rows hears names only, and reaches the sentence by reading on into the stage. Tying them would mean writing an attribute on the author's link.
- The caption's first line is whichever cell comes second. A table whose second column is not a sentence gets that cell muted at the text's size all the same.
- At a width where the three columns sit just at a sidebar, a small change of text size switches the mode. The switch is the clamp, as before.
- `scripts/CLAUDE.md` is out of scope and was not changed. Its sentence "row previews" is still true.

## Results

- `npm run build`: exit 0. `npm run check:static`: exit 0, no FAIL, no skip, 366 passes, and two `stale` lines (both below).
- `npm run check`, run under the gate lock in the main checkout after the last edit:
  - Exit 0, "all checks passed".
  - 6,764 passes: Chromium 2,133, Firefox 2,132 and WebKit 2,132.
  - 0 FAIL and 0 skip.
  - Two `stale` lines, neither this layer's to clear:
    - `Affine UI (the site): site/dist/site.html is not what was published (8324129f87c1c0a3); republish it, then set published: "bf35a969a735b633" in docs/registry.ts`
    - `Affine UI Runs: 3 rows behind the records; run node scripts/board.mjs diff, write them, then node scripts/board.mjs synced`
  - An earlier full run, before the status became muted and the three dead guards were deleted, was also green: 6,760 passes.
- Outside the declared scope nothing was changed. The demo holds no `block-index`, so it was not touched. `scripts/CLAUDE.md` changed on disk during this layer, but not by this builder.
