# L-178 result

Status: record.

## What changed

- `kit/components/text-field/text-field.css`: the placeholder's float is as wide as the part's content box (`inline-size: 100%`) and takes the text-align it inherits. The number's own `float: right` rule is gone (the float's side no longer matters at full width; the number's text is right-aligned, and so is its placeholder). `display: flow-root` on the textarea part is gone: the part is a flex item, which already contains the float (a test with `display: block` stayed green, so it was held by nothing). Comments corrected.
- `kit/components/text-field/text-field.js`: in the `input` handler, a textarea part left holding only a phantom "\n" (Enter then Backspace in a part never typed in, Chromium and WebKit) is emptied and the caret put back at its start, unless composing. This ends the second line of the zero-width `::after` (finding 3: a box with `--textarea-min-height: 0px` stayed 50px tall) and the caret on a second line in WebKit (finding 4: fixed, not left).
- `kit/test/caret-placeholder.test.js`: three new tests (below) and the header's sentence corrected ("where the first typed character goes").
- `docs/loops/stack/L-176-.../result.md`: "the placeholders sit where they sat" now says which and that L-178 fixed the rest; "flow-root" corrected.

## The proof

- Placement, from screenshots (a probe, not a check line: `check.mjs` is outside this layer's scope and the suite page has no screenshot): unfocused placeholders under `text-align` start, center, end, left and right, ltr and rtl, an input, a number, a date picker, each also wider than its box. The pre-L-176 stylesheet (reconstructed: the current file less the float and the zero-width space) against the new one: identical full-page screenshots in Chromium, Firefox and WebKit; against L-176's stylesheet they differ in all three (the probe bites). A 155-case page (every control, 5 scopes): Chromium identical shots and rects; WebKit identical shots (nine part `scrollWidth`s 2px smaller, nothing painted); Firefox differs only by the known baseline-row move of an empty textarea with no placeholder (L-176's, cascading down the probe page). Against L-176's own stylesheet only `number-long-narrow` differs, by the part's `scrollWidth` (the placeholder now overflows at its end and shows its start).
- Caret, painted (red caret, 672 runs a engine at 14px ltr and rtl, 14 control shapes, 12 paths, Chromium and WebKit): the caret at the start of the text after click, Tab, typing then Backspace, select all then Delete, Cut, forward delete, word delete, undo, Enter then Backspace (textarea: WebKit's caret on a second line is gone). A typed character lands where the caret was. Left over, old too: after a script's `value = ""` or a form reset while focused WebKit paints the caret where the old text ended (15px) and types at the start; Chromium after the number's erased long placeholder scrolls 3px differently from before. Firefox draws no caret in a screenshot: held by the layout line.
- Tests (red on L-176's files, in three engines; green after): "the placeholder is as wide as the part's content box and takes the text-align it inherits, in a narrow box too" for input, number, combobox and date picker (the textarea's line is green on L-176's files: its placeholder fills the box), in ltr and rtl, start, center and end, 24em and 5em, with a placeholder far wider than the box (red on L-176: the float's width read 18 to 126px short; mutations: `text-align: start` on the pseudo, the number's `float: right; inline-size: auto`: each red in three engines); "Enter then Backspace ... leaves it empty": the part holds no text, the box is as tall as empty with `--textarea-min-height: 0px`, the selection is in the part at its start, the next character lands on line 1 (red on L-176 in Chromium and WebKit: part "\n", 50px; Firefox keeps a `<br>` and was right); "a placeholder that wraps keeps its box tall" (green with and without `flow-root`, which is why it went).
- `node scripts/check.mjs --only input,number,textarea,combobox,date-picker,otp,text-field,caret-placeholder,geometry`: exit 0, 199 pass lines an engine; `npm run check:static`: all checks passed.
- Pictures: `shots/`, the jig's hero input (Tiers, Brand) in three engines: the placeholder is centred as before; before-simulated (the float undone) is identical.

## Picks, not confirmed

- A full-width float, not an absolutely positioned pseudo: the float keeps the text-align inheritance and the wrapped height. The test holds its box and its inherited alignment, not the ink (no screenshot in the suite).
- The phantom "\n" was removed in the `input` handler (superseded by L-179: removing it by script cost Undo in Chromium; the part keeps it and the caret goes before it).

## Left

- A real `check` line on painted placeholders needs `scripts/check.mjs`; the probe's script is in the session's scratchpad.
- The Firefox empty textarea with no placeholder on a baseline row stands on its first line (L-176's; this layer does not change it).
- WebKit's stale caret after a script write (above) is old.
- Learning, for `kit/CLAUDE.md` (at its budget): when a fix takes generated content out of the line, test it under an inherited text-align and with content wider than its box.
