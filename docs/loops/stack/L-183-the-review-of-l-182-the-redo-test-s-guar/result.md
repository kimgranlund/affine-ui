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

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's notes (L-183, 2026-12-05, the user's "Yes, build fixes"; test-only).** The Redo test's empty-value guard is gone, so its read always runs; a Redo cancelled at `beforeinput` is red in three engines, the clear then cancelled red in WebKit, and a Redo emptied after it lands (by a `setTimeout` or a one-shot `input` listener) red in WebKit and Firefox (the review's microtask form of it runs before the Redo lands in WebKit, so it stayed green there); the test's header comment is true. Its pages equal green-77's. **Its review (2026-12-05, at 3320ea7f)** passed it: a full check in a clone, 8,368 passes; no kit source changed and the built pages equal green-77's; the read runs in all 12 rows an engine; every mutation cell of its `result.md` reproduced alone through `check.mjs`, and with the old guard back L1 is green again, so the deletion is what makes WebKit bite. Notes: the test's name says "the edit comes back", but nothing reads the value between Undo and Redo (both cancelled at `beforeinput`, it stays green in three engines): it holds the end state only, and an `eq(box.value, '')` after the Undo, true in all 36 rows today, would make the name true; Chromium misses the `setTimeout` form because its timer fires after the test's read (`result.md` corrected); old, outside the range, L-179's Undo test returns early where Undo restores nothing, so under that mutation only Chromium's forced-mark test is red.
