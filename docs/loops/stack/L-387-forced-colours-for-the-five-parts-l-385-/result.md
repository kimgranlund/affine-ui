# L-387 result

Forced colours for the five parts L-385's K9 flags; FORCED_OPEN is gone.

- Each rule sits in `@media (forced-colors: active)` at the end of the component's layer. A filled mark uses `forced-color-adjust: none` then `preserve-parent-color`, `color: inherit` and `currentcolor` (the slider's pattern); a ring is a `thin` border in `currentcolor`. No system colour is named.
- radio: the checked dot is `currentcolor`; the unchecked dot was transparent, and the mark keeps its ring.
- switch: the track is a `thin` border, its padding reduced by `thin` so no box moves; the thumb is a ring at the start when off, solid at the end when on.
- carousel: each dot is a ring, the selected one solid.
- menu-item: a radio item's dot is `currentcolor` (the tick is a fill, which forced colours keep).
- tree-item: a selected row's ground is a rim. Found by the shot, not by K9: the toggle's caret is a `background: currentColor` with a clip-path, so it vanished; it is `currentcolor` now (K9 skipped it, the toggle sets a colour).
- `scripts/check/kit.mjs`: `FORCED_OPEN` and its "still flagged" line are removed, since an empty list makes that line unable to fail; the widened K9 line and its fixture line hold all five.
- Shots (Chromium, forced colours, light and dark): `shots/forced-chromium-{light,dark}.png` in the main checkout's brief folder: off and on for radio, switch and menu items, ring and solid dots, a selected row, the caret.
- Mutation: radio's forced block removed in the worktree, the K9 line failed; restored.

## Limits

Firefox and WebKit not run for the shots; hover and press are not shown (a hovered mark keeps no tint in forced colours). Not run: the full check.
