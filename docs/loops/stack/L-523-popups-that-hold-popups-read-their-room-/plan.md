# L-523: plan

Status: record.

**Fault.** The nightly check of 2026-12-22 (issue 92) is red in WebKit, right to left: a window resize moves an open menu and its submenu to the other side, and the item's chevron keeps pointing to the old one.
Two followers of `followRoom` (`kit/core/popup.js`) read in that frame: the menu's, which marks where the menu stands (`#pin`), and the item's, which reads the submenu's side for its chevron. Each asked for its own frame, so the one that asked first ran first. The submenu's was already waiting (its size observer's first delivery, just after its open), so it ran before the menu was marked. WebKit places a submenu by the base place of a menu a fallback moved (docs/STATE.md, "Known gaps"): the item read the submenu at 59 to 119px, over its menu, where it stood at 150 to 210px once the menu was marked. Nothing reads it again.

**Approach.** The readers of one window share one frame, and it runs them outermost popup first: a reader whose anchor is inside another reader's popup runs after it. It is `followRoom`'s to hold, since any popup inside another reads a place the outer one's read may change.

Not chosen: a second frame in `ui-menu-item` before it reads. It paints the wrong chevron for a frame, and leaves the order wrong for a popover inside a popover.

**Steps.** 1. A test of the order in `kit/test/popup-room.test.js`, red first in Chromium; the menu's own test is red in WebKit already. 2. `followRoom`. 3. The gap's sentence in `docs/STATE.md`.
