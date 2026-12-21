# L-521: plan

Status: record.

**Fault.** `pinRoom` (core/popup.js) and `ui-menu`'s `#pin` read a popup's room once, at the open. Afterwards content that grows, a window resize, or a scroll can slide the popup over its anchor, or leave it capped where it now fits.

**Approach.** Keep D236's marks and CSS; only read them again. `followRoom(popup, anchor, read)` calls `read` in the next frame when the popup or its anchor changes size (ResizeObserver), the window resizes, or anything but the popup's own content scrolls. `pinRoom` starts it for its host and stops it when called with null, which every host already does at its close and removal; the menu stops it in its effect's cleanup. The popup's own scroll offset is kept across a read. Nothing is written by script but the marks.

Not chosen: placing every popup by `side.js`. It would replace the CSS placement of five families (D29, D194 limits it to the two lists), and it closes the list when the box moves.

**Steps.**
1. Tests in `popup-room.test.js`, red first in Chromium: for each family, ltr and rtl: grown while open (both sides), shrunk again (marks clear, unpinned), the window resized, the page scrolled; the inner scroll offset kept; nothing runs after the close.
2. `followRoom` and its two callers.
3. Manifest sentences ("Read at the open"), popup.js's head, the known gap, the decision row (D239, amends D236).

**Known limit, kept.** WebKit places a popup anchored inside a popup that a fallback moved at that popup's base place; a submenu and a nested nav panel are not changed here.
