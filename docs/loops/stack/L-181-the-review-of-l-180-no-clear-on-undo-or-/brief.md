# L-181: The review of L-180: no clear on Undo or Redo, the clear's emptying held, a test that reads what it set

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/text-field`, `kit/components/textarea`, `kit/test`, `docs/loops/stack`.

## What to fix (the review of L-180, 2026-12-05, at b605991c: pass, with notes)

1. **Undo in WebKit.** `kit/components/text-field/text-field.js` ~625: the `beforeinput` clear of a `collapsed` phantom part also runs on `historyUndo` and `historyRedo`, so a real Safari's Undo straight after an erase that leaves the phantom "\n" may no longer restore the text (made live in Chromium by a mutation, Undo after "hello", Enter, Backspace, select all, Delete gives "" where "hello"). Skip the clear for `historyUndo` and `historyRedo`. Prove it with a test that can fail: Playwright's WebKit cannot undo an erase at all, so force the `collapsed` mark in Chromium (as the review's mutation R5 did, e.g. a test hook or by setting the attribute and the computed style) and show Undo restores "hello" with the skip and "" without it; or read the inputType path directly. Say exactly what the test holds and in which engine.
2. **The clear's emptying is unheld.** With `part.textContent = ''` removed from the clear, the suite stays green, yet in WebKit after a first edit cancelled at `beforeinput` (a page listener calling `preventDefault`, or `maxlength="0"`) the box is 1.67 lines where 1, ltr and rtl. Add a test: Enter, Backspace, then a first edit cancelled by a page listener and one blocked by maxlength 0; read the box height (at rest) and the value. It must be red in WebKit without the emptying.
3. **A check that reads what it set.** In `kit/test/caret-placeholder.test.js`, the second new test's last assertion writes `box.value = 'a  b\nc'` and reads `box.value` back. Make it read something the browser renders (the part's computed `white-space`, its text, or the box height for two lines) so mutation C1 (`#sync` keeps `data-phantom`) is red on it.
4. **Sentence.** The comment at text-field.js ~623-624 says Undo (L-179) is untouched; true only for Chromium. Write: Chromium never collapses, so its Undo is untouched; Safari's Undo after an erase cannot be read under automation.

Evidence: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-180-scratch/` (`mut.py`, `mutations.txt`, `pa.mjs`, `spec*.mjs`, `runtests.mjs`).
