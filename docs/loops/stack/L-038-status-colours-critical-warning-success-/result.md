# L-038: status colours (critical, warning, success, information), tones on toast, alert and badge, every focus ring at no offset

Status: record.

## The contract

- The red role `bad` is `--color-critical`: one role, every reader renamed (tokens, components' `user-invalid` and `invalid` properties, the form, alert, toast and badge patterns, `kit/core/toast.js`, the demo, the jig's own palette, tests). `--color-bad` is gone, not aliased; a test reads that the token files declare no `--color-bad`.
- Three roles beside it: `--color-warning` (Amber), `--color-success` (Green), `--color-information` (Blue). Each is the red role's shape: a literal `light-dark(light, dark)` of step 11 of its own scale from `tokens/color/source/radix-hct.dtcg.json`, so it does not follow a remap of an alias and `tokens.color.css` loads alone. Each has `what`, `use`, `avoid`, `on` and `pairs` in `tokens/color/color.manifest.ts`; information's guidance says how it differs from the accent (text and an edge that says what to know, never a fill; the accent marks what is chosen or acts; in dark they share a hue, information being exactly the accent's step 11).
- `check` holds the four status roles to the source (`colorStatusScales` and `colorStatusStep` in `scripts/lib.mjs`, `colorDefaults`; the line now counts 28 values).
- Tones: `data-tone="critical" | "warning" | "success" | "information"` on the alert, the badge and a toast, neutral without one. Alert: the role on the border, the icon and the heading, description muted, ground bench. Badge: the role as text and edge on bench. Toast: the role on the edge, ground paper. Each tone has its own public properties (`--pattern-<id>-<tone>-…`) and a manifest example.
- `toast(content, { tone })` takes `'critical' | 'warning' | 'success' | 'information'` or none; any other value, `'bad'` included, rejects with a TypeError. Only `'critical'` is announced assertively; neutral, warning, success and information are polite (the existing rule: only the failure tone is urgent). The toast manifest's export and notes say so.
- Every focus ring in the kit is drawn at offset 0 by default (D66); each item's own offset property remains a page's way to move it. A new static line of `check` reads every `outline-offset` a kit stylesheet declares, resolves it through the item's private names to its last fallback, and fails unless it is 0, with four fixtures.
- The colour story ("Colour by role") reads its rows from the manifest, so it gains the four status roles and their eight pairs with no edit to the story.
- The demo has a "Status" section (linked from its nav menu): a badge in each tone, an alert in each tone, and one button that shows a toast in each tone; it links `badge.css` and `alert.css` and registers the `info` icon (path copied from `site/site.js`).

## The step picked for each role (picks, to show the user)

| Role | Scale, step | Light | Dark | Headless fallback |
|---|---|---|---|---|
| `--color-critical` | red 11 (unchanged) | `#7b0011` | `#ffbebb` | crimson (unchanged) |
| `--color-warning` | amber 11 | `#805500` | `#ffda6e` | darkgoldenrod |
| `--color-success` | green 11 | `#004520` | `#4dfdae` | seagreen |
| `--color-information` | blue 11 | `#00387f` | `#b0d4ff` | steelblue |

Step 11 follows the red role (text on the neutral grounds). Dark green 11 is a vivid mint, `#4dfdae`, much brighter than the other three in dark; seen in the screenshots, not changed. The fallbacks are the builder's picks: the user's `fallback-colours` answer points at an artifact ("named options in Medium Chroma") this layer could not read, so its list is still to be applied to every fallback.

## Pairs added to `contrast`

Eight, each kind `text`: critical (renamed from bad), warning, success and information, each on `--color-paper` and on `--color-bench`. The paper and bench guidance entries list them in their `pairs`; each status role's `on` is paper and bench. No solid fill and no on-status token: the red role has none. The role-pairing line now judges 39 blocks in 28 items (was 35 in 28); its fixtures add "a warning badge on the track" and "the information pairs dropped from the list", each failing.

## Rings changed (default offset to 0px), and whether each is whole

Measured as drawn (`ringCuts` in `kit/test/harness.js`: the outline's outer box, from the element's or its `::before`'s used box, against every clipping ancestor's padding box, the host included for a pseudo-element; for the tree, also every tinted row's ground), in Chromium, Firefox and WebKit at 10, 14 and 22px, beside a selected neighbour where there is one.

| Item | Was | Part | Whole, and how |
|---|---|---|---|
| ui-button, ui-checkbox, ui-switch, ui-radio, ui-slider, ui-select, ui-input, ui-number, ui-textarea, ui-combobox, ui-date-picker, ui-otp, ui-listbox (its own ring) | 2px | the element (or its focus-within box) | A ring that was 2px out now reaches 2px less far, so nothing that did not cut it before cuts it now. Not measured one by one. |
| ui-carousel | 2px | prev and next controls, picker dots | Whole (measured). |
| ui-tree (ring on the active row's `::before`) | -2px | row | **Fixed: room.** The row's ground sits `--tree-item-ground-inset` (2px) in from each edge of the row, and the ring is at offset 0 on it. Before, the row's own `overflow: hidden` (it cuts the label with an ellipsis) cut the ring on all four sides and a tinted next row covered its bottom. Raising the row (paint order) cannot help, since the clip is the row's own, so the stacking mechanism the fix brief named was not enough; `overflow-clip-margin` would, but WebKit lacks it. |
| ui-tab | -2px | tab | **Fixed: room.** The list (which scrolls) pads itself by `--tabs-list-ring-room` (2px) at its start and sides and at least that at its end, with `scroll-padding-inline` the same, and the tabs' reveal (`tabs.js`) keeps that scroll padding. WebKit only: scrolled to the far end, up to 0.77px of the last tab's ring is still cut, since WebKit floors a scroll range to whole pixels; the test allows under 1px there. |
| ui-listbox `--listbox-active-ring-offset` (a pick: treated as a focus ring) | -2px | active option | **Fixed: room.** The padding is `max(var(--inset), --listbox-ring-room)` (2px); the inset is 0 at 10px text, so only 10px moves. The height cap follows the padding. |
| ui-splitter | -2px | handle | **Fixed: room on the handle.** The handle stops `--splitter-ring-room` (2px) short of the element's edges along it (`margin-block`, or `margin-inline` when vertical); the panes do not move. |
| ui-grid, ui-treegrid | -2px | cell | Whole on the site's sheets (specimens) at 1280 and 380px, and in a sideways scroller around the treegrid example. Neither owns a scroller: a page's own scroller flush with the table's first column cuts 2px off a first-column cell's ring (measured with a 200px `overflow-x: auto` box), and leaving room is the page's (`demo/CLAUDE.md`). Not changed. The earlier "td::before" reading of the treegrid was its caret, which is drawn with an outline. |
| ui-calendar | -2px | days, month controls | Whole beside the chosen day (shot). |
| pattern breadcrumb, pagination, toast | 2px | link, page button, toast button | Not measured one by one; no clipping part of their own. |
| block-index | -2px | the focused row | Whole at 1280px on Home and the Components index. **At 380px a plan defect:** the index table is wider than the sheet body, which scrolls; the table is box to box with the body (D41: the sheet pads nothing at its sides), so the row's ring loses 2px on its start side in all three engines. Making it whole moves the table off its column line or pads the sheet's body: D66 against D41, the user's to settle. Not changed. |
| block-nav-menu | -2px | links and summaries | Whole (the summary measured, focused by script after a key). |
| block-trigger-handle (private) | 2px | the handle | Not measured. |

Already 0: ui-disclosure, ui-context-menu, ui-tab-panel. Not changed, being pages, not kit: the demo's own `demo-rating:focus-visible` (2px) and the jig's global unlayered `:focus-visible { outline-offset: 2px }`, which overrides every kit ring on the jig page.

What moved (the room is the fix; 10, 14 and 22px):
- ui-tree-item: the ground (tint and ring box) is 2px in from each edge at every size, so a selected row's tint is 4px narrower and 4px shorter, its corner radius 2px smaller. The row box, row pitch, toggle and label do not move.
- ui-tabs: the tabs sit 2px lower and 2px further in at every size; the gap under them to the line is unchanged at 14 and 22px and 1px more at 10px (M is 1px there, the room 2px); so the line and the panel are 2px lower at 14 and 22px and 3px lower at 10px.
- ui-listbox: at 10px the rows sit 3px (border and room) from the outer edge where they sat 1px, so the box is 4px taller and wider; unchanged at 14 and 22px.
- ui-splitter: the handle is 4px shorter (horizontal) or narrower (vertical) at every size; the panes do not move.

Geometry tests updated where the room is the fix: `tree-item.test.js` and `tree.test.js` (the ground is the control height less two insets, its radius less one inset), `tabs.test.js` (the gap to the line is at least the room; the tabs sit the room below and in), `listbox.test.js` (a row sits the border plus the larger of the inset and the room from the edge: 3px at 10px, not 1px), `splitter.test.js` (the handle is the element less the room at each end).

Ring tests (each reads the ring as drawn, at 10, 14 and 22px, in three engines): `tree.test.js` (above and below a selected row, an open parent above its selected child: no clip cuts it and no tinted row's ground lies over it), `tabs.test.js` (beside the selected tab, and with the list scrolled to each end), `listbox.test.js` (the first option, and the last after scrolling), `splitter.test.js` (in an `overflow: hidden` parent, both orientations, the panes spanning the element); a reach case at 10px for `--listbox-ring-room` (`kit/test/cases.js`). Red by mutation, then restored: each room default set to 0px (tree-item ground inset, tabs list room, listbox room, splitter room) failed its ring test and its geometry test in Chromium, Firefox and WebKit; the tabs' reveal without the scroll padding failed the scrolled-end tab test in WebKit only (Chromium and Firefox scroll by the scroll padding on focus themselves).

Shots of each fixed ring beside a selected neighbour, read: `shots/ring-*-14px-chromium-fixed.png` (tree three ways, tabs at each end, listbox at each end, both splitters, calendar day, carousel, nav-menu summary, treegrid cell). Each ring is whole on four sides.

## Tests and red proofs

New or changed tests: `kit/test/tokens.test.js` (16 roles from the source; no `--color-bad`), `pattern-alert.test.js` (each tone, both schemes; `bad` is no tone), `pattern-badge.test.js` (each tone, both schemes, four distinct colours), `pattern-toast.test.js` (critical assertive, warning, success and information polite; each tone's edge in both schemes; `'bad'` rejects), `grid.test.js`, `splitter.test.js`, `block-nav-menu.test.js` (ring at 0 by default, the property still moves it), the renames in `input`, `select`, `field`, `pattern-form`. Static: the status-role source line, the no-offset line and its 4 fixtures, 2 new role-pairing fixtures.

Each mutation was run, seen red, and restored (browser ones in Chromium, Firefox and WebKit):
- `toast.js` assertive for any tone: the announce test fails ("warning: polite …" got the warning text in the assertive region).
- `toast.js` accepting `'bad'`: the option test never settles (the toast stays), and the suite's stall FAIL names that test, in all three.
- `alert.css` warning icon and heading rule dropped: the alert tone test fails; the reach lines fail on `--pattern-alert-warning-fg`.
- `badge.css` information text in the critical property: the badge tone test fails in light and dark; reach fails.
- `toast.css` success edge from the warning property: the toast tone test fails; reach fails.
- `grid.css`, `splitter.css`, `nav-menu.css` back to -2px: the three ring tests fail.
- `color.css` success at green 10: the tokens test fails; `color.css` with `--color-bad` added beside critical: the tokens test fails on "no --color-bad is left".
- Static: warning's hex changed in `color.css` (the source line fails), the warning badge's ground set to track (role pairing fails), `ui-input`'s offset back to 2px (the no-offset line fails).

## Grep for the rename

`grep -rn "color-bad"` over tokens, kit, demo, jig, site and scripts (sources, not dist) finds only the tokens test that asserts its absence. `bad` kept, as unrelated words: variables named `bad` in `kit/blocks/jig/jig.js`, `scripts/validate.mjs`, `scripts/site-check.mjs`, `scripts/check.mjs`, several tests; "fix a bad one" in `site/CLAUDE.md`; `tone: 'bad'` in two tests that assert it is refused.

## Left

- Made at the coordinator's word: `scripts/CLAUDE.md` line 29 names the four status roles in place of `--color-bad`; `docs/vocabulary.json`'s role concept lists the sixteen roles and calls the four status roles literals.
- `docs/STATE.md` still says `bad` and "the 11 roles" in several places (the orchestrator's).
- The published site, demo and jig are stale (the `stale` lines); republish from a green tag.
- block-index's row ring at 380px (D66 against D41), and a page's own scroller flush with a grid: above.
- The fallback colours from the user's artifact.

## The check

After the ring fixes: `npm run build`, `npm run check:static` (exit 0, 368 passes, no FAIL, no skip), then the full `npm run check` once (exit 0, "all checks passed"): 6,787 passes, 0 FAIL, 0 skip; Chromium 2,140, Firefox 2,139, WebKit 2,139. Four `stale` lines: the site, the demo and the jig behind their published hashes, and the Runs board two rows behind. (The first full run, before the ring fixes: 6,769 passes, 0 FAIL.) During the red proofs the macOS screen was locked and WebKit's mouse-click tab tests failed with the code restored (clicks landing on the wrong tab), the known lock effect; the final run passed them.

## Screenshots (`shots/`)

Read: every demo shot but `demo-status-400-dark-chromium`, `demo-status-1280-light-webkit`; the colour story in light Chromium and dark Chromium; the ring shots; the four neighbour shots. Not opened: the colour story in Firefox and WebKit.

- `demo-status-{1280,400}-{light,dark}-chromium.png`, `demo-status-1280-{light,dark}-{firefox,webkit}.png`: badges, alerts and four toasts, each in its tone, alike in the three engines. In dark the success green is much brighter than the other three. At 400px the toasts sit over the alerts below them, as a toast does over any page.
- `site-colour-by-role-1280-{light,dark}-{chromium,firefox,webkit}.png`: the roles table shows critical, warning, success and information as red, amber, green and blue 11 in light and dark, and the pairs table their eight pairs.
- `ring-{button,grid,tab,toast}-14px-chromium-{before,after}.png`: the button and the toast button rings now sit against the border; the grid cell's ring is on the cell edge, its left side cut by the probe's scrolling wrapper; the tab's ring is cut at its top-left by the tab list.
