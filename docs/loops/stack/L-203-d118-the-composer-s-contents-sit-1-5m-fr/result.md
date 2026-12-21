# L-203 result

Status: record.

D118: the composer's contents sit 1.5M from its outer edge: the bar's buttons' outer edges (start, end, bottom) and the typed text's start and top, so the + button and the text share a line.

Arithmetic (E = 1.5M, B the border, M the margin; no literal, no rounding):
- Box padding = E - B (`--block-composer-padding`, was the inset M - B), so B + padding = E to the buttons.
- Text: the textarea's text part keeps no padding at its start, end and top (it had I above and below and 2M - B at the sides: 3.5M - B from the edge), so its text starts at B + (E - B) = E, the buttons' line. Its bottom keeps one inset (`--block-composer-text-end`, a new property) between the text and the row.
- Corner = control radius + E (`--block-composer-radius`; was the surface radius H / 2), concentric with the buttons. A pick, not confirmed. At 10, 14, 22px, default: 5.5, 15.5, 35.5 (was 7, 15, 31); Glass under its theme file: 11, 23, 43 (was 8, 16, 32; the control radius is the pill cap 8 at 10px, since H is 16). Corrected by L-210: the figures once said 10 and 7, 15, 31.
- Wholeness: E is 1.5, 7.5, 19.5px under the default theme (M = F - 9: 1, 5, 13) and 3, 9, 21 under Glass. No check line refused the fractions (the layer's block-composer run is green in three engines); the gate's static check is the next word on that.

Test (`kit/test/block-composer.test.js`, geometry): at 10, 14, 22px, default and Glass (the scope's `--margin-offset` and `--radius-offset` set to Glass's 0), the add button's start, the voice button's end and the row's bottom are E from the box's outer edge, the text's start and top too, the corner is control radius + E. Red before in three engines ("default 10: padding top is 1.5M less the border: expected 0.5, got 0"), green after.

Screenshots (`shots/`, demo composer, Chromium, 1280 and 380px, default and Glass), read: the + button and "Ask anything" start on one line, the end group is the same distance from the end edge, the corner is rounder, nothing overlaps; at 380px the model label shortens as in L-202. Measured on the demo: default add and text 7.5px in, Glass 9px.

News sentence for the next version (breaking for a page that lines up with the composer): the composer's padding is 1.5M less the border and its corner the control radius plus 1.5M; its text starts at the buttons' line.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The composer's inset (L-203, D118, 2026-12-07, the user's "1.5 M").** The composer's bar buttons and its typed text start 1.5M from its outer edge, on one line (padding 1.5M − B; the text part's start, end and top padding 0, through the block's own `--block-composer-text-end`, since a block may not set another component's public name). Under Glass 3, 9, 21px at 10, 14, 22px text; under the default theme 1.5, 7.5, 19.5px, fractional, which no check line refused (the model's rule against it is held by no line here). Pick, not confirmed: the corner is the control radius plus 1.5M (default 5.5, 15.5, 35.5px where 7, 15, 31; Glass 11, 23, 43px where 8, 16, 32: at 10px Glass's control radius is the pill cap, 8). The test emulates Glass by `--margin-offset` and `--radius-offset`, not the theme file. Screenshots in Chromium only. Not reviewed.
