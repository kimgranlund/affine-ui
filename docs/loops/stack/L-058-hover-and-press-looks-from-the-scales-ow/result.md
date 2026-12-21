# L-058: result

Status: record.

Hover and press looks from the colour scales' own rule, drawn by the interactive components, patterns and blocks; the colour sheet's swatch labels by the same rule. Built by the builder, not committed.

## The roles and the steps

New colour roles in `tokens/color` (roles, not scale reads, because no kit stylesheet may read a scale step, and a page's remap of a step then reaches every hover and press):

| Role | Step | By the rule (Radix Colors, "Understanding the scale") | Fallback |
|---|---|---|---|
| `--color-hover` | neutral 4 | step 4, a component's ground under the pointer | gainsboro |
| `--color-press` | neutral 5 | step 5, a component's ground pressed | silver |
| `--color-edge-hover` | neutral 8 | steps 6 to 8 are borders, 8 the hovered one | darkgray |
| `--color-accent-hover` | accent 10 | step 10, a solid's (step 9's) hover | cadetblue |

Each has guidance (`what`, `use`, `avoid`, `on`, `pairs`) and these new pairs in `contrast`: ink and muted on hover and on press; on-accent on accent-hover; edge-hover, press and accent-hover on paper and bench (as a border or a fill); accent-hover on track. Ink's, muted's and on-accent's `on`, and paper's, bench's and track's `pairs`, list them. The colour group now has twenty roles.

## What draws them

Every rule under `:hover` sits inside `@media (hover: hover)`; every press is `:active`; each excludes the disabled state in its selector, and a selected, chosen, current or `aria-pressed` item keeps its own ground (its rule comes after, or the hover selector excludes it). Each look has a private name per state in the component's token block and a public name in its manifest (`--<id>[-<variant>][-<state>][-<part>]-<role>`).

- `ui-button`: default and quiet ground hover / press; primary ground and border accent-hover for both (`--button-hover-bg`, `--button-press-bg`, `--button-primary-hover-bg`, `--button-primary-hover-border-color`, `--button-primary-press-bg`, `--button-primary-press-border-color`, `--button-quiet-hover-bg`, `--button-quiet-press-bg`). `ui-toggle-group`'s members are buttons and take these.
- `ui-tab`, `ui-tree-item` (its row ground, never a parent's row while a child is under the pointer), `ui-disclosure`'s summary, `ui-calendar`'s days and month controls (its hover moved from tint to the hover role), `ui-carousel`'s previous and next controls, `ui-upload`'s button and clear button: ground hover / press.
- `ui-checkbox`, `ui-radio`: the mark's ground hover / press; checked, ground and border accent-hover for both.
- `ui-switch`: the track hover and press take the press role (it rests on track, step 4, already the hover step); checked, accent-hover. `ui-carousel`'s dots the same way (press role).
- `ui-slider`: the handle accent-hover, hovered and held.
- `ui-select`: hovered border edge-hover, held ground press. `ui-combobox`, `ui-input`, `ui-number`, `ui-textarea`, `ui-date-picker`, `ui-otp` (each box): hovered border edge-hover; no press look (a press into text is focus, which draws the ring).
- `ui-splitter`: the handle's line edge-hover, hovered and held.
- Patterns and blocks: `table.index` rows that link (hover moved from tint to the hover role, press added), `nav.pagination` (from track to the hover role, which is the same step, press added), `section.toasts` buttons (the same), `block-nav-menu` links and summaries (the same; its summary rule now outranks the disclosure's, so its own property reaches the summary), `nav.breadcrumb`'s underline (only moved under the media query).
- `ui-menu-item` and `ui-option`: unchanged. Their pointer already makes the item under it `:state(active)`, drawn in the tint (accent 5, the scale's pressed or selected step), so hover is drawn as active, and a press stays on that step. A separate `:hover` ground would fight the active row the keys move.

Forced colours: no rule of this layer sets a system colour; the browser's forced palette replaces the grounds and borders as it does every other.

## Checks, red first

- `kit/test/hover-press.test.js` (new, in `kit/test/suite.js`): a row per component, pattern and block above; a trusted pointer (`drive`) moves over it, holds the button and lets it up away from it, and the read ground, border, line or mark equals the role its property defaults to; the disabled markup draws neither; a tree parent's row stays at rest while its child is under the pointer. Seen red by a mutation (the primary button's hover and press rules deleted, `--only hover-press,site`): both primary rows FAIL in Chromium, Firefox and WebKit ("under the pointer: --color-accent-hover: expected oklch(0.6954 0.0961 217.8), got …"). Restored and compared byte for byte.
- `scripts/check.mjs`, static: every `:hover` rule of a kit stylesheet sits inside `@media (hover: hover)`, with five fixtures. Seen red by the same mutation (the breadcrumb's rule taken out of its media query): "FAIL kit stylesheets: every :hover rule (29) sits inside @media (hover: hover) … breadcrumb { nav.breadcrumb a:hover }". At the base the calendar's, the index's, the pagination's, the toast's, the nav menu's and the breadcrumb's hover rules were all outside one (read, not run). It stands for the touch test the brief asked for: `drive` has no touch step and no engine here reports `hover: none`, so a touch was not driven.
- The reach lines reach every new name: `kit/test/cases.js` has a `press` driver (the mouse held, let up away at the next case), `hover` and `press` in `STATES` for each component above, `POINT` for where each points, extra cases for a look the example does not show (an unchecked box, a chosen radio, a tab and a tree row not selected, a dot not selected, a checked switch), and every layer item's hover example is also a press case.
- `scripts/site-check.mjs`, the matrix's interaction line: a driven specimen must now draw something at rest it did not (a ground, a border, a line or a ring of the control or a part). Seen red once, in three engines, on a real fault: the radio group was pointed at its centre, between its two radios, and drew nothing ("hover, 14px: hovered, it draws exactly as at rest"); the line now points a group at its first radio. Not run at the base; the mutation above left the default hover rule, which still draws on a primary button, so the matrix line stayed green there.
- The colour sheet's swatches: their labels are derived a second time in the check (`labelTwin`), with a fixture of a label set back to ink.

## The swatch labels

On the colour sheet's Primitives part (`site/pages.mjs`, `swatchLabel`): on steps 1 to 8 a family's step 12; on 9 to 12 its step 1 (the source has no contrast step), except that on the scales the guide calls bright (sky, mint, lime, yellow, amber), which carry dark text on their solid, steps 9 and 10 take the dark end in both schemes (step 12 in light, step 1 in dark); an alpha step as its number's; a tonal step under 500 (050 to 450) the ramp's 950, 500 and up its 050. Nothing is measured (D74).

## New sentences (D53)

The four roles, as written in `tokens/color/color.manifest.ts`:

- `--color-hover`, what: "A component's ground under the pointer: neutral 4, the hover step of the scale's own rule (Radix Colors, "Understanding the scale": step 3 a component's ground, 4 its hover, 5 its press)." Use: "The ground of a button, a tab, a tree item, a disclosure's summary, a calendar's day, an index row or a pagination link while the pointer is over it, read through the component's own `--<id>-hover-*` property, only under `@media (hover: hover)` so a touch does not leave it behind."
- `--color-press`, what: "A component's ground while it is pressed: neutral 5, the press step of the scale's own rule." Use: "The ground of a button, a tab, a tree item, a disclosure's summary or a calendar's day while a pointer holds it (`:active`), read through `--<id>-press-*`; also the track of an unchecked switch under the pointer, which rests at step 4 already."
- `--color-edge-hover`, what: "A control's border under the pointer: neutral 8, the scale's hovered border step (steps 6 to 8 are borders, 8 the hovered one)." Use: "The border of a text box, a select, a combo box, a date picker or a code box while the pointer is over it, through `--<id>-hover-border-color`, and a splitter's handle line hovered or held."
- `--color-accent-hover`, what: "A solid under the pointer or pressed: accent 10, the scale's hover step for a solid (step 9). The rule names no pressed solid, so a press keeps step 10." Use: "A primary button's ground and border, a checked mark, a checked switch's track and a slider's handle while hovered or pressed, through `--<id>-*-hover-*` and `--<id>-*-press-*`; on-accent sits on it."

Also the roles' `what`, `use` and `avoid` in `tokens/color/color.manifest.ts`; the note on each new property in the manifests above; the header lines in `tokens/color/color.css`, `kit/patterns/index/index.css` and `kit/blocks/nav-menu/nav-menu.css`; the comment above each new rule; the index manifest's summary and behaviour ("the scale's hover ground under the pointer"); the button's disabled state ("and draws no hover or press ground"); the matrix story's How paragraph ("under the pointer a ground takes the colour scale's hover step and a border its hovered border step, held a ground takes the press step and a solid the accent's hover step").

## Found

- Firefox keeps a link `:active` when a held pointer leaves it (it starts a drag); the test lets a link go in place with its click cancelled. With a press ground now drawn, a person may see it stay pressed in Firefox: not seen in a real Firefox.
- Two existing tests changed: the select's border assertion now moves the pointer off the box first (it rested there and drew the hovered border), and the index pattern's two hover tests read `--color-hover` for the tint.
- WebKit left the next mount `:active` when a press case's element was removed while held: the reach page now lets the button up while the host is still mounted (`letGo` in `kit/test/cases.js`); and a pointer let go at `[0, 0]` could rest on the next mount, so it now rests at a corner the host does not cover.
- Screenshots read: the matrix's button hover and press (Chromium light, WebKit dark, Firefox light press), the switch, checkbox, select and radio group rows, the menu item open under the pointer (WebKit light, Firefox dark held), both colour sheets' swatches and the colour story (light). The rest are in `shots/`, unread.

## Picks, not confirmed

- Roles rather than per-component step reads, and their names (`--color-hover`, `--color-press`, `--color-edge-hover`, `--color-accent-hover`) and fallbacks.
- A pressed solid keeps step 10: the rule gives a solid one hover step and no press step.
- A text box hovers by its border (step 8), not its ground; a text box draws no press of its own.
- The switch's track and the carousel's dots, which rest on step 4, take step 5 under the pointer.
- A selected, chosen, current or pressed (aria-pressed) item keeps its own ground under the pointer; a chosen calendar day keeps its accent.
- A button hovers by its ground only; its border stays the edge (the primary's border follows its ground).
- Menu items and options draw hover as their active state and no separate press.
- Swatch labels: the bright list, the alpha rows by their number, the tonal halves split at 500 (450 is in the light half).

## Now false in docs/STATE.md

- "Tokens … Colour": the roles count (sixteen, now twenty) and the new roles; "Role pairing": the pairs listed.
- The demo, site and check passages that say the kit draws no hover or press; "The site … `matrix`": its hover and press rows now draw their looks.
- Known gaps, "The site and the index block": the index row's hover is the hover role, not the tint; L-057's pick "the step label is ink on every swatch" is gone.

## Not done

- Menu items and options get no look or property of their own: their hover is their active state (above).
- No press look from the keys (Space or Enter): `:active` only, which a pointer makes.
- The switch's knob is unchanged (a literal white, D35); its track changes instead.
- Forced colours were not tested; touch was not driven (no step for it in `drive`, and no engine here reports `hover: none`): the static line stands for it.
- Hover and press are not listed in any manifest's `states`: they are pseudo-classes, and `states` lists custom states only; each property's note says when it draws.
- Other things a person presses are untouched: the trigger's handle, a table's sort heads, the grid's and tree grid's rows and cells, the listbox's options, the jig.
- `kit/CLAUDE.md` and `scripts/CLAUDE.md` do not mention the hover-media line, the press driver or the hover and press names: out of this layer's scope.
