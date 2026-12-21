# L-371 result

Status: record.

Seven rule lines, each with a fixture line ending "on fixtures", and the breaches they found fixed. Static check in a copy: 628 passes, exit 0. `--only select,radio-group,slider,progress,splitter,combobox,otp,date-picker`: 1,631 passes, no FAIL or skip line printed (WebKit not confirmed separately; the batch owes it).

## Lines and the mutation that turned each red (one copy of the layer, seven mutations at once, seven FAILs, copy removed)

- K8 `kit.mjs`: `beforeinput` deleted from `combobox.manifest.ts`. Table of what a base gives (text-field: `beforeinput`, `empty`; form: `disabled`; toggle: `checked`), each name grounded in the base's source by its own line.
- K9 `kit.mjs`: `forced-colors: active` renamed in `slider.css`. Only `background`/`mask` declarations with a gradient or `url()` are read, not a rim's custom property.
- K11 `kit.mjs`: `popup.js` header changed to "imports nothing". Imports read by esbuild (`specifiersOf`); a line proves a type import and a computed `import()` count for nothing.
- K12 `conformance.mjs`: `select` put back in `FROZEN`.
- T2 `tokens.mjs`: `strengths?` renamed in `tokens/manifest.ts`.
- Rule bullets `entry-files.mjs`: "because" turned to "since" in `own-writes.md`.
- Decision rows `records.mjs`: the closing cell cut from D109.

## Breaches fixed

- K8: `beforeinput` added to combobox, otp, date-picker.
- K9: `forced-color-adjust: none` rules in slider (track), progress (indeterminate fill) and splitter (handle, a third breach).
- K11: headers of popup, toast, agent, element, dismiss, jsx-runtime, lens, specimens, a2ui, loader; `signals` written `signals.js` in disclosure, fit, form, roving.
- K12: select and radio-group out of `FROZEN`; select has a new geometry test at 10, 14, 22px, radio-group's size test is titled as the gate reads it; the beforechange line accepts a family file naming the tag (radio.js).
- T2: `strengths`, `strengthScopes`, `strengthAccepted` typed in `TokenGroup`.
- Rule bullets: five reasons taken from the records of L-273, L-271, L-213, L-216, L-176/L-178.
- Decisions: 19 rows split (no word changed: equal once pipes, backslashes and spaces are stripped), pipes of D28 and D152 escaped.
