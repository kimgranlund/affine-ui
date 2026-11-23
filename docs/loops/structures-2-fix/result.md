# structures-2-fix: the reviewer's findings on ui-grid, ui-treegrid and roving.js

Status: record of the fix lane after `structures-2`, 2026-11-23.

## Changed
- `kit/core/roving.js`: `tabStops` remembers the items it wrote and resets one that left `items()` (and is still in root) to -1, so exactly one item is the stop after any change; its observer also watches `style` and `class`; its first write marks an item `data-tabindex="roving"`; Left and Right read the direction of the event's target (a cell or row), not root (wrong: an item's own dir then reversed the keys; `docs/loops/roving-fix/result.md` reads the container's). Header updated.
- `kit/components/grid/grid.js`: `drawn` passes `visibilityProperty: true`; the observer watches `style` and `class` (the grid's own observer counts them only on the table's parts and the grid; gridNav's observer then still re-read every cell on any style or class change under the grid, which `docs/loops/roving-fix/result.md` filters); a focused cell taken out and put back gets focus again (`#removed`, `#drain`); a tabindex marked `kit` or `roving` is the kit's, not the author's; the 0-to--1 workaround is removed.
- `kit/components/treegrid/`: the element writes `data-level` (level, at most 8) and the CSS indents by it; Right on a parent with an empty key is not prevented and moves on; direction read from the cell; `expand`/`collapse`/`toggle` by key find the first parent, not an earlier leaf. Manifests and headers say so.
- Tests: `kit/test/roving.test.js` (+5), `grid.test.js` (+4), `treegrid.test.js` (+4), `beforechange/treegrid.js` (script click now at clientX inside the caret box).

## Proofs (red on the old source, green now; all three engines unless noted)
Old source = the base's `roving.js`, `grid.js`, `treegrid.*` with the new tests, in a copy of this tree.
- Item 1, 2, 5: roving "style or class hide" (got Item 2, the hidden stop); roving "left out while drawn" (got [0,0,-1,-1]); gridNav "one tab stop" (got ["00","01"]); grid "a row hidden by a style, a class or visibility" (stop on an undrawn cell).
- Item 3: grid "a row moved (a sort)": got body.
- Item 4: grid "a radio group or tabs in a cell": Tab order got cell, inside, after; roving "marks the item".
- Item 6: with `if (event.detail === 0) return;` removed, the beforechange row "a script's click() on a parent opens nothing" fails in three engines (it passed before).
- Item 7: treegrid "levels 2 to 8 ... deeper than 8": level 9's caret margin 1px, expected 92.
- Item 8, 9, 11: treegrid "empty key moves", "a dir on the table", "expand of a key opens the parent".
- Item 9 gridNav: "follow the direction of the cell".
- Item 10: window.scrollBy: with the call removed, "a click on a cell half out of the viewport" fails in three engines (a key's own focus scrolls the page natively, so the test uses a click).
- After the core fix the grid's workaround is gone; its hidden-and-shown test and the treegrid's folded-row test stay green.
- Run: `npm run build`, `check:static` green; `--only grid,treegrid,roving,radio-group,tabs,menu,menubar,listbox,tree,toggle-group,beforechange,conformance`: exit 0, 777 passes in each engine, 0 FAIL, 0 skip.

## Picks (not confirmed)
- The mark is `data-tabindex="roving"`, not `"kit"`: with `"kit"`, `tabStop()` (components/shared.js; toggle-group's buttons) takes the mark as its own and writes tabindex 0 again (ui-toggle-group went red). `tabStop()` writes a tabindex only where the mark is `"kit"`, so it leaves a `"roving"` item alone.
- `data-level` instead of attribute selectors on `aria-level`: one selector cannot say "9 and more", and it makes a non-numeric aria-level indent as level 1. A page's CSS may rely on neither.
- A hide by a stylesheet rule or media query stays unseen until the next key, focus or observed change; said in the grid's manifest and header. No repair on focusin/keydown (a hidden stop cannot take focus anyway).
- roving's observer now also reruns on any `style` or `class` change under root (cheap; the effect writes only on a difference). A kit control that animates style under a roving root reruns it per change.

## Not done
- Item 10's caret `margin-block` in Firefox: removing it changes no row height in Firefox (14px either way at 10px text), so no height assertion can bite there; Chromium and WebKit's already do.
- Item 12 (conformance `roleOf`): left, as told.
- Enter-to-toggle on a parent's first cell: not added.
- `docs/loops/structures-2/result.md` line 14 still says CSS reads no number from aria-level (now `data-level`); a shared record, left to the orchestrator.
