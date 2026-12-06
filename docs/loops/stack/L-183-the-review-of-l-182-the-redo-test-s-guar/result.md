# L-183 result

Status: record.

## What changed

- `kit/test/caret-placeholder.test.js`: the Redo test's `if (box.value !== '')` guard and its comment are deleted, so the read after Redo always runs. The header comment now says the sequence's one Undo takes back the edit, not the erase, in all three engines, that Redo replays it, and that only WebKit marks the part collapsed, so only there can the clear change what Redo gives. The test is named "ui-textarea: erase, a first edit, Undo, Redo: the edit comes back with its value, form data and height". No kit source changed.

## The proof

Each mutation was applied to `kit/components/text-field/text-field.js` alone, run through `node scripts/check.mjs --only caret-placeholder` and the file restored byte for byte (compared with a copy).

- Unmutated: the test passes in Chromium, Firefox and WebKit (three pass lines); all 36 rows are read.
- L1 (Redo cancelled at `beforeinput`): the test is red in Chromium, Firefox and WebKit.
- L3 (the clear, then `preventDefault` on Redo): red in WebKit only; Chromium and Firefox green.
- L2 as the review's `mut.py` has it (`queueMicrotask(() => { this.value = '' })` in the `beforeinput` handler): red in Firefox only; green in Chromium and WebKit. The microtask runs before the engine applies the Redo, so it does not lose the edit there.
- L2 made to run after the Redo lands, two variants: `setTimeout(..., 0)` is red in Firefox and WebKit, green in Chromium; a one-shot `input` listener that empties the value is red in all three.
- `npm run build` exit 0. `npm run check:static` exit 0, "all checks passed", no FAIL, no skip. `check.mjs --only input,number,textarea,combobox,date-picker,otp,text-field,caret-placeholder` exit 0, no FAIL, no skip, 205 pass lines in each engine; the screen-lock read printed nothing (unlocked) before the WebKit runs.

## Picks not confirmed

- L2 is shown red in WebKit by its post-landing variants, not by the microtask form in `mut.py`, which does not bite there; the brief's wording ("emptied after it lands") is read as the variants.

## Left

- Chromium is green under L3 because it never collapses the part, so the cancel inside the clear never runs; it is green under the `setTimeout` form because its timer fires about 12 ms after `beforeinput`, after the test's read (the review of L-183). In Chromium only L1 and the `input`-listener form are caught.
- Playwright's WebKit undoes no erase; a real Safari's Undo and Redo are unread.
