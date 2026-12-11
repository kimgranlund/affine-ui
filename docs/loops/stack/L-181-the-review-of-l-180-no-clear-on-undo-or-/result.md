# L-181 result

Status: record.

## What changed

- `kit/components/text-field/text-field.js`: the `beforeinput` clear of a `collapsed` phantom part skips `historyUndo` and `historyRedo`; the comment says Chromium never collapses, so its Undo is untouched, and that Safari's Undo after an erase cannot be read under automation.
- `kit/test/caret-placeholder.test.js`: two tests added (Undo with the mark forced; a first edit cancelled at `beforeinput`), and the last assertion of the L-180 mark test now reads what is rendered.

## The proof

- Undo test "a collapsed phantom is not cleared by Undo (the mark forced, Chromium)": hello, Enter, Backspace, select all, Delete; the test sets the part's `data-phantom` to `collapsed` (the clear reads the attribute alone; Chromium's plaintext-only part stays `pre-wrap`, so no style is forced); Ctrl+Z must give "hello". Holds in Chromium only; Firefox and WebKit return at once (Firefox has no mark; Playwright's WebKit undoes no erase). Mutation, skip removed: red in Chromium ("expected hello, got ''"); green with it.
- Cancelled-edit test: Enter, Backspace, then a first edit cancelled by a page `beforeinput` listener, and one by `maxlength = 0`; the value must be empty and the box as tall as at rest (`--textarea-min-height: 0px`), ltr and rtl. Green in Chromium and Firefox. Under the screen lock `check.mjs` refuses WebKit; the WebKit proof is in the section below. Chromium and Firefox never collapse, so cannot be red on it.
- Mark test, last assertion: now reads `part.textContent` and that the part's text range is taller than 1.5 times the part's range read before the write of 'x' lands (17px Chromium, 20 Firefox, 0 WebKit), besides `data-phantom` and the computed `white-space`, instead of `box.value`. Mutation C1 (`#sync` keeps `data-phantom`): red in Chromium, on the `data-phantom` cell it already had; the rendered cell is also green under C1 in WebKit (see below).
- `npm run build` exit 0. `npm run check:static` exit 0, no FAIL, no skip (stale lines for the three pages and the board only). `check.mjs --only input,number,textarea,combobox,date-picker,otp,text-field,caret-placeholder`: Chromium and Firefox no FAIL; WebKit's one FAIL line, "the screen is unlocked ... WebKit was not run"; so that run is not green.

## WebKit, run on the suite page under the screen lock

Not `check.mjs` (it refuses WebKit while locked): `kit/test/index.html?only=caret-placeholder` served from a scratch copy of the tree, trusted keys through Playwright's WebKit, the review's harness. Not the gate.

- Current files: 21 tests, 0 FAIL.
- (a) `part.textContent = ''` removed from the clear: 1 FAIL, the cancelled-edit test ("ltr, page listener: expected [\"\",30], got [\"\",50]": the box is 1.67 lines where 1). Green with it. Item 2 is proven red in WebKit (the page-listener case read first; the `maxlength 0` case was not reached since eq throws at the first).
- (b) `#sync` keeps `data-phantom`: 1 FAIL, the mark test, got [true,"normal",...] against [false,"pre-wrap",...]: red on the attribute and `white-space` cells. The new rendered cell (text range taller than 1.5 lines) did NOT go red on its own: it read true under the mutation (got [true,"normal","a  b\nc",true]). C1 does change the drawn height in WebKit (16.49px where 36.49); the cell misses it because its baseline is 0 there; it is not a held check, only the attribute and `white-space` cells are.
- (c) Undo/Redo skip removed: 0 FAIL in WebKit. Playwright's WebKit undoes no erase, so the skip is held in Chromium only, as written.

## Picks not confirmed

- The Undo test sets the mark itself, so it holds the skip and not the real WebKit path.
- The rendered height read is a ratio (> 1.5 lines), not an exact count.

## Left

- The rendered height cell of the mark test cannot fail under C1 in WebKit (measured); a stronger read (the part's rect in a state where the "\n" collapses) is not built.
- (Done since: `check.mjs --only caret-placeholder` in WebKit, 26 passes, exit 0, in the review.)
- Safari's real Undo after an erase is unread.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-181, 2026-12-05, the user's "Yes, build fixes").** The `beforeinput` clear skips `historyUndo` and `historyRedo`, so Undo after an erase is no longer emptied by it; the Undo half held in Chromium only (the Redo half by nothing), by a test that sets the `collapsed` mark itself (red there without the skip: "" where "hello"), since Playwright's WebKit undoes no erase and Chromium never collapses. A test cancels the first edit after Enter, Backspace (a page listener, `maxlength` 0, ltr and rtl) and reads the box's height: red in WebKit without the clear's emptying (50px where 30), run on the suite page under the screen lock. The mark test's last assertion now reads rendered text and height, but under the `#sync` mutation only its existing attribute and `white-space` cells go red, not the new one. The comment on Undo corrected. Picks, not confirmed: the Undo test holds the skip, not WebKit's real path; the height read is a ratio (over 1.5 lines). **Its review (2026-12-05, at dbc5655d)** failed it on one regression, in the brief's own item (a plan defect): the `historyRedo` skip. In WebKit one Redo press fires two `historyRedo` steps; the first puts the phantom "\n" back and marks it `collapsed`, the second replays the edit, which L-180 emptied the part for and L-181 no longer does: Enter, Backspace, "y", Undo, Redo gives "\ny" and a box 1.67 lines tall where "y" (240 of 510 Undo/Redo rows, every first edit, three erase paths, ltr and rtl; Chromium and Firefox unchanged). With the Redo clause alone removed, 1,014 WebKit rows equal b605991c. Published from green-76 with it. Holds: the Undo skip (756 WebKit rows from the collapsed state unchanged; red in Chromium without it); the cancelled-edit test red in WebKit without the emptying; the full check, 8,365 passes. Notes: the mark test's height cell cannot fail in WebKit (its baseline, read before the write lands, is 0 there); the Redo clause is held by nothing; the forced mark in the Undo test holds the `inputType` branch, a state Chromium never reaches; sentences (the code comment on Redo, two test messages, three in `result.md`, this entry) corrected or to be. Its learning, for `kit/CLAUDE.md` (at its budget): when a `beforeinput` rule is switched off for Undo or Redo, drive erase, edit, Undo, Redo in WebKit, because one press replays several history steps.
