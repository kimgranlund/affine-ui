# L-389 result: below when it fits (D186), never over the box

Status: record.

The gate's names (select, select-popup, combobox, block-dialog, popup-contract, dismiss, agent-demo) pass in three engines (1,399 passes, screen unlocked); `--static` green.

1. **Chromium and Firefox**: no `position-try-order`. Tries run base (below, natural), `flip-block` (above, natural), then a capped below (taken only where below has at least half of what the box leaves the viewport, by a least height of `(100dvh - anchor-size(height)) / 2 - gap`), then a capped above. Flush has its own tries. Probes at 1280x640: a short list at 400 opens below; 12 rows fit above at 340, below capped at 300.
2. **Right to left** (insets): the same order by `height: auto` with two insets (the popover's fit-content height blocks the stretch). Chromium keeps five fallbacks of a list, so the capped tries have no flush variant: a list that needs the left edge and a cap is not capped.
3. **WebKit** (D190; told by `-webkit-nbsp-mode`, a capability): its restyle clamps a list's scroll when a try is shorter than the base. `side.js` measures the room above and below as the list opens (select and combobox), sets `data-side="above"` and an inline max-height where needed; the CSS has no tries there, so the list is one size in every layout. Cleared on close; nothing observed.
4. **Guard** (`select.js`): a press that began on the box and ends inside its rectangle picks no row, for mouse, touch and pen, any slip within the box.
5. Tests: placement (both popups, ltr and rtl), every row picks in rtl too, the forced-cover guard test, the rtl pin's Firefox side now fails when placed right.
6. Firefox at root zoom 2: the natural base is laid out viewport tall (known gap, L-383); the zoom-2 gap assertion is skipped there for Firefox (stated in the test).
