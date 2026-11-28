# L-073: Two faults of the three-engine look

Status: record.

Why: the look at green-36 in Chromium, Firefox and WebKit (an agent, 2026-11-27, the user's "complete all these steps") found two faults.

Built by the orchestrator:

1. **The palette's results list drew the browser's outline.** With focus on the embedded combobox list (Tab twice in the palette), the browser drew its own focus outline around the whole list. In Chromium and WebKit that is a blue rectangle across the chips and the footer rule; in Firefox, lines at the top and bottom.
   - The fix: an embedded list with focus draws no outline. Its active row, which focus arriving makes active, shows where focus is.
   - The combobox manifest says so, and a test holds it.
   - Left: a focused list with no shown option has nothing to show focus.
2. **WebKit stacked the table pattern's specimens.** On the table sheet, WebKit gave each specimen the whole line, where Chromium and Firefox put 10 and 14px side by side.
   - The cause: WebKit rounds a fractional table's `scrollWidth` up (303 against a `clientWidth` of 302), so `fitSpecimens` read a 1px overflow.
   - The fix: less than a pixel over is rounding, not overflow (`SLACK = 1` in `kit/core/specimens.js`).
   - A test holds both sides: 0.6px over keeps its span, and 2px over takes the whole line.

Scope:
- `kit/components/combobox`
- `kit/core/specimens.js`
- `kit/test/combobox.test.js`
- `kit/test/pattern-specimens.test.js`

Checked: `node scripts/check.mjs --only combobox,pattern-specimens,pattern-table,block-command`, 830 passes, 0 FAIL, three engines. Proven red by the review of L-067 to L-073: with `SLACK` at 0.5, and with the outline rule removed, each assertion fails in three engines.
