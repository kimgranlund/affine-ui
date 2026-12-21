# L-521: popups keep off their anchors while open

Asked: "Reposition popups when their content grows or the window resizes" (Kim, 2026-12-19). Decision: D239, which amends D236.

## Built

- `followRoom` in `kit/core/popup.js`: the room is read again in the next frame after the popup, its content or its anchor changes size, the window resizes, or anything but the popup's own content scrolls. `pinRoom` and ui-menu's `#pin` run through it; the CSS still places the popup.
- Popover, hover card and tooltip read again when `for` or `side` changes while they are open.

## Picks, confirmed by the user 2026-12-19 (D239)

A page scroll counts as a cause. The popup, and a scroller inside it, keeps its scroll offset. A popup whose anchor is wholly above or below the viewport is never capped. A menu stays on the trigger it opened from when its `for` changes.

## Checks

- Red first in Chromium: content, window, scroll, anchor out of view, `for`, `side`; the inner list's offset in Firefox and WebKit (Chromium keeps it by itself).
- The full check on the product code: 3,652 passes in Chromium, 3,651 in Firefox, no FAIL in either. WebKit not run by it: the Mac's screen was locked.
- `popup-room` alone in WebKit, by a script that uses no mouse: 51 of 51.
- `/code-review` at high: three important findings, fixed in this layer.
- Independent review (Sonnet; the builder was Opus): one blocking finding, the anchor-growth test could not fail. Replaced by a test per family, which fails when the anchor is not observed.

## Left

- An anchor moved by layout alone is read at the next cause. The width stays as it opened.
- Pinch zoom, and touch and wheel by hand, not driven.
