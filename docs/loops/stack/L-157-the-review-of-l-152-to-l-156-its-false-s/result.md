# L-157: the review of L-152 to L-156, its false sentences

Status: done.

The review passed all five layers with notes; this layer fixes the sentences it found false, in its words where it gave them:
- `site/news.mjs`: the 0.38.0 entry's caret sentence names D99's limit; the header says which layers have no `result.md` (L-134, L-139, L-154, L-155).
- `kit/components/treegrid/treegrid.manifest.ts`: "up to 4.6px" is a figure for a 1.5em label, not a bound; now a range with "more for a larger one".
- `scripts/stack.mjs`: the end-line refusal reads the text from `END_PASSED` in `scripts/gate.mjs`, not a second spelling.
The builder notes (a bare exit unguarded, stderr joined to the end-line test, text after the end line, L-152's layout-box reads) are left, recorded in `docs/STATE.md`.
