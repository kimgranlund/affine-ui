# L-225 result: Fit M4, block-index's stage on fit

Status: record.

Built: `block-index.js` mounts `fit` (core/fit.js): `staged` is read from the stage's `lengths()` width, with no verdict while the block has no box (hidden, closed dialog), so the row stays open on the stage and the preview gains no popover. The old ResizeObserver effect is gone; `#syncStage(roomy)` is the fit's `write` and calls `#fit()` (the viewport placement maths, unchanged, also still run by the window scroll and resize listener). The header comment and the manifest sentence say it. `#roomy` (used by `#open`) reads `lengths()` too.

Red before (new test in `kit/test/block-index.test.js`, "a hide and a show of its container"): Chromium, Firefox and WebKit: hidden, the old code closed the row (`previewRow` null, `staged` off, popover written). Green after, with the narrowing at its end still floating the same row.

Picks, not confirmed:
- The verdict is `{ roomy, height }`: the stage's height is in it so a stage that grows or shrinks (a filter) still writes and reruns `#fit()`, as the old ResizeObserver did.
- A visible block whose stage has no box (stage `[hidden]`) reads not roomy, as before.

Left: the window scroll/resize listener stays its own (viewport placement). The first fit at mount runs `write` once, as the old `#syncStage()` call did.

Tests: `--only block-index,pattern-index,pattern-preview`: 737 passes; `--static`: 497 passes.
