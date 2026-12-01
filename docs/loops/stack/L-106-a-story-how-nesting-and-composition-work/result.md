# L-106: A story: how nesting and composition work across the kit

Status: record.

## Built

`site/stories/nesting.mjs`, listed in `site/stories/registry.mjs` before Size by state: the story "Nesting and composition", route `#/stories/nesting`. Six parts: What nests (the axes), Five groups, One example traced (the example as specimens at 10, 14 and 22px), The same example in each tier (the `tiers` block), Four kit layers, What a page may nest (four `pair` blocks whose markup is the manifests' own counter-examples and fixes, word for word). Every figure is computed by the `tiers` block from the formulas (and probed in the browser by the check); none is typed. The worked example is a `ui-card level="dialog"` holding a card, a field, an input with a small button, and a badge (a dialog pattern is not drawn: an open `dialog.dialog` sits over the page, and the card's manifest calls its dialog level "a dialog's box drawn in the page").

Every sentence below is a builder's draft (D53), generated from the file.

- title: Nesting and composition
- summary: Five settings nest, five groups of element sit in them, and four kit layers compose them. One example is traced through all of it.

What nests:
- lede: A box has a value on five axes. A box inside it takes the same values until it sets its own.
- p: Text size. `class="scope"`, or a font size on any element, sets F. Every length inside is a line of the nearest F, so a control is as tall as the text around it makes it.
- p: Container level. It sets the room a box gives its children and the rung it paints. A surface paints one rung over the page with a line border. A dialog paints the top rung with an edge border. A part, a control, a field and a group paint nothing and show their host.
- p: Corners follow the levels. Each step out adds one margin M to the control radius r, and the step in takes one away. A dialog is its own level, padded by H, and not a step of the spacing chain.
- formula: nested r − M · control r · surface r + M · dialog r + 2M
- p: Tier. It multiplies the space around content and steps the text size up. It acts in full at the page and between sections, at half strength inside a surface, and not at all inside a group or a control. The Three tiers story shows it.
- p: Relief and material. Relief says how a surface sits: lifted, flush, recessed or floating. A material, set by `data-material` on a root or a scope, says what each relief is made of; the nearest one wins. A material changes paint only, never a rung or a length.
- figure: A part keeps its own rung wherever it sits. A control in a card looks as it does on the page.

Five groups:
- lede: The kit's elements fall into five groups by what they do in a page. The groups are this story's. A manifest names `kinds` and says what each of its parts accepts.
- p: Inline. Words and small marks in a line: `ui-text`, `span.badge`, `span.tag` and `kbd.kbd`. The last three are each one nested control tall, `--nested-height`, which is S.
- p: Controls. A control is H tall and its ends are cells: a glyph, a chevron or a button fills a square cell H wide, and an empty end is H / 2. A control may hold smaller ones. In a `ui-input` a button is `size="sm"`, one slot tall with the nested corner, and a switch or a check box is md or sm.
- p: Collections. A row repeated in a container: `ui-option`, `ui-menu-item`, `ui-tab`, `ui-tree-item`. An option, a menu item and a tree item are a control tall by default. An option and a menu item take the nested corner. A row works only inside the container its manifest names in `within`: a select's list, a listbox or a combo box's list for an option; a menu or a menubar for a menu item; the tabs' list for a tab; a tree for a tree item.
- p: Containers. A container holds other things and sets the level they sit in. `ui-card` is a surface: it pads by `--surface-padding`, takes `--surface-radius`, draws a line border and spaces its children by one gap. Its heading and description go in the head part. With `level="dialog"` it takes the dialog's padding, corner and edge. The dialog and drawer patterns and every popup sit at the dialog level.
- p: Layout. Elements that place their children with the system's space: `ui-stack`, whose `gap` is a level's own (field, group, row, surface, section, page), `ui-list`, `ui-join`, `ui-field-group` and `ui-tier`. The page is twelve columns of `tokens/grid`, and `shell-app` frames it.

One example, traced:
- lede: A dialog's box holds a card, the card holds a field, the field holds an input, and the input holds a button. A badge sits in the card.
- p: The outer card is level dialog. It reads `--dialog-padding` and `--dialog-radius`. The card in it is a surface and reads `--surface-padding` and `--surface-radius`.
- p: The field sets its label, control and help one `--field-gap` apart. The input is a control: `--control-height` tall, `--control-radius` at its corners.
- p: The button in the input is small. It is `--nested-height` tall and takes `--nested-radius`, which is r − M and so is the same at every F. The badge is `--nested-height` tall too, and takes the control radius, at most half its height.
- figure: Each box reads the tokens of its own scope and nothing of the box around it. This is the builder's reading of the stylesheets.

The same example in each tier:
- lede: A tier changes F for what is inside it. Everything above follows. The Product column is the example at 14px text, so its figures are those of the middle specimen above.
- p: Heights, gaps and corners move with the tier's text size. The padding of a surface or a dialog counts the multiplier at half strength, floored at one. The nested radius is one value in every column.

Four kit layers:
- lede: Each kit layer composes what it needs from the ones named here. It is not one chain.
- p: A component is a light-DOM element with a class, a stylesheet and a manifest. Some hold others: a select holds options, a card holds anything.
- p: A pattern is a native element with a class, such as `dialog.dialog` or `span.badge`, and has no tag of its own. Blocks, shells and pages use patterns. A component never does.
- p: A block is `block-<id>`. It composes components and patterns into one piece of a page. The page writes its regions as `data-part` children and the block wires them. Its manifest names its container level: the nav menu is a region, the jig a page.
- p: A shell is the frame of a page. `shell-app` has a sidebar, a header and a main. It uses components and patterns, and nothing in the kit uses it.
- p: A define file registers its own tag only. A block's define file also brings in what the block uses, so a page imports the block alone; a container component needs the define files of its items.

What a page may nest:
- lede: A manifest names what each part accepts, as kinds, `text` or native tags, and `npm run validate` holds markup to it. A wrong nest is an error before it is a bug.
- pair: A card's actions part accepts actions and links. / Do not: A text field in the actions / Do: The field in the body
- pair: A card spaces its children by one gap, so the title and its sentence go together in the head part. / Do not: A description directly in the card / Do: The description in the head
- pair: A control nested in an input is small. / Do not: A button inside an input that is not small / Do: The small button
- pair: A field names one control. / Do not: Two controls in one field / Do: A field each
- p: No kit control holds a native control. A page's own native control sits only in a layout-only element: one whose kinds are field, group, surface or page. Interactive content does not nest in a link or a button.
- figure: Read the sheets: `#/components/card`, `#/components/field`, `#/components/input`, `#/patterns/dialog`, `#/blocks/command`, `#/shells/app`, `#/tokens/radius`, `#/tokens/levels`, `#/tokens/materials` and `#/stories/three-tiers`.

## Picks

- The five groups (inline, controls, collections, containers, layout) are the user's brief's grouping, not the manifests' `kinds`; the story says so.
- The five axes (text size, container level, tier, relief and material, with corner steps beside the level) are the builder's grouping of facts from `docs/model.md`, D80, D84 and the materials manifest.
- "Each box reads the tokens of its own scope and nothing of the box around it" is inferred from the stylesheets (private names over tokens), not from a record; the story marks it as the builder's reading. `ui-field-group` sets the label layout of fields inside, so it is not exact.
- The first build used the `live` block (a slider and a readout). The grid walk failed it in three engines: the card's own padded text is not on a column line, which a live scope has no figure pad to excuse. Specimens are figures and are excused, so the example is three specimens and the numbers are the tiers table's Product column (the example at 14px). Cost: no slider.
- The tier part uses 14px, so its three columns are 14, 16 and 18px text.
- Popups are said to sit at the dialog level (`docs/model.md`); their corner is not claimed, since `ui-popover` reads `--surface-radius`.

## Left

- Check state (shared tree, other layers mid-edit): `npm run build` ok; the site part (`node scripts/check.mjs --only site`) shows the story's own lines green (every story's markup validates, 7 stories; the grid walk at nine widths passes in Chromium with the page in it). Its remaining FAIL lines belong to other layers: the pattern sheets of dialog, drawer, toast and form (L-105: specimen counts), the prototypes registry (3 rows against 2), and the index stage's centring (L-101). A first run failed on the live block above and, in WebKit, on the readout the rebuild removed mid-run.

- No links to the sheets: no story block makes a link (`rich` only turns backticks into code) and `site/pages.mjs` is outside this layer's scope. The last figure names the routes in code. A link block in `pages.mjs` and `scripts/site-check.mjs` would finish it.
- A `table` block in a story is held to `settings` only by the check's twin, so no manifest `parts` table could be used to print what each element accepts; the groups part says it in sentences.
- Claims that other open layers are editing: end cells and the control's H / 2 end (L-100), the badge's height and corner (L-104), the stage and palette not used. If L-100 or L-104 change them, the groups and example parts need a reread.
- Screenshots (Chromium only): `docs/loops/stack/shots/L-106-nesting-1280-chromium.png`, `-380-chromium.png`, `-example-380-chromium.png`. Firefox and WebKit not looked at by eye (the site lines cover layout in three engines).
- The story has no test of its own beyond the site check's story lines (markup validates, tiers figures probed, the grid walk).
