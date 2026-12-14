# L-398 result: the fixes for L-394's fifth review (D197)

Built in `.claude/worktrees/stack-L-398`, uncommitted. Scope: select, combobox, dialog block, `kit/test`, `docs/code-rubric.md`.

**Built.** `side.js`: `sidePopup(list, box, onMove)`. (1) D197: an IntersectionObserver with `root: document` and a root margin that hugs the box (floored insets, 21 thresholds), rebuilt after each placement. It only wakes the script, which compares the box's rectangle with the one placed against: another zoom, or the same size at another origin, is a move (`onMove`: the owner closes); another size alone is a resize (re-placed). A scroll or a window or visual-viewport resize since the placement is never a move. The scroll event can come a frame after the layout it follows, so a move is judged again two frames on, and a placement in between drops that check. A placement another cause asked for does not absorb a move. (2) Pinch: room and clamp are the visual viewport's band (size at its offset); a list above sets `top` from its height, not `bottom`, so no layout-viewport size is needed. (3) The MutationObserver is removed (a changed list changes size; a capped one has nothing to re-place); `resize.observe(box)` and `min-height: 0` are pinned by tests.

**Tests** (`select-popup.test.js`, select and combobox, three engines): five moves close the list and a click on the box picks nothing; a rtl box that narrows re-places its list and a page scroll keeps it; a tiny viewport holds the list inside it; a pinch of 2 (below, above, against the right edge; a stand-in `visualViewport`, since suite pages cannot pinch); a script's `option.click()` after a real press on a box over (0, 0) picks.

**Red on the base `side.js`** (Chromium, Firefox, WebKit each): all 10 moves, 6 pinch. **Mutations, each red in all three:** move watch off (8 of 10; zoom closes through the placement check), pinch offsets off (4), `#covers` off (1), `resize.observe(box)` off (2), `min-height: 0` off (2).

**Real pinch** (Chromium, CDP, `vv2.mjs`): main puts a list 105px below its box, 45px visible; now one margin, inside. Firefox and WebKit were not pinched (no such control).

**Remains.** `.claude/rules/measured-states.md` has a line over 70 words (a static FAIL on the base). `popup.js`'s header still says the options are observed.
