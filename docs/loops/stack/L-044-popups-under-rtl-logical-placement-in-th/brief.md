# L-044: Popups under rtl: logical placement in three engines, grid row recovery, nested nav panels on resize

Status: record.

Why: L-043 found the root cause behind the known gap "the menus, the tooltip, the hover card, the combobox's list and the date picker's calendar popup place by physical sides" (`docs/STATE.md`, Not verified, RTL; Known gaps, `kit/core/popup.js`): under `dir="rtl"` Firefox puts a `position-area` box, and a box held by two `anchor()` insets on one axis, at or past the viewport's left edge; one `anchor()` inset per axis is right in Chromium, Firefox and WebKit. The trigger and the nav menu were moved to one inset per axis; every other popup still uses an area. `kit/core/popup.js` says right to left "is not settled". This layer settles it for the whole kit. Not asked by the user in these words: the orchestrator's pick under the standing goal (finish the roadmap, root causes first); the two follow-ups are L-043's "Not done".

Scope: `kit/core/popup.js`; the popup families `kit/components/{combobox,date-picker,hover-card,menu,menu-item,context-menu,menubar,popover,tooltip,select,option}`; `kit/components/{grid,treegrid}`; `kit/patterns/preview`, `kit/patterns/CLAUDE.md`; `kit/blocks/{nav-menu,index}`; `kit/test`; `demo`; `site`; `scripts/check.mjs`, `scripts/site-check.mjs`. A file outside it: stop and report a plan defect.

## What to build

1. **Measure first.** For every popup of the kit (menu and submenu, context menu at a point, the menubar's menus, popover on each `side`, tooltip above and below, hover card, select list, combobox list, date picker's calendar, the preview pattern), probe its box against its anchor under `dir="ltr"` and `dir="rtl"`, near the start and the end of the viewport, in Chromium, Firefox and WebKit. Record a table in `result.md`: which are wrong today, where.
2. **Place logically.** Under rtl each popup mirrors: what opens from the anchor's left edge running right in ltr opens from its right edge running left; a submenu opens to the left; the flip fallbacks mirror too. Use one `anchor()` inset per axis (`left: anchor(left)` / `right: anchor(right)` chosen by `:dir()`, and `@position-try` fallbacks written the same way), as `kit/blocks/trigger/trigger.css` and `kit/blocks/nav-menu/nav-menu.css` now do. Keep the ltr placement exactly as it is (the geometry tests must not move), unless it uses two insets on one axis or an area that the probe shows wrong. Where a family's code computes a side in JS (`popup.js`'s `place()`, the select list, the menu's submenu), read the direction with `:dir()` / `getComputedStyle(...).direction` at the open.
3. **`kit/core/popup.js`'s header** states the rule (one inset per axis, mirrored by `:dir()`; no `position-area` for a popup that must work under rtl) in place of "Right to left is not settled". `kit/patterns/CLAUDE.md` likewise where it names `position-area`. Each family's manifest stops saying rtl is not supported where it now is (the combobox's says so).
4. **Grid row recovery.** `ui-grid`'s focus recovery (`#recover`) also gives focus back when a focused row (a tree grid row, L-043) is removed or hidden by a script: to the next shown row, else the previous, as it does for a cell.
5. **Nested nav panels.** A panel nested in a panel of `block-nav-menu` follows a resize as the bar's panels do (CSS, no resize listener), or say why it cannot and what it does instead.

## Proof

- Each family has a test under rtl that fails without the change, in three engines (a test that only Firefox can fail is fine, say so). Say which mutations you ran.
- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- Screenshots in `shots/` (git ignores it): each family open under rtl at 14px in the three engines. Read at least one per family; say which.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
