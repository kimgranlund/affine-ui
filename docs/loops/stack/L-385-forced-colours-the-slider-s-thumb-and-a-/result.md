# L-385 result

Forced colours: the slider's thumb and a determinate progress stay visible; K9 reads every paint a forced palette drops.

- slider.css: under `forced-colors: active` the track keeps its fill (`background-image` in `currentcolor`) and shows the unfilled part as a `thin` rim; the thumb is `currentcolor`, with the hover and press rules answered. House pattern of the table's mark: `forced-color-adjust: none` then `preserve-parent-color`.
- progress.css: the track gets a `thin` rim, the determinate bar is `currentcolor`, the marching dashes a `currentcolor` gradient. No system colour is named in a rule: the token-block check treats one as a look literal, so `currentcolor` (CanvasText under forced colours) is the only paint.
- scripts/check/kit.mjs: the K9 line, widened: every part with no text (a `[data-part]` or a host pseudo-element whose rules set no colour or font) that a background, background-color, box-shadow or mask draws needs a rule inside `@media (forced-colors: active)` that names it. Its fixture line (8 cases) and a grounding line for the open list.
- Mutation: the slider's thumb rules removed in a snapshot, the line went red ("every part with no text ... (K9)"); restored (snapshot removed).
- Shots (Chromium, forced colours, light and dark, static markup in the built tokens): `shots/after-forced-chromium-{light,dark}.png`: the fill, thumb and rim are visible in both. The before is L-371's `forced-colours-probe-480-chromium-forced-*.png`.

## Flagged by the widened line, not fixed (a new layer)

`FORCED_OPEN` in kit.mjs lists them; a grounding line fails when one stops flagging, so a fix removes it from the list.

- carousel `::before`, menu-item `mark`, radio `mark`, switch `track`, tree-item `::before`.

## Limits

The text test is a heuristic (a part whose rules set `color`, `font*` or `text-*` is taken to hold text); a part named in the forced block by any rule passes, not by state. Firefox and WebKit not run; the browser proof is Chromium's emulation only.
