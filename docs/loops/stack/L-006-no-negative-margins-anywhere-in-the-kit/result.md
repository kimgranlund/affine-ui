# L-006 result: no negative margins anywhere in the kit

Status: record.

The user's words: "no negative margins tricks", then "no negative margins kit-wide" (D42). They agreed that the button's icon pull becomes padding on the icon's side, and that the live region gets an equivalent without a negative margin.

## What was there, and how it was found

The orchestrator's list, and four the list did not have: a scan in three engines of every element and `::before`/`::after` on the scenes below found each computed margin under zero, including those a subtraction makes, which no text search can tell.

- `ui-tree-item`: the toggle's `margin-inline-start: calc(margin - label-start)` and the group's `calc(indent - label-start)`, both negative at every size.
- The App Shell sidebar body's `margin-inline-end: calc(border - padding)`.
- The jig page: `calc(var(--field-gap) - var(--group-gap))` on `.prose`, `.group > h2 + *` and `.kg-note`, plus `.tabs button { margin-bottom: -1px }`.

After the change the scan finds none. The one thing it still reports is the switch knob's `translate`, which is its travel when checked, not a stand-in for a margin.

## What changed, per site

- **`ui-button`.** The icon's pull of minus one margin became padding on the side that holds an icon, one margin less than the text's: `--button-icon-padding-inline` and `--button-sm-icon-padding-inline` replace `--button-icon-margin` and `--button-sm-icon-margin`. The gaps lose their `+ margin`: `--button-gap` is the gutter, and `--button-sm-gap` is half of it. CSS cannot see a text node, so the class marks the edges as two new states, `:state(icon-start)` and `:state(icon-end)`. Each is set from the first or last child in the button's row: text that is not white space, or an element neither hidden nor placed out of flow, with the submit part left out. A MutationObserver re-marks when the children change. A ResizeObserver re-marks, a frame later, when a style takes a child out of the row with no change to the tree (the App Shell rail hides its labels that way). The frame's delay is deliberate: marking inside the observer's callback changed a stretched button's padding there, and every engine raised "ResizeObserver loop completed with undelivered notifications" on the shell page when it crossed the dock width; the state then went stale.
- **`ui-join`.** It no longer overlaps by a border. Every child but the last drops its end border, so the later child's start border is the joint and still paints its own state (focus, pressed, primary). `--join-overlap` is removed, and `--border` leaves the manifest's tokens.
- **Card, dialog, drawer and empty.** The flex gap became a margin above each drawn child that follows a drawn child. A description directly under a drawn heading takes none. The margin is `!important` in `@layer kit`, as immune as the gap was to an unlayered `.ty { margin: 0 }` or `p { margin: 0 }`; it is restyled through each one's gap property. A popover or a dialog written inside one takes no margin and counts as no child (`:not([popover], dialog)` on both sides of the rule). Without that exclusion, the demo's "Dialog recipe" card, which holds its `<dialog>`, opened it 20px from the top instead of centred: 284px at 1280 × 900. The empty recipe's heading sets its own text size, so it gets `--recipe-empty-heading-gap` (default `var(--surface-padding, calc(24em / 18))`), with its fallback written over that size. Without it the headless line was 3px off.
- **`ui-treegrid` caret.** The `::before` is a box of no height on the line's middle, so it never makes the row taller. It draws the triangle with an outline half a caret wide, clipped by a `clip-path` whose points are lengths about that middle. The pixels are the same in all three screenshots, and the width and margins the click hit box reads are unchanged.
- **`ui-menu` submenu.** `margin-top: calc(-1 * (padding + border))` became `top: calc(anchor(top) - padding - border)` and `left: calc(anchor(right) + padding + border)`. The submenu has no `position-area`: only a menu that is not a submenu does, through `ui-menu:not(:state(end))`, which keeps the anchor-syntax line green. `flip-inline` mirrors both insets. This is the one place an anchor genuinely needs an offset.
- **`tokens/reset.css` live region and the sidebar's rail-hidden label.** `margin: -1px` became `margin: 0` with `inset-block-start: 0; inset-inline-start: 0`: one pixel at the start corner of the containing block, so it adds no scroll extent.
- **App Shell sidebar.** The sidebar pads nothing, and each part pads itself instead:
  - Every part pads one padding at its sides (the end side less the border). A popover or a dialog in the sidebar is placed by itself: it takes no padding and counts as no part.
  - A part other than the body pads one padding above when it is first drawn and below when it is last drawn, and takes the gap above it when it follows another part that is not the body.
  - The body has no margin. It pads one padding where it meets the sidebar's top or bottom and one gap where it meets another part, so its scroll box reaches the sidebar's edges.
- **Sheet recipe.**
  - A part laid label-and-body has no block padding of its own and no row gap. The label pads one part padding above, and below by the same clamp as its basis: the part padding beside its body, 0 folded, and the part padding again when no drawn body follows.
  - The body pads the part padding above and below and nothing at its sides. Its flex basis is the label's switch (0 beside, the whole line folded), because with no padding of its own a zero basis let it sit beside a full-width label at zero width.
  - What a body holds pads itself by the inset as a margin at each side: prose, lists, a bare control, a sample, the index block's search. A story's parts do the same.
  - The whole-column kinds take no margin and span the body: a grid table, a row of specimens, the index block, a story, a pair and a story's grid table. The four take-back rules (`margin-inline: calc(-1 * inset)`) and the story table's `inset-inline-start: calc(-1 * inset)` are gone. A table not on the grid is capped at the body less its two insets.
- **Site.**
  - `main#page block-index > table.index[data-grid]` is `calc(100% - reach)`, no longer `+ 2 * inset`.
  - The modal index: the dialog pads one margin less (`--recipe-dialog-padding`), its parts take that margin back as their own at the sides and at the dialog's top and bottom, and the dialog's gap is one margin less (`--recipe-dialog-gap`). That is the index's room above and below.
  - The modal's column is `(100cqw - 2 * margin) / 10`, because the dialog's content box grew by those two margins.
- **Jig page.**
  - `.prose`, `.group` and `.kgroup` space their children by margins, not a gap: a field gap under a heading, a section gap above a subheading.
  - The feature cards pad their start one margin less, and the text takes that margin as its own.
  - The tabs draw their line as a 1px ground at the row's foot instead of a border the buttons overlapped.
  - A row heading holding a `.go` button pads 8px instead of the 12px plus the button's -4px.
- **`scripts/check.mjs`.** New line: `kit: no negative margin in a source stylesheet, a page's <style> or style attribute, or a custom property a margin reads`.
  - It reads `.css` files, `<style>` blocks and `style` attributes in `.html` and script strings, under kit, tokens, site, demo and jig, not generated files.
  - It flags a negative number, a product or quotient by one, or a negative custom property that a margin reads as a whole shorthand component, through `var()` alias chains and their fallbacks. It does not follow arithmetic, so `--margin-offset: -1px` passes through `--margin`.
  - It cannot read a subtraction. The tree-item and jig cases above were all subtractions: only a browser scan finds those.
  - Fixtures: 9 forms that must bite and 4 that must stay quiet. `margin: -1px`, `margin-top: calc(-1 * var(--x))`, `calc(var(--x) / -2)`, and `--foo-margin: calc(-1 * …)` read by a margin are among the 9. `--margin-offset` read through `--margin` is among the 4.
  - Proven on the tree: with the old join overlap put back, the line failed and named `--_join-overlap`. The file was then restored.
- **Tests.**
  - `kit/test/join.test.js`: the controls touch, with one border at the joint, the later one's.
  - `kit/test/recipe-sheet.test.js`: it now measures where the text is (the label's content box, the first thing a body holds), not the body's content box. The ring test is stated as built (below).
  - `kit/test/button.test.js` has a new test of the two states: the submit part, a label taken out of flow by an ancestor's class alone, text written before the icon, a hidden label, and no ResizeObserver loop error. The button's width is set, as a stretched button's is in a sidebar.
  - `kit/test/recipe-dialog.test.js` has a new test: a dialog opened modal from inside a `ui-card`, after another child, sits where one outside sits, and a hover card inside a card keeps its own margin.
- **Guides and notes.**
  - `kit/CLAUDE.md` ("pull an icon in", and "any unlayered rule … wins", now not true of `ui-card`'s child spacing) and rule 11 of `kit/recipes/CLAUDE.md` (`margin: -X; padding: X`) were false and are rewritten.
  - So were the sheet manifest's bleed sentence and inset note, the story manifest's `--recipe-story-pair-inset` note and the story's pair comment.
  - `scripts/CLAUDE.md` is unchanged: naming the line there put item 2 over the 70-word budget, and no sentence in it was false.

## Picks, not confirmed by the user

1. **The button's side comes from the class.** The two states are computed in script, by a MutationObserver and a ResizeObserver, and they read `getComputedStyle` of each child. Before the script runs, both sides pad for text. Two icons side by side now sit a gutter apart; before, they sat a gutter less a margin apart, and no example has two.
2. **The join's joint is the later child's border.** The earlier child drops its end border. A child before the last with a definite border-box width, such as the demo's `ui-input style="width:14em"`, keeps its width, so that row is 1px wider than before. Dropping the later child's start border instead would keep the width but paint the joint in the earlier child's colour, losing a focused, pressed or primary later child's joint. Overlapping grid tracks would need per-child track sizes.
3. **`!important` on the four surfaces' spacing.** Without it, an unlayered `.ty { margin: 0 }` (the type roles) or a page's `p { margin: 0 }` beat the margin and the spacing was lost: the probe caught it on the demo. A page can no longer add its own margin-top to a direct child of a card, dialog, drawer or empty; it changes the gap property instead.
4. **A card's plain `<p>` loses its UA top margin.** Before, the browser's 1em on a `<p>` without a part was added to the gap; now the gap replaces the top margin, and the bottom margin is kept. This moves the card example "Delete project" and two demo cards by 1em: 14px at 14px text, 22px at 22px. The dialog, drawer and empty already zeroed their children's block margins, so nothing moves there.
5. **Ring room at a sheet body's start is the inset now.** That is 1px at 10px text, 5px at 14px and 13px at 22px, against a ring's 4px. At 10px a ring at a body's start is cut by up to 3px. Before, the body bled a part padding into the label's room or past the sheet's edge. The orchestrator's brief said "the scroll box must still not clip focus rings". Without a negative margin, a flex box cannot reach into the label's area, and a folded body cannot reach past the sheet. The ring test now asserts the top at every size and the start where the inset holds a ring (14 and 22px). The site never renders a sheet at 10px.
6. **The treegrid caret is drawn by its outline.** In forced colours an outline takes the system's text colour, where the background did not. This was not looked at.
7. **The submenu's vertical overflow.** With no `position-area`, a submenu taller than the room below its item overflows the viewport; it no longer slides back into it. Not measured.
8. **Names.** `--button-icon-padding-inline`, `--button-sm-icon-padding-inline`, `--recipe-empty-heading-gap`, and the states `icon-start` and `icon-end`.

## Rectangles: before and after

The probe was run on the tree before any edit, and again after, in Chromium, Firefox and WebKit. It records `getBoundingClientRect` of every element, and the scroll sizes of every scroll box, on these scenes:

- every manifest example of every component, recipe and shell at 10, 14 and 22px;
- buttons at both sizes in LTR and RTL;
- joins;
- the heading-and-description cases of the four surfaces;
- sheets at 1700 and 600px;
- the sidebar's variants;
- trees, and treegrids in RTL;
- an open submenu;
- every site route at 1280px, and eight routes at 400, 820, 1280 and 2000px;
- the modal index;
- the demo at 1280 and 400px, the shell page at 1400 and 600px, and the jig at 1280px.

The final tree, probed again in three engines after every edit, moves 5,477 boxes in Chromium; Firefox and WebKit move the same boxes, plus the rows of text that wrap differently in them. All three engines move the same boxes; nothing moves in one engine and not in another. Where the amounts differ, it is text that changed in a manifest (the button, card and join sheets), the hidden one-pixel boxes, and one Firefox fix (below). Unchanged within 1/64px:

- every button scene, at both sizes in LTR and RTL;
- the submenu, whose open state and rectangles are identical;
- every tree and treegrid scene;
- the sheets' text;
- every specimen, table and figure on the site.

What moved, and why:

- **Boxes that now carry padding; their content stays put.**
  - A sheet's label is taller by the part padding: twice beside its body, once folded.
  - A sheet's body box starts on its column line, no longer one part padding before it, so it is narrower by that padding, and its scroll width falls with it.
  - A story's box and the index block's box are one inset wider each side; their contents stay put.
  - The App Shell's head and foot reach the sidebar's edges.
- **Hidden one-pixel boxes.** The live region and the rail-hidden labels sit at their containing block's start corner.
- **The join.** The earlier child is 1px narrower (its end border). Where its width is definite, the row is 1px wider: on the demo, the "Invite" join.
- **A card's plain `<p>`.** It lost its UA top margin (pick 4): the card example "Delete project" on `#/components/card`, and the demo's cards "Tabs" and "Progress".
- **Content of the button, card, join and empty sheets.** Their Properties and States tables changed with their manifests.
- **Firefox only, a fix.** On `#/stories/every-length` and `#/stories/manifest` the story's body used to scroll sideways by 5px (scrollWidth 1067 for 1062): this is the over-wide percentage table that the old negative inset was working around. It no longer scrolls.

Screenshots, compared by pixel before and after. In Firefox and WebKit the treegrid, the tree, the buttons at both sizes and in RTL, the narrow sheet, the rail, the shell page, the jig, the modal index and the four site screenshots that were identical in Chromium are identical too; the joins differ by 2 to 9 pixels at their edges. In Chromium:

- **Identical:** the treegrid at 22px, the tree, the RTL and small buttons, the narrow sheet, the rail, the shell page at 1400 and 600px, the jig, the modal index, and the site at 1280 and 400px on `#/components/tabs` and `#/tokens/control` (and `#/stories/every-length` at 1280).
- **The default LTR buttons:** one or two colour levels on the plus glyph's anti-aliased edges.
- **The joins:** about 105 pixels of anti-aliasing at the first child's rounded start corner. Chromium paints a box with unequal border widths by another path.
- **`#/components` at 1280 and 400px:** only the join's new summary text.
- **`#/stories/every-length` at 400px:** three anti-aliased pixels.

The probe, its JSON in three engines and the screenshots are in the session's scratchpad (`L-006/` under it), which a reboot clears.

## Recorded, not changed

- **The sheet's rule.** It is still a `::before` placed at `top: calc(-1 * rule-width)` in the part's transparent top border: a negative inset, not a margin, and older than this layer. The site's rule walk and the sheet's tests read that pseudo-element's `left` and `right`, so changing how it is drawn changes the check too.
- **Headless fallbacks.** In the card, the dialog and the drawer, a direct child with a text size of its own (a heading that follows another child) takes the gap in its own `em` when the token files are absent. Only the empty recipe's heading, which follows its media by design, was given a fallback written over its size; no example of the other three puts a child before the heading.
- **What a sheet body holds.** Bare text written directly in a body gets no inset; each inline element written directly in it takes the inset at each side of its own box.
- **Scope.** `tokens/reset.css` (the live region) is outside the Scope line of `brief.md` (kit, site, demo, jig and the two scripts). The orchestrator's brief for this run named it.
- **The submenu's flip.** `flip-inline` at the viewport's right edge was not driven.

## Check

Every figure here was counted from the run's own output.

- **`npm run build`:** it built every file.
- **Full `node scripts/check.mjs`** (on the tree before four manifest notes and two comments, which are text only): exit 0, "all checks passed".
  - 6,603 `pass` lines, 0 FAIL, 0 skip.
  - Chromium 2,073, Firefox 2,072, WebKit 2,072.
  - 4 `stale`: the site, the demo and the jig against their published hashes, and the rename counts in `docs/vocabulary.json`.
- **After those edits, `npm run build`, then `node scripts/check.mjs --only site,recipe-sheet,recipe-story`:** exit 0.
  - 623 `pass` lines, 0 FAIL, 0 skip; 79 in each engine.
  - The same 4 `stale`.
- **Earlier, after the test rewrites:**
  - `--only` for button, card, join, menu, treegrid, tree, tree-item, the recipes sheet, dialog, drawer, empty, story, specimens and index, block-index, shell-app and live: exit 0, 318 lines in each engine.
  - `--only site,pages`: exit 0, 66 lines in each engine.
- **Each new test bites, in all three engines.**
  - With the button's ResizeObserver removed, the button test failed: "the label placed out of flow: the icon is at both edges: expected [true,true], got [true,false]".
  - With the observer marking inside its own callback, the button test failed: "back in flow: the end holds text again: expected [true,false], got [true,true]".
  - With the card's exclusion of popovers and dialogs removed, the dialog test failed: "expected [284,543.484375,"284px"], got [20,543.484375,"20px"]".
  - Each passes with the code restored.
- **On the final tree,** after the popup exclusion, the deferred marking and the guide edits: `npm run build`, then `--only button,card,join,menu,treegrid,tree-item,recipe-sheet,recipe-dialog,recipe-drawer,recipe-empty,shell-app,site,pages`, which includes the static sections. Exit 0: 1,121 `pass` lines, 0 FAIL, 0 skip, 245 in each engine, and the same 4 `stale`. The full check above predates these edits.
- **The shell page crossed the dock width** (1400, 600, 1400, 600px) in three engines: every nav button marks icon-start and icon-end in the rail and icon-start alone docked, and no page error is raised.

## Not done as the brief asked

- **Same pixels, three places.**
  - A card's plain `<p>` loses its UA top margin: 1em, 14px at 14px text (pick 4).
  - A join whose earlier child has a definite width is 1px wider (pick 2).
  - At 10px text the start of a focus ring at a sheet body's edge is cut by up to 3px (pick 5); the brief said the scroll box must still not clip focus rings.
- **A full check after the popup exclusion and the deferred marking.** Only the named lines above ran on the final tree.

## Not verified

- Nothing was looked at by eye in Firefox or WebKit: the screenshots are Chromium's. The other two engines were compared by rectangles only.
- Forced colours, for the treegrid caret's outline.
- A submenu taller than the room below its item.
- A real pointer over the App Shell rail switching while the page is open. The test drives the label out of flow by a style; the shell page probe saw it at load.
- The batch's full check on a clean snapshot. The full check above ran in this tree, which also holds L-008's uncommitted log and queue edits.
