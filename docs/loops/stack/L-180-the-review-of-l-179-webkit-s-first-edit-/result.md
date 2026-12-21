# L-180 result

Status: record.

## What changed

- `kit/components/text-field/text-field.js`: the textarea part's `beforeinput` handler, first thing, empties the part and drops `data-phantom` when the mark is `collapsed` (WebKit, where the stylesheet's `white-space: normal` on a phantom part collapses the "\n"). The browser then applies the next edit to an empty part, as it did at a7c2c189, so a paste, a space, Enter and a letter give the value they give in a control never erased. `line` (Chromium) is untouched, so Chromium's Undo (L-179) is as before. Two comments say a lone `<br>` is left in Chromium, Firefox and WebKit.
- `kit/components/text-field/text-field.css`: unchanged. The `white-space: normal` rule stays; it is what keeps WebKit's rtl caret at the start between the erase and the next edit.
- `kit/test/caret-placeholder.test.js`: two tests added, and the false comment at the L-179 test corrected.

## The proof

- Pick, why: clearing at `beforeinput` keeps the rule that fixes the rtl caret and removes it just before the edit it harms; it needs no new way to place a caret, and Chromium never collapses, so its Undo (L-179) is untouched. Undo after an erase cannot be read in WebKit under automation (a native textarea gives "" too), so what the clear does to Safari's Undo is not known. A different caret placement or an edit on the undo stack were not tried.
- Test 1 "the first edit after any erase gives the value it gives in a control never erased": six erase paths, four edits (a real paste copied from a native textarea by a real key, a space then "hi", Enter then "x", "x"), ltr and rtl, reading `.value`, the form data and that `data-phantom` is gone. On 82b8881c's `text-field.js`: red in WebKit ("ltr, Enter, Backspace, then paste": expected "one\ntwo", got "onetwo\n"); green in Chromium and Firefox. Green after the fix in all three.
- Test 2 "the part marks its phantom by what draws it...": the mark is `line` in Chromium, `collapsed` in WebKit (computed `white-space: normal`), none in Firefox; a typed character or a script write clears it and the part is `pre-wrap` again; a script write after a second erase keeps "a  b\nc".
- Mutations (each run alone, `check.mjs --only caret-placeholder`, then restored):
  - `#sync` no longer removes `data-phantom`: red in Chromium and WebKit (test 2, script write).
  - the input handler's `else removeAttribute`: red in Chromium (both tests); WebKit stays green (the `beforeinput` clear covers that path).
  - `collapsed` written as `line`: red in WebKit (both tests).
  - the `white-space: normal` rule deleted: red in WebKit (test 2: expected "collapsed", got "line"). Firefox and Chromium green, as the rule does nothing there.
  - the new `beforeinput` clear removed (82b8881c's file): red in WebKit.
- Painted caret (red caret, `caret: 'initial'` screenshots, Chromium and WebKit, ltr and rtl, "Enter, Backspace" and "a, Enter, Backspace, Backspace", erased and then "x"; 16 pictures in `shots/`): the caret is on line 1 in every picture (y 26 to 42), at x 35 ltr and 339 to 340 rtl, then 41 to 42 ltr and 333 rtl after "x"; the box is 60px in every case.
- `npm run build` exit 0; `npm run check:static` exit 0, no FAIL, no skip (one `stale` line, the site's page moved on from its published hash). `check.mjs --only input,number,textarea,combobox,date-picker,otp,text-field,caret-placeholder`: exit 0, no FAIL or skip, 202 pass lines in each of three engines (partial run, not the gate). The screen was not locked.

## Picks not confirmed

- The clear runs in `beforeinput` for every input type, a history undo or a refused edit included; a `beforeinput` another listener cancels (maxlength) still empties and unmarks the part; the caret stays at the start, ltr and rtl (measured in the review).

## Left

- The painted caret is read from pictures only; no page can read it (L-179).
- WebKit's Undo after an erase and a real Safari were not driven.
- The mutation of the input handler's `else` is red in Chromium only.
- The learning (`kit/CLAUDE.md` at its budget): when a stylesheet reshapes an editable part, drive the first edit after it (paste, space, Enter) in every engine.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-180, 2026-12-05, the user's "Yes, build fixes").** In the `collapsed` phantom state (WebKit) the part's phantom "\n" is emptied at `beforeinput`, so the next edit lands on an empty part: a multi-line paste, a space, Enter and a letter give the values they gave at a7c2c189; the `white-space: normal` rule stays, holding the rtl caret at the start until that edit. A first-edit test (paste, space then "hi", Enter then "x", read from `.value`) is red on 82b8881c in WebKit; the four lines the review found unheld are each red under mutation (`#sync`'s clearing in Chromium and WebKit, the handler's `else` in Chromium, `collapsed` and the `white-space` rule in WebKit); the two false comments corrected. Screenshots: the caret on line 1 at the start in Chromium and WebKit, ltr and rtl, the box at rest height. Pick, not confirmed: the clear runs for every input type, so a `beforeinput` another listener cancels (a length cap) still empties and unmarks the part; the caret stays at the start, ltr and rtl (measured by its review). Not driven: WebKit's Undo, a real Safari. **Its review (2026-12-05, at b605991c)** passed it: a full check in a clone, 8,359 passes; in WebKit 144 erase-and-first-edit rows, 264 with a step between and 504 from the collapsed state (Undo and Redo, a cancelled edit, `maxlength`, a refused `beforechange`, script writes, reset, readonly) equal a7c2c189 and 3c002c28 in value, form data and height; Chromium and Firefox equal 82b8881c (the mark is never `collapsed` there); L-179's Undo, caret and placeholders kept; 14 mutations. Notes: the clear also runs on Undo's own `beforeinput` (`historyUndo`), so a real Safari's Undo after such an erase may no longer bring the text back (made live in Chromium, Undo gives ""; unreadable in Playwright's WebKit); the clear's `part.textContent = ''` is held by no assertion (without it a cancelled first edit leaves the WebKit box 1.67 lines tall); the second new test's last check reads back the value it set; two sentences, corrected (Safari's Undo is not known, the caret measured at the start). Not driven: WebKit's own IME, a drop of text, a real Safari.
