# L-204 result

Status: record.

D119: in `block-composer` the typed text and its placeholder sit 2M from the outer edge at the start, end and top (D112's text edge); the bar's buttons stay 1.5M (D118).

Arithmetic (no literal, no rounding): the box's padding plus border give 1.5M; the text part pads M / 2 at its start, end and top through the new `--block-composer-text-inset` (default `calc(0.5 * var(--margin))`), so the text is at 2M. Its bottom keeps `--block-composer-text-end`, one inset. At 14px default 10px (M = 5), Glass 12px (M = 6); buttons 7.5 and 9.

Test (`kit/test/block-composer.test.js`, the geometry test): at 10, 14, 22px, default and Glass, the text's start, end and top are 2M in; the buttons' 1.5M assertions kept. Red before in three engines, green after.

Pick, not confirmed: the new property's name `--block-composer-text-inset` (the brief named `--block-composer-text-end`, which is the bottom padding).

Screenshots (`shots/`, demo composer, Chromium, 1280 and 380px, default and Glass; Glass drawn by `--margin-offset` and `--radius-offset` 0 and the liquid-glass material on the root, as the demo links no theme file): read; the text starts visibly further in than the + button, nothing overlaps.

News sentence for the next version: the composer's text starts 2M in, M / 2 further than its buttons.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The composer's text edge (L-204, D119, 2026-12-07, the user's "text should have more inset/padding").** The typed text and placeholder sit 2M from the composer's outer edge at start, end and top (the text part pads `--block-composer-text-inset`, M / 2, a name not confirmed); the buttons stay at 1.5M (D118 narrowed to them). At 14px text: default 10px text, 7.5px buttons; Glass 12px and 9px. Red before in three engines; screenshots in Chromium only. Not reviewed.
