# L-036: an index shows its row's preview on a stage beside the list (D72)

Status: record.

Built by a builder in the main checkout, uncommitted. The mechanics are the kit's (`block-index` and the preview pattern); the site only says how wide the stage is and what grounds and height it has in the modal.

## The contract

- **The block is a grid of two tracks** (`kit/blocks/index/index.css`): the list (the search on the first row, the table under it) and the stage beside the table. The stage's track is `clamp(0px, (stage width − stage min) × 99999, stage width)`: the stage width (`--block-index-stage-width`, three tenths of the block by default) where it holds the preview's least width (`--block-index-stage-min`, 9H), else 0. No container query: a query cannot read a token, and a `px` term would break the no-length-literal rule. The list keeps the rest, `minmax(0, 1fr)`.
- **The stage is a region** (`div[data-part="stage"]`, optional, made at the end with `data-created` at connect), and the preview part now sits in it (`static parts`, `in: 'stage'`). The block may not wrap the author's preview, so the region is markup: `<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div>` after the table. Old markup with the preview straight in the block is no longer read (a second preview is made in the stage).
- **On a stage** (state `staged`, read from the stage's drawn width when a preview opens and when the block resizes): the preview loses its `popover` attribute and stands in flow in the stage. The stage is sticky (`top: 0`), at most `--block-index-stage-block-size` tall (100vh; the modal sets 100cqb), a grid that centres the card. The card itself is sticky too, one stage padding inside the view: where the stage starts low in the view (Home, whose index is its last part) the card rises to the view's bottom, at the list's end it stays under the view's top, and while the stage is stuck it is centred. So the card shows wherever the rows are, not tied to its row's height or place. The stage is the other ground (`--block-index-stage-bg`, the bench), and the card the list's (`--block-index-card-bg`, the paper). The stage starts empty and keeps the last row shown when the pointer leaves the rows. A resize that changes the mode moves an open preview to the new place.
- **With no stage it floats**: a `popover="manual"` anchored to the row, as before, placed by the preview pattern beside the row, else under or over it. It no longer goes into the page flow: `tr[data-part=preview-row]`, `#intoFlow` and `--block-index-flow-gap` are gone. No row moves.
- **The row whose preview is open**, and the focused row (one with no preview too), are filled with the tint (`--block-index-current-bg`), edge to edge of the list column, as a row under the pointer is. The open one carries `data-previewed`.
- **Opening.** Hover opens it in both modes, after `delay` (`row-preview-hover-beside`). A mouse or pen press on a row opens it at once (`row-preview-keys`); a touch press does not (a finger scrolling the list), and a touch never opens by hover: the Preview button, drawn only where the pointer cannot hover (`@media (hover: hover)` alone now; the state `field` is gone). After Escape the next hover opens it again, the same row's too (`row-preview-escape`; `#quiet` is gone). Focus from a key, a script or a press opens it at once (`#pressing` is gone).
- **Closing.** Escape, the second click on Preview, a press outside the row and the preview, and focus leaving both close it, on a stage too (one `dismissable` layer, as before). On a stage, the pointer leaving the rows and a scroll do not. Floating, the pointer leaving closes it after `delay`, and a scroll that takes its row out of view closes it, as before. **"Out of view", picked:** a stage's preview is not tied to its row, so it is never closed by a scroll; the float keeps the old rule.
- **The float's place** (`kit/patterns/preview/preview.css`): placed by `anchor()` insets alone, no `position-area`. Beside the row (top on the row's, then bottom on the row's); then under the row and over it **at its end side**, its end edge on the row's or one margin inside the viewport's end where the row runs past it; then the same two filling the room and scrolling inside. The end side keeps the names at the rows' start in reach of a pointer moving down the list: with the old start side, the float covered the next row's name and the pointer entered the preview instead. Two engine findings drove the insets: an area reaches as far as its anchor, so at 380px (a table that scrolls sideways in its body) an end-aligned area put the float past the window; and WebKit misplaces a `@position-try` that sets `position-area: none` (the box landed at the viewport's top; probe in three engines).
- **The sheet's body** scrolls sideways (the sheet pattern), which makes it a scroll container, so a sticky stage inside it stuck to the body and never to the window: the card ran off the window. While the index is staged its body is `overflow: visible` (a `site.css` rule with `:has(> block-index:state(staged))`); this belongs in the sheet pattern, which was outside the scope.
- **The site** (`site/site.css`): `--site-reach`, `--site-field`, the table widths and the `block-index > .preview` rule are gone. `--site-column` is now a registered length, so a descendant reads the length the block computed. The site sets `--block-index-stage-width: calc(3 * var(--site-column))`. In the modal: the dialog is as tall as the pattern allows (`block-size: 100%`), the index is `flex: 1 1 0`, a size container, with `--block-index-stage-block-size: 100cqb`, and the grounds are swapped (stage paper, card bench), since the dialog's ground is the bench. The `display: block` override on the modal's index is gone (it would have undone the grid). `site/pages.mjs` writes the stage region.

## Widths, decided

The list column and the stage are whole page columns. The stage takes three of the sheet's twelve where they hold 9H, else none, which is today's reach rule. With 14px text that holds from a sheet of 1080px (a window of about 1120px). In the modal it takes three of the index's ten. The list keeps seven of the body's ten beside a label (nine of twelve folded), so the table keeps all three columns (Name 3, What it does the rest, Status 1) on its column lines. The grid walk's expectations do not change: `reachCols` was already "three when three columns hold 9H", and only its comment was reworded.

At 1200 and 1280px with 14px text there is a stage (300 and 312px, the line "a stage beside the rows"). The old fold at 1200 to 1280 did not reproduce on this tree before the change either: at 1280 the old reach was also three columns.

## Not the picture, honestly

Chromium screenshots in `shots/` (dark, 1280px): `home-1280-dark-chromium.png`, `modal-1280-dark-chromium.png`, `components-380-dark-chromium.png`. What matches the picture:
- one row filled with the accent tint, edge to edge of the list column;
- a card standing apart from the list on a ground of its own, with nothing tying it to its row;
- the stage starting empty and keeping the last row shown.

Where it differs:
- **The list is not narrow: D72's first point is not built.** The picture's list is about a quarter of the width and shows names only. Here the list keeps seven of ten columns (its summaries and status) and the stage takes three. At 1280px the table is where it was before this layer (729px wide, ending at 952px), and the walk's expectations did not change. Two ways to build it, a product call for the user:
  - (a) names only while staged, with the summary and status on the card; the filter still matches the hidden text;
  - (b) a narrower list keeping all three columns, under the table's least width (two sidebars, 480px at 14px text), which would scroll or need a new least width.

  Rows with no preview (token groups, stories, most blocks) would show nothing on the stage under (a).
- **The card shows the specimen only** (as the brief said: today's preview content), not the picture's name, sentence, Use and Settings.
- **The card is 9H wide and as tall as its content**, so on a wide stage it is a small card in the middle.
- **Centred only while the stage is stuck at the window's top.** Before that (the list's top low in the window) the card sits one padding above the window's bottom; at the list's end, one padding under its top.
- **The card's ground.** In the picture it is lighter than the stage. With two grounds and dark's bench lighter than its paper, the card here is darker than the stage on the page and lighter in the modal.

## Picks, not confirmed

- **The stage.** Three columns, from today's reach; not a wider stage at 1600 and 2000px (the list's width is not done, above).
- **Rows with no template.** A row with no preview (token groups, stories, most blocks), hovered or focused, empties the stage, since the latest wins.
- **The stage region.** A new optional part `stage` that holds the preview: the author writes it, else the block makes it.
- **Grounds and height.** The stage is the other ground and the card the list's, on the page (bench and paper) and swapped in the modal. The stage is at most one window tall (100vh), and in the modal the box it scrolls in, by a size container on a full-height dialog. The modal is therefore always as tall as the dialog pattern allows, also when a filter leaves few rows.
- **The search** sits in the list column only, not across the stage, and the stage starts at the table's head row.
- **Opening and closing.** A press opens for a mouse or a pen and not for a touch. A press outside, and focus leaving, still close a stage's preview, while the pointer leaving keeps it. A floating preview the pointer opened still closes when the pointer leaves. "Out of view" applies to the float only.
- **The float.** It sits at the row's end side, not its start.
- **Short lists.** On a short list (Blocks and shells, a filtered index) the stage is as tall as the list or the card, whichever is taller, and a tall card scrolls inside it.
- **The row's fill** is a new block property, `--block-index-current-bg`, the tint.
- **The narrow example.** The new manifest example "narrow, with no room for a stage" sets `max-inline-size: 40em` on the block, so the reach line can see `--block-index-stage-min` change something.
- **Mode switches.** A mode switch while focus is inside the preview recreates the specimen, so focus is lost there.

## Tests

Kit (`kit/test/block-index.test.js`; `kit/test/pattern-preview.test.js`), each run in three engines by `node scripts/check.mjs --only block-index`, green:
- **The stage at 1000px (new).** It is three tenths, on the table's end, and starts empty. Hover shows the first and the last row's preview in one place, in flow and centred in the stage. The row is filled with the tint and the previous row is not. Leaving the rows keeps the preview. The grounds are bench and paper, with no shadow. The specimen is live, Escape empties the stage, and the next hover shows the preview again.
- **The stage, keys and resize (new).** Focus and Down work, Tab enters the specimen and Shift+Tab returns. A scroll keeps the stage. Narrowing to 300px floats the same row's preview, and widening puts it back on the stage. Tab past the specimen leaves the block and empties the stage.
- **The stage low in a scroller and at the list's end (new).** The card stays inside the view, one stage padding from its edge, and inside the stage.
- **Floating with no room beside (rewritten** from "hover opens nothing"). Hover opens the preview floating under its row, over the next one, and no row moves. Moving down the names opens the next row's preview. A click on a lower link is followed and opens that row's preview.
- **A press (rewritten** from "a press cancels a pending hover open"). A press on a row's text opens it at once. A click on a link is followed and opens its row's preview. The second click on Preview closes it, at 300px (floating) and at 1000px (staged).
- **After Escape (rewritten).** Moving within the row reopens the preview.
- **A narrow frame (rewritten** from "in flow"). The preview floats one margin under its row, its end edge on the row's, 9H wide. No row moves, and it floats over the next row. Escape leaves an empty manual popover.
- **A missing stage (rewritten).** The stage is made at connect, last, and the preview is made in it.
- **The preview pattern (rewritten).** The fold-under and fold-over lines put its end edge on the row's, or one margin inside the viewport.

**Red first, by mutation**, each in Chromium, Firefox and WebKit, then restored. Each mutation put back one old behaviour and turned the matching new tests red:

| Old behaviour put back | Turned red |
|---|---|
| The float's start side | The narrow frame test and the pointer-path test |
| No open on a press | The press test |
| A stage closing on leave | The stage test |

After the review's notes, three more mutations:

| Old behaviour put back | Turned red |
|---|---|
| A guard after Escape, as `#quiet` was | The Escape test and the stage test's last step |
| The card not sticky | The new low-in-scroller test |
| The body rule dropped | The site's stage line: the card ran off the window, as far as −3758px |

Each of these was run in all three engines.

Site (`scripts/site-check.mjs`):
- **"row previews beside the row" became "row previews on the stage and floating".**
  - At 1280, 1600 and 2000px, on Home, Components and the modal, the first, a middle and the last row each show their preview on the stage. It sits inside the stage and centred in it, covers no row, and its row is filled. The stage starts on the list's end, on the sheet's tenth column line, and ends inside the twelfth. Nothing scrolls sideways. After the pointer leaves the rows, the stage keeps the last row.
  - It also checks that the preview is inside the window, centred across the stage, and centred down it while the stage fills the window.
  - With Home's index two thirds down the window, resting on its first row shows the preview inside the window.
  - At 1280px a press on a row's text opens it at once, and after Escape the next hover opens it.
  - At 768 and 380px the preview floats. It covers rows but not its own, sits inside the window, and moves no row. It closes when the pointer leaves. Focus opens it, Down replaces it, and Escape closes it with focus kept.
- **"the room beside the rows" became "a stage beside the rows".** Home and the modal have a stage of at least 9H at 1200, 1280 and 1600px with 14px text and at 2800px with 22px, with nothing scrolling sideways. At 380px Home has no stage and its list fills the part. The dark-system line is kept.
- **The modal index line and the row preview line** read "shown" as a popover open or a preview in flow on the stage.

## Results

- `npm run build`: done. `node scripts/check.mjs --static`: exit 0, no FAIL, no skip, one `stale` (the site, expected).
- `npm run check` (under the gate lock, main checkout, after the review's notes were built): exit 0, "all checks passed", 6,745 passes (Chromium 2,128, Firefox 2,127, WebKit 2,127), 0 FAIL, 0 skip, one `stale`: `Affine UI (the site): site/dist/site.html is not what was published (8324129f87c1c0a3); republish it, then set published: "e4cbfcefba4b989a" in docs/registry.ts`. (A first full run before them: 6,742, also green.)
- Outside the declared scope: one sentence of `scripts/CLAUDE.md` ("a row preview and its room" became "row previews"), to stay true and inside its 70-word line budget.
