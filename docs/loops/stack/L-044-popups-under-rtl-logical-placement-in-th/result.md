# L-044: result

Status: record.

Popups under rtl and the grid's row recovery, built; the nested nav panels left as they were, with the reason (section 5), in the main checkout at 25b0cbf, uncommitted. Each section says what changed, its tests and the mutations run (each restored after, the tree compared byte for byte with the built files). The check, the screenshots, the picks and what is now false in `docs/STATE.md` are at the end.

## 1. Measured first

A probe (Playwright, outside the repo, in the session's scratchpad) opened every popup of the kit at 14px in a 1000 × 700 viewport, its anchor 40px from the left or the right edge, at the top and 20px from the bottom, under `dir="ltr"` and `dir="rtl"`, in the three engines, and compared its box with its anchor's. Under rtl before this layer:

| Popup | Chromium | Firefox | WebKit |
|---|---|---|---|
| popover (below, above) | as in ltr: from the anchor's left edge, running right | anchor near the left: drawn at x = −650 to −380, off screen; near the right: as in ltr | as Chromium |
| popover (start, end) | as in ltr: start left of the anchor, end right | near the left: x = −614, off screen; near the right: flush at x = 0, far from its anchor | as Chromium |
| tooltip (above, below, start) | as in ltr | near the left: x = −788 (start −753), off screen; start near the right: x = 0 | as Chromium |
| hover card | as in ltr | near the left: x = −750, off screen | as Chromium |
| menu | as in ltr | near the left: x = −770, off screen | as Chromium |
| submenu | to the right of its item | with its menu, off screen | to the right of its item |
| menubar's menus | as in ltr | near the left: x = −800, off screen | as Chromium |
| context menu (openAt) | its left edge at the point, running right | the same | the same |
| select list | mirrored already (`place()` in `kit/components/shared.js` writes the inline-start inset) | mirrored | mirrored |
| combo box list | as in ltr | near the left: x = −710, off screen | as Chromium |
| date picker's calendar | as in ltr | near the left: x = −700, off screen | as Chromium |
| preview pattern | right of its anchor, as in ltr | the same | the same |

So every area popup was wrong under rtl in every engine (unmirrored in Chromium and WebKit, off screen in Firefox with its anchor near the left); the context menu and the preview were unmirrored in all three; the select alone was right. After this layer the same probe reads every rtl box as the mirror of the ltr one in the three engines, with three exceptions, all recorded below: the ltr area's own corner rule, WebKit's anchored-inside-a-moved-popup gap, and the hover card's text a fraction of a pixel narrower under rtl with a comma and a full stop (bidi).

## 2. Placed logically

- **The rule** (`kit/core/popup.js`, header): an area only under `:dir(ltr)`; under `:dir(rtl)` one `anchor()` inset per axis, mirrored, and no `position-area`. The ltr rules are unchanged in value: each `position-area` rule is now scoped `:dir(ltr)`, since the static anchor line refuses `position-area: none`. The rtl rules:
  - below and above (popover, tooltip, hover card, combo box list, date picker's calendar, a menu and the menubar's menus): `top: anchor(bottom)` (or `bottom: anchor(top)`) and `right: anchor(right)`, the offset as before; fallbacks `flip-block`, then `--ui-<id>-flush` (`right: auto; left: 0`, flush with the viewport's left edge, as the ltr area slides to its right), the same flipped, then `--ui-<id>-slide` (`top: auto; bottom: 0`, where it fits neither below nor above, over its trigger, as the area slides) and `--ui-<id>-slide-flush`.
  - start and end (popover, tooltip, hover card): start is right of the trigger (`left: anchor(right)`), end left of it (`right: anchor(left)`), its top at the trigger's; fallbacks `flip-inline`, then `--ui-<id>-up` (`top: auto; bottom: 0`) and it flipped.
  - a submenu: `left: auto; right: calc(anchor(left) + padding + border)`, keeping ltr's `flip-inline`, `--ui-menu-slide` and their pair.
  - a menu at a point: `openAt` writes its left edge at `point.x − width` under rtl, so its right edge is at the point (`menu.js`); the context menu's Shift+F10 point is the target's right edge under rtl (`context-menu.js`).
  - the preview pattern: a mirrored set, `right: anchor(left)` and five `@position-try --pattern-preview-rtl-*` rules, each one inset per axis (the capped ones keep `top` and `bottom` on the block axis: a second probe with content taller than the room found them mirrored in the three engines, and a test holds it).
- **Keys:** a submenu opens on Left under rtl and closes on Right (`menu.js`, read by `:dir(rtl)` at each key, as the CSS reads it). In a menubar, Left on an item with a submenu opens the submenu; on any other item it is the bar's (the next menu), and Right in a submenu closes it before the bar moves.
- **`:dir()`, not `direction`:** both the CSS and the scripts read `:dir()`, which follows the `dir` attribute; a `direction` set by CSS alone is not seen (as the join's D49), said in each manifest.
- `flip-block` and `flip-inline` on these insets were right in the three engines. A first submenu written with its own `@position-try` instead of `flip-inline` was no better in WebKit (below), so `flip-inline` stays.
- Manifests: the side value notes of popover, tooltip and hover card name start and end as logical sides; "Not mirrored in right to left" and the "Known limits: start and end are left and right" sentences are gone; the combo box's, the date picker's, the menu's, the menubar's and the context menu's "not supported" sentences now say what rtl does. `kit/patterns/CLAUDE.md` rule 13 names rtl.
- **Tests** (`mirrored()` and `MIRROR_CASES` in `kit/test/harness.js`): mount the popup with its trigger at a place under ltr and at the mirror place under rtl and want the rtl box at the mirror of the ltr box, from the start, at the end edge (flushed) and near the bottom (flipped), in three engines. One per family: popover (four sides), tooltip (four), hover card (four, and fits neither under rtl), menu (the menu, the submenu, mid-page submenu against its parent's left border), menu keys under rtl, `openAt` under rtl, context menu (a right click and Shift+F10), menubar (its menus, and Left, Right and Right again in a bar menu with a submenu), select, combo box, date picker, preview pattern (beside, at the end edge, near the bottom, and capped under its anchor at the end edge and mid-row).
- Mutations, each red in Chromium, Firefox and WebKit unless named:
  - every source file of the layer back at HEAD, the tests kept: every new test red in three engines but the select's (right before the layer: `place()` was already logical, and `kit/components/shared.js` is out of scope, so its test cannot be shown red);
  - the popover's rtl fallbacks cut to `flip-block`: the popover test red at the end edge (x = −178);
  - the hover card's slide fallbacks removed: its fits-neither rtl test red;
  - the combo box's flush fallbacks removed: its test red at the end edge;
  - the popover's start-side `--ui-popover-up` removed: red near the bottom;
  - the tooltip's rtl start rule disabled: red from the start;
  - the submenu's rtl rule removed: the menu test red mid-page (the mirror cases alone pass by `flip-inline`, so the mid-page line is there to catch it);
  - the submenu keys put back to Right and Left: the menu keys test and the menubar test red;
  - `openAt`'s rtl `point.x − width` removed: the openAt test and the context menu's right-click line red;
  - the context menu's Shift+F10 point put back to the target's left: its Shift+F10 line red;
  - the preview's rtl capped fallbacks swapped for the ltr ones: the capped preview test red at the end edge (x = 34 where 5 was due).

## 4. Grid row recovery

- `ui-grid`'s focusin now records a focused `tr` of its own table as it does a cell (`#where` finds a tree grid's row as its row's lead in `cells()`), so `#recover` gives focus to the row now at its place (the next drawn row), else the last (the one before), when a script removes or hides the focused row (the `hidden` attribute, `display: none` or `visibility: hidden` by a style, `display: none` by a class).
- Found and fixed with it: in Chromium a hidden focused element is blurred late, so a focusout from an earlier recovery ran its microtask after the grid had already moved focus back in, and cleared the grid's record of the new focus: a second hide then lost focus to the page. The focusout microtask now returns at once when focus is inside the grid again. This was so for cells too.
- Test: "a focused row removed or hidden by a script (hidden, display or visibility by a style, a class) gives focus to the next drawn row, the last one to the row before" (`kit/test/treegrid.test.js`). Mutations: the row branch of focusin removed, red in three engines (removed: body); the focusout guard removed, red in Chromium only (the style hide after a hidden one: body), green in Firefox and WebKit, which blur at once.

## 5. Nested nav panels: not built, and why

- Built first as the bar's panels are: each nested panel anchored to its own summary (`anchorPopup`) and placed by the same anchor() insets and fallbacks, `position: fixed` in its parent's layer, with a test (1600px narrowed to 380px while open, both directions) that was red in three engines on the old code and green on the new.
- Then a probe (a bar panel near the viewport's end, so it takes its `--block-nav-menu-from-end` fallback, and a short nested panel that fits on its base rule): Chromium and Firefox put the nested panel under its summary (offset 0 in both directions); WebKit put it 174px off, in ltr and rtl, because WebKit places a box anchored inside a popover that a fallback moved against where that popover would be before its fallback (Found). The test could not see it: the flush fallbacks ignore the anchor's inline place, and every bar fallback keeps the same top. A bar panel takes a fallback on any narrow screen, so this would have been a regression in WebKit.
- So the nested panels are as at the base: a box under its item inside its parent panel, kept inside the viewport by a measure when it opens (`fit` in `nav-menu.js`: its width capped, shifted inline by what it would run over), right in the three engines (the same probe: offset 0 in each); a resize while it is open does not move it. CSS cannot do it without anchoring the nested panel to its summary, which WebKit misplaces as above; a resize listener the brief rules out. The nav menu's files are unchanged, and the test is gone with the change.

## Check

- `npm run build`: exit 0. `npm run check:static`: exit 0, 371 passes, 0 FAIL, 0 skip.
- `npm run check`, the last run, on the tree as left (after every source and test edit, the nested nav panels back at the base; only this file written after): exit 0, "all checks passed", 6,985 passes (Chromium 2,205, Firefox 2,204, WebKit 2,204; 45 more than `green-22`'s 6,940), 0 FAIL, 0 skip. Three `stale` lines, expected after a build: the site (`published: "019f282428a9af0b"` after republishing), the demo (`"acc287723fde1e46"`) and the Runs board (2 rows behind).
- Earlier runs: partial runs (`node scripts/check.mjs --only …`) red first on the popover's and hover card's mirror tests (an ltr area's corner, a sub-pixel text width: the tests changed, see Found) and on the grid row test in Chromium (the late blur, fixed in the grid), then green; one full run green (6,985) with the anchored nested nav panels, before the WebKit probe sent them back.

## Screenshots read

Saved in `shots/` beside this file, each named by family, `rtl`, width 1000 and engine, at 14px under `dir="rtl"`: popover (below and side start), tooltip, hover card, menu with its submenu, a menu at the viewport's left edge, context menu, menubar, select, combo box, date picker, preview, and a nested nav panel (retaken after the nav menu went back to the base code), each in Chromium, Firefox and WebKit (39 files).
Read: the menu and submenu in Firefox (the menu from Edit's right edge, Send to's submenu to its left against the border, its first row level), the popover in WebKit (under Share from its right edge), the date picker in Firefox (the calendar from the box's right edge), the context menu in Chromium (its right edge at the point), the combo box in WebKit, the tooltip in Chromium (above Save, right edges level), the menubar in WebKit (File's menu from its right edge), the preview in Firefox (left of its row), the menu at the left edge in Firefox (flush at x = 0, on screen), the hover card in Chromium, the select in WebKit, the popover's start side in Chromium (flipped to the left, since 300px to the right is short of its width), the nested nav panel in Firefox (the anchored build) and WebKit (the base code, retaken), each under More products from its right edge, one margin down. Every one on screen and mirrored.

## Picks, not confirmed

- Under rtl a menu at a point runs to the left of the point (as a right-to-left platform's context menu does), and Shift+F10 opens it at the target's right edge.
- `start` and `end` on popover, tooltip and hover card are now logical (start is right of the trigger under rtl): a change for a page that set `side="start"` under rtl to mean left.
- The rtl fallbacks copy what the ltr area does by itself (flush at the viewport's edge, slide over the trigger when it fits neither side), and write it as `@position-try` names per component (`--ui-<id>-flush`, `-slide`, `-slide-flush`, `-up`).
- `:dir()` and not the computed `direction` decides the side, in CSS and in script.

## Now false in docs/STATE.md

- Not verified, RTL: "The menus, the menubar's menus, the tooltip, the hover card, the trigger's panel, the combobox's list and the date picker's calendar popup place by physical sides (the combobox's manifest says it is not supported), and no popup was measured under `dir="rtl"` past one run." Every kit popup now mirrors under rtl, measured and tested in three engines (the trigger's places stay unmirrored, L-043's pick).
- Known gaps, `kit/core/popup.js`: "under `dir="rtl"` the engines place it differently (one run)". Settled: one inset per axis under rtl.
- Known gaps, menus 2: "the menubar's menus are physical, so it does not support rtl". Gone.
- Known gaps, overlays 2: "the tooltip and hover card place by physical sides". Gone.
- Known gaps, dates: "the date picker's popup places by physical sides and was not driven under `dir="rtl"`". Gone.
- L-043's result, "Gaps": `ui-grid`'s recovery for a focused tree grid row is built.
- "`npm run check:static` on this tree: 371 passes": still 371.

## Found, for the records

- **An ltr area's corner rule.** At the end edge's bottom corner (anchor near the viewport's right and bottom), an ltr `position-area` popup does not flip above: it slides over its anchor, and a side `start` popup at the start edge's bottom corner slides over its trigger instead of flipping inline. The rtl insets flip there (better), so ltr and rtl differ in those two corners; the tests leave those corners out. Ltr was kept as it was, as the brief asked; moving ltr to insets too would end the difference.
- **WebKit and a box anchored inside a popup that a fallback moved.** WebKit places it against where the outer popup would be before its own fallback. Anything anchored inside such a popup is touched: a submenu whose menu was flushed (rtl, anchor at the left edge) or flipped above (ltr or rtl, near the bottom) lands over or beside the wrong place (rtl: x = 49.6 where 150 was due; ltr near the bottom: 630 where 575); a nested nav panel anchored to its summary, 174px off (section 5); a tooltip or a combo box list inside a popover on a fallback would be too (not measured). Under rtl the flush at the left edge is a fallback, where ltr's slide is the area's own, so WebKit meets it at the start edge only under rtl. Not fixable by the inner box's CSS (a submenu's own `@position-try` was as wrong as `flip-inline`). `docs/STATE.md` already lists what looks like the same fault ("in WebKit a third-level submenu under a flipped second level lands over the first menu"). The menu test runs the submenu's end-edge case in Chromium and Firefox only, and says why.
- The brief put the select's side in `popup.js`'s `place()`; it is `place()` in `kit/components/shared.js`, out of scope and already right, so nothing of the select changed.
- In Chromium a hidden focused element's blur comes late (above); `ui-grid` had the same gap for cells: a second hide after a recovery lost focus.
- `kit/CLAUDE.md` (out of scope) says nothing about rtl placement; `popup.js` and `kit/patterns/CLAUDE.md` do.
- Consumer-visible for the 0.34.0 list (D71): `side="start"`/`"end"` logical under rtl; a submenu's Left and Right swapped under rtl; `openAt` under rtl.

## Added by the orchestrator

- The submenu's chevron still pointed right under rtl in the screenshots (`menu-rtl-1000-webkit.png`). `menu-item.css` now mirrors its glyph under `:dir(rtl)`, and the menu's rtl keys test asserts it both ways; with the rule removed that test is red in Chromium, Firefox and WebKit.

## Not done

- Item 5, the nested nav panels: not built (section 5 says why and what they do).
- The ltr corner difference above is recorded, not changed.
- WebKit's nested-anchor placement is an engine gap, recorded.
- Screen readers, touch and a real Safari were not used; rtl was driven with `dir` on a wrapper, never with a CSS `direction` alone.
- `git` was run read-only (`git status`, `git show HEAD:<file>` to restore the base for the mutation runs); nothing was committed.
