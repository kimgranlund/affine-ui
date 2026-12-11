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

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-152 to L-156 (2026-12-02, at 861115d0)** passed all five: the full check twice (8,230 passes, three engines), 7 mutations of L-153's fixtures red, four of L-152's caret mutations red in three engines, a model of the drain (a bare exit lost the tail in 12 of 240 runs under load, `exitDrained` in 0 of 180). Its false sentences were fixed in L-157 (the news entry's caret and result.md sentences, the manifest's 4.6px as a range, the refusal's end line read from `END_PASSED`). Its weak checks were fixed in L-158 (2026-12-03): a gate line holds the end of `check.mjs`; `batch` reads the end line from the check's stdout alone, with fixtures for a stderr line after it (tagged) and stdout text after it (refused); fixtures for a failed check.log copy (refused, no tag) and the "no counts are stored" line; a painted-pixel line per engine holds the closed tree grid caret within 0.5px of its label's middle at 10, 14 and 22px. Picks, not confirmed: the 0.5px tolerance, the closed caret only, two shapes (text alone, a tall inline-block).
