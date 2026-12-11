# L-157: the review of L-152 to L-156, its false sentences

Status: done.

The review passed all five layers with notes; this layer fixes the sentences it found false, in its words where it gave them:
- `site/news.mjs`: the 0.38.0 entry's caret sentence names D99's limit; the header says which layers have no `result.md` (L-134, L-139, L-154, L-155).
- `kit/components/treegrid/treegrid.manifest.ts`: "up to 4.6px" is a figure for a 1.5em label, not a bound; now a range with "more for a larger one".
- `scripts/stack.mjs`: the end-line refusal reads the text from `END_PASSED` in `scripts/gate.mjs`, not a second spelling.
The builder notes (a bare exit unguarded, stderr joined to the end-line test, text after the end line, L-152's layout-box reads) are left, recorded in `docs/STATE.md`.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-157 and L-158 (2026-12-03, at 3e3fc97e)** passed both: a full check in a clone, 8,233 passes (Chromium 2,590, Firefox 2,589, WebKit 2,588); every new line red on what it guards (the gate line on a closing `process.exit`, the four batch fixtures, the caret pixel line in three engines on a clip, `top`, `translate`, a transparent caret and the real pre-L-148 stylesheet). Its message's overclaim fixed in L-159. Left: the open caret's paint (a `transform` moving it) is held by nothing (old); a `console.log(endText(...))` and exit above the last `await exitDrained(` pass the gate line; a stderr line after a full pass is proven on a stub only; forced colours, rtl and a scripted tree grid were not put through the pixel line.
