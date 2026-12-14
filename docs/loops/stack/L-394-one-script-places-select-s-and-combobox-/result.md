# L-394 result: one script places select's and combobox's list in every engine (D194)

Built in `.claude/worktrees/stack-L-394`, uncommitted. Scope: select, combobox, `popup.js`'s header, `kit/test`.

**Built.** `kit/components/select/side.js` places the open list from the box's rectangle in px, in every engine and direction: below when the whole list fits, above when only there,
else the roomier side, capped to its room with a least height of 0 (so it stays inside the viewport); start edge the box's (end edge when the list's computed `direction` is rtl), clamped to the viewport.
The zoom in force is the list's rectangle over its computed width (`lengths()`), divided out; the viewport is `visualViewport`. Re-measured in a frame by a ResizeObserver (list, box), a MutationObserver
(options), window and visualViewport resize and capture-phase scroll; all stopped, and the inline style given back, when it closes. The CSS tries, the rtl inset branch, the `-webkit-nbsp-mode` branch and the
`[flush]` capped pair are gone; the base rule keeps the one-row least height. The select's guard now needs the point to lie over the option as well as over the box, so a scripted `option.click()` picks.

**Tests.** `select-popup.test.js`: one table (select and combobox, ltr and rtl, four viewports, box at high, low, top, bottom, left and right edge) holding off the box and inside the viewport, D186's side, every row in view and
answering at its centre, click and tap picks, nothing picked from the box (click, 1px slip, tap, second click), chosen row in view on opening; then while open: options added, resize, page scroll, root and ancestor zoom 0.5 and 2,
a combobox filtered to one row (one row tall) and back. The sheet is `block-dialog.test.js` (Firefox's pin removed). Old L-388/D190 per-row and root-zoom tests were absorbed; `select.test.js` counts five listeners while open.

**Red first, at the base (final test file, base sources), `--only select-popup`, 102 FAIL lines:** (1) no try fits at an edge, the list over the box: "box at its right edge ... got [false,true,true,true,true]" 8 per engine;
(2) rtl runs off screen: "list -120..120 x 165..415 ... [true,true,false,false,true]" 8 in Chromium and Firefox; (3) side measured once: "resized to 250 ... [false,...]" and "scrolled to ..." in WebKit 12, Chromium 8, Firefox 4;
(4) chosen row out of view: "the chosen row is in view when it opens" 4 in Chromium; note 7: "one row tall (160 of 40)" in all three. Logs: scratchpad `l394/old.full.log`.

**Green:** `--only select,select-popup,block-dialog`: 1371 passes in three engines; the brief's list and `--static`: see the report. **Mutations (each red in Chromium, Firefox, WebKit):** side.js off (139 FAIL per engine),
re-measure off (14), zoom division off (16), guard off (1: the cover test).

**Remains.** A box below the fold, opened by a script, is placed against its own rectangle (off screen with it). A room under one row on both sides gives a list shorter than a row. Firefox's own tokens at root zoom 2
lay the box 172px tall (a Firefox `em` quirk, not placement); the list is placed right against it. `visualViewport` under pinch zoom is untested.
