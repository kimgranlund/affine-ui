# L-076: result

Status: record.

Built by the orchestrator:
- **A new test in `kit/test/pattern-table.test.js`, "each heading draws its own mark".** For each state (ascending, descending, unsorted, grab), the computed `mask-image` and `-webkit-mask-image` of the pseudo-element that draws the mark must hold that state's `marks.js` path and no other mark's. Each is read where the engine sets it.
- **Corrected wording:**
  - `kit/core/specimens.js`: "by more than a pixel (two or more as `scrollWidth` reports it)".
  - The specimens test's name now says two pixels or more is overflow.

Proven in a scratch clone of 0eaa6e5:
- On the shipped CSS, the test passes in Chromium, Firefox and WebKit.
- With the ascending and descending rules swapped in `table.css`, it fails in Chromium and Firefox. WebKit's half of that run met the locked screen, so it is not seen red there.
- The corrupted-prefixed-copy mutation was not replayed. The test reads both computed values, so a copy holding no path or the wrong path fails it.
