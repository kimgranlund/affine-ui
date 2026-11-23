# roving-fix: two regressions of structures-2-fix, and what the reviewer found beside them

Status: record of the fix lane after `structures-2-fix`, 2026-11-23.

## Changed
- `kit/core/roving.js`: Left and Right read the direction of what lays the items out: the item's parent (a cell's row, which inherits the table's), root in active mode. An item's or cell's own `dir` no longer reverses the keys; a `dir` on a table, a row or root does. Header sentences reworded. `gridNav` takes `parts?: (el) => boolean`, the elements whose `style` or `class` count for the tab stop (default every element, as before); its observer ignores a style or class write elsewhere. Sentences about the mark and `tabStop()` corrected.
- `kit/components/grid/grid.js`: passes `parts` (the table's parts, `PARTS`) to gridNav; the grid's own observer ignores a `tabindex` write on its own table's cells (`#ownCell`), so a ui-grid or ui-treegrid inside a cell no longer loops with the outer grid: the outer grid keeps the inner cells at -1 (they carry `data-tabindex="roving"`, as a radio group's items do), the inner one does not write them back. A focused control inside a cell that is taken out and put back (a sort) gets focus again, not its cell. Header and comment sentences corrected (`tabStop()`, not `press()`).
- `kit/components/treegrid/treegrid.js`: the open and close keys read the row's direction, not the cell's; header says so.
- Tests: `kit/test/roving.test.js` (+4, one renamed: it set `dir` on the row, so "of the cell's row"), `grid.test.js` (+5), `treegrid.test.js` (+1).
- `docs/loops/structures-2-fix/result.md`: lines 6, 7 and 25 corrected.

## Proofs (red on the old source, green now; three engines)
Old source = main's `roving.js`, `grid.js`, `treegrid.js` with the new tests, in this tree.
- Item 1: roving "container, not of one item": got [1,0,1]; gridNav "row, not of one cell": got x1,x0,x1; grid "row's direction": got c2-1,c2-0,c2-1; treegrid "own dir ... still opens on Right": `expanded` stayed empty. With line ~130 put back to `rtl(target)` the roving test is red in Chromium (and the others). Kept green: `dir` on the table (grid test, treegrid's "a dir on the table itself") and on root.
- Item 2: the suite page never finishes on the old source (60 s bound, "a test or a component hangs"), so the nested test was left out of the run that read the other reds. On the new source: settles (zero tabindex writes after the first settle, under 200 in all), Tab order "outer first cell > after", Enter enters the inner grid and its keys work, Escape back. Both ui-grid and ui-treegrid in a cell.
  Other roots: a roving root inside an item of another (roving test "a roving root inside an item") settles with one stop each; it passes on the old source too (roving's observer does not watch `tabindex`; only ui-grid does). Tabs in a panel and a toggle group in a menubar item are not that loop and were not driven beyond this.
- Item 3: roving "a style or class change counts only on the parts named" got 2 re-reads (expected 0); grid "a style or class write inside a cell re-reads nothing" got 32 `checkVisibility` calls. A class on a row still re-reads (both tests).
- Item 4: removing `'style'` or `'class'` from the grid's observer filter, or the `PARTS` check in `#onRecords`, was not caught in Chromium (focusout mends a hidden focused row there) and is in Firefox and WebKit: grid "the focused row hidden by a style or a class" and "a row hidden by a style, a class or visibility" fail in both for each of the three mutations (the PARTS one by the re-read count test). None of the lines was removed.
- Item 5: grid "a sort while focus is on a control": got the cell `c2-1`, expected `b2`.
- Item 6: sentences only.

## Picks (not confirmed)
- gridNav's `parts` defaults to every element: a plain `gridNav` caller keeps the old reach; only ui-grid narrows it.
- The treegrid's caret hit box still reads the cell's own direction (the caret is drawn on the cell's inline start).

## Not done
- The nested grid is entered by Enter like any control; it is not one tab stop in itself, it has none (all its cells sit at -1).
- No screen look; a hide by a stylesheet rule is still unseen until the next key.
