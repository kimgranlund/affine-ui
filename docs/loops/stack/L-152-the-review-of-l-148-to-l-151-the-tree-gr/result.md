# L-152: the tree grid caret's tests read where the caret is drawn

Status: maintained.

Fixing the reviewer's blocking finding on L-148.

## Built
- `kit/test/carets-line.test.js`: the caret is painted at its box's top edge (the clip is centred on y = 0), so the two treegrid rows read the stand-in's top, not its middle. The shapes row also holds that the text-alone caret is within half a pixel of its label's middle (before, it compared shapes with each other, and a mutation that moves all alike passed).
- `kit/components/treegrid/treegrid.css`: the comment now says "for a label in the cell's own font". No rule changed; what is drawn is unchanged.

## Proof (`stack.mjs test L-152 --only treegrid,carets-line`)
- Unmutated: 601 passes, green, three engines.
- `line-height: 0` deleted, old test: 601 passes (the finding's green).
- `line-height: 0` deleted, new test: 6 FAIL lines, both treegrid rows in Chromium, Firefox and WebKit.

## Found
- A label set larger than its cell's font sits off the caret: a question for the user, not built.
- The stand-in's text parse keeping " / " is left as it was.
- The other mutations (old rule, `content: ""`, `vertical-align: middle`) were not rerun.

Orchestrator, after the builder: the brief's three KEEP mutations run against the new test, each red (FAIL lines in three engines): the old rule 3, `content: ""` 6, `vertical-align: middle` 6; the stylesheet restored.
