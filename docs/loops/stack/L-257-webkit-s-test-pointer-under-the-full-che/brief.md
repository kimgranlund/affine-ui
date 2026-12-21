# L-257: WebKit's test pointer under the full check: hover, press and click lines that fail once and pass on a rerun with the screen unlocked

Status: record.

Asked, in these words: "found by the orchestrator: three of five batches on 2026-12-08 red on WebKit pointer lines alone (tree grid clicks after a lock mid-run; ui-tree clicks and the checkbox and switch hover and press drivers with no lock), each green on a rerun"

Scope: `scripts/check.mjs`, `kit/test/harness.js`, `kit/test/cases.js`.
