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

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-148 to L-151 (2026-12-02, at fada341)** passed L-149 and L-150 and failed L-148 and L-151. L-148: its test read the caret's stand-in at its middle, where the caret is drawn at its top, so deleting `line-height: 0` left it green while the caret moved 7 to 21px off (fixed in L-152); a label set larger than its cell's font now sits off its caret, kept as the rule's limit (D99: set the size on the cell); L-156 writes it as a behaviour line in the tree grid's manifest, printed on its site sheet and not in the catalog, which carries no behaviour. L-151: no fixture reached a green batch, so its log, its stored counts and its check.log copy could be deleted with the check green, and its fallback to the last tag's subject was dead (the tag names the layer's commit), so green-56 compared against nothing; the likely cause of green-55, modelled and not proven, is the check exiting before its piped output drained (13 of 60 replays short under load, each without the end line), which would make a sound batch look short; a check killed by a signal read as not failed (old). Fixed in L-153. 21 mutations. The reviewer killed every `scripts/check.mjs` and headless browser on the machine at about 12:50 (it says only its own was running). Left: a `ui-checkbox` before a first cell's text puts the caret on a line of its own (old); `ui-input` and `ui-select` in L-148's test cannot bite. Its learning, for `scripts/CLAUDE.md` (at its budget): when a script prints a burst and then exits, let its output drain first.

- **After the review of L-148 to L-151 (2026-12-02).** L-152: the tree grid caret's test reads the caret where it is drawn (its top), and the text row must sit within 0.5px of its label; the four mutations (`line-height: 0` gone, the old rule, `content: ""`, `vertical-align: middle`) each red. L-153: the check ends through `exitDrained` (its output drained before exit); `batch` tags only a check that exited 0, not by a signal, whose output ends "all checks passed", with no fewer pass lines than the stored `greenCounts` unless `--fewer`; the dead fallback is gone; fixtures reach a green batch in a throwaway repo and five breaks each go red. With the drain taken out of `exitDrained` the static check ends at exit 13 on the drain fixture's unsettled await, with no FAIL line; since L-158 a gate line holds that `check.mjs` ends with `await exitDrained(..., endText(...))`, with four fixtures (it reads only what follows the last `await exitDrained(`).
