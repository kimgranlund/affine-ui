# left-flaky: the result

Four timing tests that failed once each on 2026-12-21 under a load of 35 to 130 (18 cores). Built 2026-12-21. Nothing committed. One test is fixed. Three did not go red under load and are left as they were, each with its cause as read and a proposed diff in `proposed/`.

## How the load was made
- Burners: `node -e` busy loops. The first run had 54 of them, until the coordinator killed them for another session's release CI. After 22:10 there were at most 10, each stopped after 5 minutes. They started only when the check printed `browser (partial: --only)`, so the engines ran under them. In the first loaded pair run (`pair1`) they had already stopped by the browser part, so that run counts as unloaded.
- Each test ran 10 to 12 times in one run: a temporary loop around its `await test(`. The old copy (OLD) and the fixed copy (NEW) were appended to the same file, so both ran under the same load. All of that was removed afterwards.
- `red1` (54 burners for its first ~10 minutes, about 15 at the end): 12 repeats of each test, 0 red in three engines.
- `pair2` (10 burners during the browser part, load average 53 to 63): 10 OLD and 10 NEW repeats of each test, 3 engines. OLD: 148 pass, 2 FAIL, both ui-list. NEW: 150 pass, 0 FAIL.

## 1. ui-list, "keys inside a child are the child's": fixed, `kit/test/list.test.js`
- **Cause:** on macOS the browser itself scrolls a box when an arrow key goes to a focused button inside it. That is its default action, and it is animated. A probe sampled `scrollTop` every frame after `press('ArrowDown')` on the button, unloaded:
  - Chromium: 0, 0, 4, 9, 16, 23, 30, then 40.
  - Firefox: 0, 0.25, 4.6, 7.5, then 51.
  - WebKit: stays 0 on a press, but scrolls for as long as the key is held (1, 3, 6, 11, 17, then 284). Under load a press is held a few frames, which gives the 2px seen today.
- **The old claim was wrong:** the old assertion (`scrollTop` is 0 on macOS) passed only because it read before the animation started. Its comment said macOS does not scroll; it does.
- **Fix:** read `scrollTop` inside the key's dispatch, from a document listener, after the list's own listener has run. The list scrolls at once in its handler, and the browser's default action runs after the dispatch. So 0 there means the list scrolled nothing, in every engine and on every platform, and the `/Mac/` gate goes.
- **Red, then green, under the same load:**
  - `pair2`, OLD: Chromium `expected 0, got 40`; Firefox `expected 0, got 0.0333`.
  - `pair2`, NEW: 30 of 30 green.
- **The new assertion can fail:** with `list.js` set to handle a key from a child without preventing its default, it reads `got 45` in all three engines. The old `handled` assertion passes in that case, so the new line is not a copy of it.

## 2. ui-menu, the sibling and resting-mouse tests: not reproduced, left
- Under load: 0 red in 72 runs (`red1`, 2 tests, 12 repeats, 3 engines) and 0 red in 60 (`pair2`, 2 tests, 10 repeats, 3 engines).
- **Cause as read:** the submenu opens after the mouse rests on an item for `OPEN_AFTER` (100ms in `menu.js`). Each `move` step of `drive` is a mouse move and two read-backs, plus 100ms between re-sends. On a slow machine, a pass over Send can therefore rest on it longer than the delay. The failure also said "4 never landed", which is the pointer's own record (`exposeDrive` in `scripts/check/browser.mjs`, not in this lane's files). A lost move is not something a test-side wait can fix.
- **Proposed:** `proposed/proposed-menu.diff` holds `menu.js`'s timers on a test clock (`elapse()`), found by the caller's stack. It adds "on it, the submenu waits for its time".
  - It was green unloaded.
  - It went red with the rest opening at once: `passing over it opens nothing: got [false,2,"print"]` in all three engines.
- **Not done:** the mutation that removes the `movementX === 0` guard. The old `wait(250)` gave a late move time to arrive, and `elapse()` does not. If the diff is taken, run that mutation first.

## 3. ui-listbox typeahead: not reproduced, left
- Under load: 0 red in 36 runs (`red1`) and 0 red in 30 OLD runs (`pair2`).
- **Cause as read:** `fastTypeahead()` in `harness.js` cuts the 500ms typeahead string to 150ms. It assumes two keys are a few ms apart. On a loaded machine, more than 150ms between two `c` presses forgets the string, so the second `c` lands on Canada again.
- **Proposed:** `proposed/proposed-typeahead.diff` holds every 500ms timer until `typeaheadExpired()` runs it. `clearTimeout` drops a held timer. The helper is renamed `holdTypeahead`.
  - Other users of the helper: `kit/test/tree.test.js` and `kit/test/select.test.js`, both renamed in the diff. All three were green unloaded with it (`--only list,menu,listbox,popup-room,tree,select`, 0 FAIL).
  - It went red with typeahead.js's forget timer removed: `Space once the string is gone toggles: got []` in all three engines.

## 4. popup-room, hover-card in a frame whose window shrinks: not reproduced, left
- Under load: 0 red in 24 runs (`red1`, 8 repeats of the 4 families) and 0 red in 30 hover-card runs (`pair2`).
- **Cause as read:** today's failure was `got ["above",true]`. That is what `stands()` returns for a popup that is not shown, whose box is 0 by 0 at the top. Two waits drop their result:
  - `until(() => p.matches(':popover-open'), 1000)` in `settle`;
  - `until(() => frame.contentWindow?.ready, 5000)`.
  So on a slow open, the test went on and measured a closed popup. Its frames are also the outer window's, not the frame's.
- **Proposed:** `proposed/proposed-popup-room.diff` waits on the frame's `load`, the popup's own `toggle`, the frame window's `resize`, and two of the frame's own frames. It also asserts `:popover-open`.
  - It was green unloaded.
  - Its mutation (removing the `resize` listener in `core/popup.js`) was not run.

## Also seen
- `red1`: Firefox `ui-listbox without the tokens lays out as with them at 16px` failed once under 54 burners, with option boxes of 1 and 44 where 78 and 20 were expected. It is a load-sensitive line outside this lane. It was not looked into.

## Proofs
- `npm run build`: done.
- `npm run check:static`: exit 0. It was run with all four first fixes in. After the reverts, only `list.test.js` differs from `f61bd251`.
- `node scripts/check.mjs --only list,menu,listbox,popup-room,tree,select`: unloaded, exit 0, 1674 pass.
- Mutations, in one run, all reverted afterwards (`git status` clean outside `kit/test/list.test.js`):
  - list.js handling a child's key: ui-list red, `got 45`.
  - menu.js opening at once: menu red.
  - typeahead.js with no forget timer: listbox red.
- The final tree: `node scripts/check.mjs --only list`, unloaded, exit 0, 891 pass, 0 FAIL.
