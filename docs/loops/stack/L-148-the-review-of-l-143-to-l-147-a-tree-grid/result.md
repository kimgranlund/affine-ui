# L-148: a tree grid's caret beside a taller first line

Status: maintained.

## What changed
- `kit/components/treegrid/treegrid.css`: the caret box is `content: "\200b"; display: inline-block; vertical-align: baseline; line-height: 0`, still no height, no margin. A line-height 0 line is centred on its font's content area, so the box's point is the middle of the label's first line and the box sits on the line's baseline: whatever else the line holds, for a label in the cell's own font (the caret question, answered in D99 (keep the rule, set a size on the cell)) (a control, a plain inline-block), the caret follows the label. No tag or selector for content. The row never grows (held by the existing row-height test). Drawn by outline as before.
- `kit/test/carets-line.test.js`: L-143's tree grid probe copies the pseudo's text and line height; a new test puts six shapes in a first cell (text, md button, avatar, input, select, an inline-block two lines tall) and holds each caret's offset from its label within 0.02px of a text row's, at 10, 14, 22px.

## Runs (`node scripts/stack.mjs test L-148 --only treegrid,carets-line`)
- Red on the rule of e3e98b56, three engines: Chromium offsets from a text row's, button and avatar -3.69 (14px) and -10.69 (22px), inline-block -25.00 and -46.00; Firefox and WebKit within 0.5 of those. Input and select are 0.00 on the old rule too.
- Green on the fix: 601 passes, 0 FAIL.
- Painted pixels, 3x, three engines (the reviewer's probe widened, `scratchpad/probe-148.mjs`; shots in `shots/treegrid-shapes-1000-<engine>.png`): caret middle less the label line's middle, as built: every shape within 0.56px at 10, 14, 22px (text alone 0.00 to 0.54, button, avatar, input, select, inline-block, sm button, link alike); on the old rule the md button and avatar read -3.15 to -3.55 (14px) and -9.87 to -10.62 (22px), the inline-block -24.5 and -45 to -46. I read numbers only, not the screenshots by eye.

## Picks and left
- The caret is on the label's line, not the row's middle: with a control the row middle is below the label by 1 to 2.7px, an input or select row is taller still, so it is far from the row's middle (-15 at 14px), as the label is.
- The input and select shapes are right on the old rule too: they cannot fail it, only the button, avatar and inline-block do.
- Firefox paints the text-only caret 0.37px high at 14px and 0.32 low at 22px (its own rounding of the zero-width-space line, as before).
- The box now carries a zero-width space and `line-height: 0` as literals (a 0 length, no token).
