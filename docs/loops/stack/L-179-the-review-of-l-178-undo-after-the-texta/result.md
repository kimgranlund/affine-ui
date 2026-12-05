# L-179 result

Status: record.

## What changed

- `kit/components/text-field/text-field.js`: the `input` handler no longer writes the textarea part (`part.textContent = ''` is not on Chromium's undo stack, so Undo stopped reaching what came before). When the part holds only a phantom "\n" (Chromium, WebKit) or a lone `<br>` (Chromium, Firefox and WebKit), it puts the caret before it (`range.setStart(part, 0)`, a fresh range, which also resets WebKit's painted caret off line 2) and, for the "\n", sets `data-phantom` on the part: `line` where the "\n" draws a line, `collapsed` where the stylesheet's `white-space: normal` holds (WebKit). `#sync`'s script write clears it. `caretToEnd` is out of the handler.
- `kit/components/text-field/text-field.css`: `ui-textarea > [data-part="text"][data-phantom] { white-space: normal }` (Chromium ignores it on a plaintext-only part; WebKit takes it, and then draws the caret at the start under rtl, where before a "\n" it is drawn at the far left); the zero-width space line is not added for `data-phantom="line"` (the "\n" is that line).
- `kit/test/caret-placeholder.test.js`: the placeholder-box test now also runs a short placeholder and `ui-combobox[multiple]`; the Enter-then-Backspace test no longer reads the part's text; two new tests (below).
- `docs/loops/stack/L-178-.../result.md`: one pick marked superseded.

## The proof

- Undo (a probe, Chromium and Firefox, key and `execCommand`): "hello", Enter, Backspace, select all, Delete (or Cut, or Backspace), Undo gives "hello"; "ab", Enter, Backspace x3, Undo "ab\n"; Enter, Backspace, Undo "\n"; Firefox as before. Playwright's WebKit does not undo an erase at all (a control, select all and Delete, stays erased), so the test returns there and holds nothing.
- Painted caret (red caret, Chromium and WebKit, ltr and rtl, with and without a placeholder, four erase paths, 32 runs an engine): line 1 in every run, at the start (x 15 ltr, 151 rtl in WebKit, 152 in Chromium), the box as tall as at rest, the next typed character the first. WebKit before (a7c2c189), Enter, "a", Backspace, Backspace: line 2, caret 27 to 46px against 10 to 25 now (`shots/probe-enter-a-backspace-backspace-ltr-webkit-a7f-default-height.png` and `-cur-`). `shots/` holds both variants in both engines, 64 files; a7f is a7c2c189's text-field files.
- Tests, red on a7c2c189's files and green on the fix: "after any erase ... caret at the start" (six paths, ltr and rtl): red in Chromium and WebKit (Firefox is excluded from its selection assertions and stays green); "Undo after erasing" red in Chromium. The painted caret cannot be read from a page (a collapsed range has no rect and WebKit paints line 2 from a selection that reads as the first), so the first test holds that the input that emptied the part set a collapsed range at (part, 0); the pictures are the proof of the paint. Firefox is excluded from it (it sets its own selection after the input, or leaves no child).
- Width rules: `inline-size: auto` on the textarea's placeholder is red (the short placeholder, three engines); on `ui-combobox[multiple]` red (the long one, three engines).

## Picks, not confirmed

- `data-phantom` on the part is a private attribute (no manifest state), decided by reading the computed `white-space` once in the input handler, in the phantom state only.
- The part keeps the "\n"; its text is no longer empty after the erase (`part.textContent` reads "\n"), a value still "".

## Left

- The learning is not written (`kit/CLAUDE.md` is at its budget): when a fix writes to an editable part from its input handler, drive Undo after it in Chromium.
- WebKit's Undo after an erase is not driven (Playwright). A real Safari was not used.
