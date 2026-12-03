# L-158: The review of L-152 to L-156: its weak checks

Status: done.

Built: five weak checks of the review now fail on the behaviour they guard.

## Changes
- `scripts/stack.mjs`: `batch` reads the end line from the check's stdout alone (`endsPassed(check.stdout)`), so a warning on stderr after a full pass no longer refuses a sound batch; text on stdout after the end line still refuses.
- `scripts/check.mjs`, gate section: (1) the check's last statement must be `await exitDrained(..., endText(...))`, with no `process.exit(` or `console.log(` after it (esbuild-transformed code; four fixtures); (2) the stub check can print a line on stderr, fail to keep its log (`.green/<tag>/check.log` made a directory) and the queue can lack `greenCounts`; four new batch fixtures: stderr after the end line tags, stdout after it refuses, a failed log copy refuses with no tag, no stored counts tags and prints "no counts are stored".
- `scripts/check.mjs`, browser part: a `ui-treegrid` line (all three engines) reads the caret's painted pixels from a screenshot at 10, 14 and 22px, on a row of text alone and on one made taller by an inline-block, and fails when their weighted middle is more than 0.5px from the label's middle (rows ruled across the cell are skipped). Modelled on L-072's table marks.
- `kit/test/carets-line.test.js`, `kit/test/harness.js`, `scripts/gate.mjs`: unchanged (a page test cannot read pixels; the pixel line lives in `check.mjs` beside the table's).

## Mutations, each red then restored (--only treegrid, or --static)
- no `line-height: 0`: red in 3 engines, the new line. Old-style rule (`vertical-align: top; height: control-height`, my stand-in for the pre-L-148 rule, whose text I did not have): new line red in 3 engines, plus 4 other lines. `content: ""`, `vertical-align: middle`: new line red in 3 engines.
- clip polygon moved 3px down; `position: relative; top: 3px` on the caret rule: new line red in 3 engines (also the manifest/CSS compare, a side effect).
- check.mjs ends `console.log(endText(...))`: the gate line "does not end with `await exitDrained(...)`" (the run then exits 0 since it no longer sets the code; the FAIL line is the signal).
- `endsPassed(out)` in stack.mjs: "batch, a warning on stderr after the end line: exit 1, 2 tags, refused".
- `endsPassed` as `includes`: "batch, text on stdout after the end line: exit 0, 4 tags".
- the log-copy `die` turned into a warning: "batch, the copy of the log fails: exit 0, 4 tags".
- the "no counts are stored" line deleted: "batch, no counts stored: ... " (text lacks the line).

## Check
`npm run build && npm run check:static`: last line "all checks passed". Full `npm run check`: exit 0, 0 FAIL, 0 skip, 8,233 passes (Chromium 2,590, Firefox 2,589, WebKit 2,588; WebKit ran, screen unlocked).

## Picks
- The caret line is in `check.mjs`, not the suite page, because painted pixels need a screenshot; the old layout test stays for the shapes it covers (button, avatar, input, select).
- The pixel line tests the closed caret only (the open one is rotated about the box, so its centroid is not on the label's middle); two shapes, not six.
- Tolerance 0.5px on an anti-aliased weighted middle; unmutated it passed in all three engines at all sizes.

## Not proven
- The pre-L-148 rule's exact text; my stand-in was used.
- The open caret's paint; shapes with a button, avatar, input or select beside the label in the pixel line.
- The stderr-after-end case is a stub's stderr, not npm's real warnings.
