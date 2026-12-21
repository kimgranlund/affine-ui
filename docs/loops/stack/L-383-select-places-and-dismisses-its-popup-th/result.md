# L-383 result: select places and dismisses its list through anchorPopup and dismissable

Status: record.

Select's list now opens through `anchorPopup` + `showPopup` + `stepWidth` and closes through `dismissable`, as the combobox does (D174, code rubric K7). `place` and `anchored` are gone.

## Pinned first (`kit/test/select-popup.test.js`, run on the old code before any move)
Green before, Chromium and Firefox (WebKit owed, screen locked), and green after: under the box at its start edge, one margin down, at least as wide as the box; flipped above near the bottom (one margin up); fitting neither, inside the viewport; chosen option in view on open; Escape closes, keeps the value, focus stays on the box; Escape in a modal dialog and in an open popover closes only the list; outside press closes and picks nothing, a press on the open box closes it; a second select closes the first; Tab closes and moves focus; a press on another control closes it; scrolling the page or an ancestor keeps the list against the box, the box scrolled out of its ancestor closes it (IntersectionObserver kept). rtl: the existing `mirrored` test.
Red before, green after: root zoom 0.5 and 2 (`place()` was wrong under a root zoom: gap -1.33 and 3.17 box heights in Chromium, Firefox likewise). Firefox at zoom 2 places the anchored list over the box (gap -0.95): not held there, a limit of the engine's anchoring.
Forced colours: the suite page cannot emulate them and the move touches no paint; not pinned.

## What moved
- `select.js`: open effect uses anchorPopup, showPopup (held), stepWidth, reveal, dismissable; the options-changed effect and `connectedMoveCallback` only close, never place. Kept: IntersectionObserver close, `focusout`, beforetoggle/toggle follow. Escape still ends at the select (a flag set by `onDismiss`, `stopPropagation`), so the page never sees it, as before.
- `select.css`: combobox's list shape (inset 0, `min-width: anchor-size(width)`, ltr area with flip-block, rtl insets with `--ui-select-*` fallbacks); `--popup-x/-y/-width/-space` and `data-side` no longer used.
- `shared.js`: `place`, `anchored` removed (about 50 lines); `select.js` imports 3 fewer names. Manifest lines (list max-height, placement, zoom limit) rewritten.
- Tests: `popup.test.js` lost its two place/anchored tests (kept stepWidth under zoom); unused `place` imports removed from slider, field, templates and select tests; select tests read rects, not `data-side` or `--popup-y`.

## Behaviour changes
1. The list is no longer cut to the room: eight rows, and where it fits neither below nor above it slides back into the viewport over the box (was: above, capped to the room). D174 and popup.js's area rules; test "capped by the room" rewritten.
2. Placement now holds under a root zoom (fix).
3. Static `--popup-space` cap gone from the manifest's `--select-list-max-height` note.

## Left to others (out of scope)
`kit/CLAUDE.md:15` names `place, anchored`; popup.js's header mentions `place`; `scripts/check/tokens.mjs:765` still lists `--popup-width` and `--popup-space` (menu uses `--popup-x/-y`).
