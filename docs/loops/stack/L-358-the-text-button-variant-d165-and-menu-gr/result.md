# L-358 result: the text button variant (D165) and menu group kickers (D166)

Built in the main tree, checked in a `stack.mjs snapshot L-358` copy (removed). Not committed.

## What was built
- `ui-button variant="text"`: no ground, border, radius or end padding, H tall. Border width and empty ends are the variant's own properties (`--button-text-border-width`, `--button-text-end-width`, both 0px; also `-bg`, `-border-color`, `-radius`, `-fg`, `-hover-fg`), because the token-block rule forbids a variant redeclaring a private name. The line, icon cells and pinned end icon keep their lengths under a border (H less two), centred in the box; an icon alone is made square by `aspect-ratio: 1`. Rest colour is muted (`--button-text-fg`), ink under `(hover: hover)`, while held and while `aria-pressed`. Pre-script stand-ins added (a lone element after text is read as the whole row).
- `ui-menu` group label: `span[data-part="label"]` first in a `div role="group"`. Kicker (label size, capitals, 0.16em tracking, muted, one `--line-label` tall, no gap to the first row). Text starts at one margin over plain rows (`--text-edge` less the border in a flush menu), at H over radio, check or icon rows (`:has`). `menu.js` writes `aria-labelledby` on the group unless the author named it, and takes it back when the label leaves (MutationObserver). Not an item: roving, typeahead and `items()` read `ui-menu-item` only.
- Composer: model and effort are `variant="text"`; the menu is one group under a CLAUDE kicker. The trigger keeps "Claude Opus 5.5" through a new `data-label` on the row (see picks). Model button at ink at rest (`--block-composer-model-fg`), effort muted (`--block-composer-effort-fg`, unchanged), both ink on hover.

## Picks for the user
1. **Trigger text**: the block wrote the chosen row's own text on the trigger, so rows "Opus 5.5" would have made the trigger "Opus 5.5". I added `data-label` on the row (the trigger's text and the compact aria-label; the row's own text when absent). An alternative is group label plus row text; not chosen as it infers from surrounding markup.
2. **Rest colour of the text variant is muted** (hover needs a visible change to ink). So the model trigger would have been as quiet as the effort; the block sets the model at ink (`--block-composer-model-fg`). On hover the model changes nothing visible.
3. **Haiku 5.5 and Fable 5.2 kept** in the manifest example and the demo (the brief named two rows; the prototype has two).
4. **Icon cell**: a text button's icon cell is H less two wide (as a bordered button's), so a leading icon is not flush to the start; only a text-only label is.
5. The label's start tokens are `--menu-label-start` and `--menu-label-marked-start` (own defaults: one margin, H), so a theme that changes `--menu-item-end-width` or `--menu-item-cell-width` must set them too.

## Existing tests changed (block-composer.test.js)
- All `variant="quiet"` model and effort fixtures are `text`.
- "keeps the control radius": the model button's radius is 0 (text variant); the page's own button keeps the control radius.
- `longComposer()` uses the effort name "Medium high": the text buttons have no end padding, so the model keeps about 18px (at 10px text) more room and the D124 thresholds (dropped by 12em, at 13em, in 22em) moved; the longer effort name puts them back. The behaviour (drop under one control height of room) is unchanged.

## Measurements (three engines, 10, 14 and 22px, every test below green in Chromium, Firefox and WebKit)
- A text button is H tall (14, 30, 62); its text start equals its box start to 0.01px (text only, before a caret, size sm, in a set width, with `--button-letter-spacing: 1px`); a caret's cell is H-2 wide and ends at the box's end; an icon alone is H wide.
- Border, radius, ground, shadow and padding are 0 at rest; under Physical and Frosted Glass no rim, shadow or backdrop filter (a default button beside it has them).
- Colour: muted at rest, ink under the pointer and held, ground clear in all three; a disabled one stays muted. Ring: drawn on Tab outside the box on every side, box unmoved.
- Menu: the label text start equals the first row's text start at 10, 14 and 22px, flush and not, for radio rows (H after the group's start), plain rows (M, or 2M less the border flush) and icon rows; label height = `--line-label`, size = `--text-label`; first row follows with no gap. Accessible names: "Claude", "Plain", "Icons"; an author's `aria-label` kept; name taken back when the label leaves and given when one arrives. Down from the trigger lands on the first row; arrows wrap over rows only; typeahead and `items()` never reach the label.
- Composer: model trigger text start equals its box start (0.01px); H tall; at rest model ink, effort muted; after a pick the trigger reads "Claude Sonnet 5.5"; the compact trigger's aria-label is "Claude Opus 5.5". The compact rule still works (D124 tests green).
- Baseline in the copy: `node scripts/check.mjs --only button,menu,block-composer,pages,site`: no FAIL (all three engines, no skip), partial run. 

## Mutations (each rule removed alone, red in Chromium, Firefox and WebKit unless noted)
- border-width of the variant: button geometry (text start 1px off). Empty-end padding: text start 6px off (10px).
- Rest colour via model rule, effort rule: composer text test, using the block's own properties set to a probe colour. Hover colour: button colour test (ink under the pointer). Pressed colour: "on is at ink". Aspect ratio: icon alone 12 wide, not 14. text-align: start: text 42px in. text-indent: 0: 1px with tracking. Radius: radius not 0.
- Background none (rim), shadow none, backdrop filter none: each red in the material test (Physical for the rim and shadow, Frosted Glass for the filter).
- Menu: marked-rows `:has` rule, flush rule, label height (`--line-label` default), `uppercase`: red in the geometry or capitals assertions (the last two also in the static token-block line). Naming: with the naming condition off, the names are null; with the removal path off, the name stays after the label leaves.
- `data-label` read in `composer.js`: trigger reads "Claude Opus 5.5" test and the pick test red.
- **Not red**: the `:active` text colour rule. Under a hovering pointer `:hover` already turns it to ink, so no test with a mouse can see it (it matters on touch). Kept as written in the brief; flagged, not tested.
- The pre-script stand-ins are held by the existing check lines ("deleted alone makes a case move", the example "A text button with a caret").

## Not run
- `node scripts/stack.mjs test L-358 --only ...` and `--static` stop at "esbuild is not installed" (the main tree has no `node_modules`, so the copy has none). I ran `npm ci`, `npm run build` and `node scripts/check.mjs --only button,menu,block-composer,pages,site` inside my own snapshot instead. The full check is the batch's.

## Shots (docs/loops/stack/shots/)
`L-358-model-menu-14-{light,dark}-{chromium,webkit}.png` and `L-358-composer-bar-14-{light,dark}-{chromium,webkit}.png`. Seen: CLAUDE kicker in capitals over "Opus", not over the dot; the model at ink, "Medium" quieter; no ground or border on either trigger; the menu is narrow (whole steps wide).
