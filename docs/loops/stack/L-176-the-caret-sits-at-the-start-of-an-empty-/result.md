# L-176 result

Status: record.

## What changed

- `kit/components/text-field/text-field.css`: in an empty control the placeholder (`[data-part="text"]::before`) is a float with an empty `shape-outside` (`inset(100%)`), `float: inline-start` (the number's, whose text is right-aligned, `float: right`). It takes no inline room, so the caret of an empty part is at the start of the text; its height is held by the part (a block formatting context: the single-line parts clip, the textarea's part is a flex item), and it is as wide and wraps as before (as built in L-176; L-178 made the float as wide as the part and dropped the number's `float: right`). An empty part with no `<br>` also draws a zero-width space as `::after`, so it keeps a line (see Picks). Applies to input, number, textarea, combobox (single and multiple) and date picker. otp's text part has no `::before` (`content: none`) and its cell placeholders sit in the cells, outside the editable text: not affected, not changed.
- `kit/components/text-field/text-field.js`: one header sentence. No manifest changes: no prop, token, state or tag moved.
- `kit/test/caret-placeholder.test.js` (new, in `suite.js`): seven controls (the textarea twice, one placeholder wrapping), at 14px ltr, 10px, 22px and 14px rtl.
- `kit/test/preupgrade/textarea.js`: the two Firefox `MOVES` entries ("an empty editable part has no line in Firefox") are gone: they no longer move.

## The proof

A caret is not in the DOM, and a collapsed range of an empty part has no rect. The test inserts a zero-width inline-block at the part's first position (where the caret of an empty part is drawn) and reads where layout puts it, against the content box's start edge (the number: its end edge) and the part's top, after focus, typing then Backspace twice, select all then Delete, select all then Cut. It also holds the control's box size after each, and empty against filled.
- Red on the CSS before, all three engines, every control at its first read (14px: input 71.4, number rtl 50.6, textarea wrapping 114.7 across and 40 down (its last line), combobox 68.7, multiple 67.3, date picker 71.1; the number ltr reads 0, being right-aligned, so only its rtl read fails). Green after, 21 lines in three engines.
- Painted pixels, Chromium and WebKit, by a probe not in the repo (caret-color red, screenshot with the caret kept): Chromium drew the caret after the placeholder after erasing, in every control (offset 54 to 98px, ltr and rtl; a fresh click was fine); WebKit drew it at the placeholder's start in the number and on the last line of the textarea, and after the placeholder in rtl (input, combobox, date picker; 53 to 83px); its ltr input, combobox and date picker were already right. After the change: offset 0.0 in every control, ltr and rtl, after click, erase, select-all Delete and Cut. Firefox's screenshots draw no caret at all, so Firefox is held by the layout read alone.
- Box: boxes and parts at rest were identical before and after at 10 and 22px, ltr and rtl (probe); a screenshot in three engines read: the placeholders at the start sat where they sat (found wrong by the review of L-176 for an inherited centre or end and for the number's overlong placeholder: fixed in L-178). The geometry test and the before-the-script lines pass.

## Picks, not confirmed

- A float with an empty shape, not an absolutely positioned pseudo: an absolute one leaves the part with no height, and a long placeholder would stop growing the textarea. A negative margin is refused (D42).
- The `::after` zero-width space (`:not(:has(> br))`): without it Firefox's empty part has no line, so a box as tall as its lines (the multiple combobox, the textarea) moved against its stand-in and a baseline row shifted. It is skipped while a `<br>` is there (after erasing), or the line would be doubled.
- The number's placeholder floats right, as its text aligns.

## Left

- The Tab-focus case was not read from pixels in Chromium (no caret is drawn in the headless screenshot after Tab, before or after); WebKit's Tab case reads at the start.
- A real Firefox caret was not seen. Cut was driven by the key, not the clipboard menu. IME not tried.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The caret of an empty text control (L-176, 2026-12-04, the user's "when placeholder text sometimes the cursor is placed at the end of it").** The placeholder of `ui-input`, `ui-number`, `ui-textarea`, `ui-combobox` and `ui-date-picker` is a float with an empty `shape-outside`, so it takes no room in the line and the caret sits at the text's start (the number's floats right); an empty part with no `<br>` keeps a line by a zero-width space `::after`. Before it, Chromium drew the caret after the placeholder once text was erased, and WebKit in the number, the textarea's last line and rtl. A new test reads the caret's place by a zero-width probe after focus, typing and Backspace, select-all and Delete, and Cut, at 10, 14 and 22px and rtl, red before in three engines; boxes at rest unchanged. Firefox's caret was never seen painted (its headless screenshots draw none); IME and a menu Cut not tried. **Its review (2026-12-04, at 31dd353c)** failed it: the full check in a clone green (8,323), the painted caret off the start in 137 of 312 Chromium runs before and none after, no box moved; but three regressions and one unmet path. (1) The placeholder no longer follows an inherited `text-align`: under `center` or `end` it sits at the start while the caret and the typed text stay centred or at the end (three engines; seen on the jig's Brand tier hero input, which Tune shows too). (2) A `ui-number` whose placeholder is wider than its box shows the placeholder's tail in ltr (`float: right`). (3) A textarea left holding a lone line break after Enter then Backspace stays a line taller when `--textarea-min-height` is lowered (the `::after` guard misses it). (4) Unmet, old: in WebKit after Enter then Backspace in a textarea the caret is drawn on a second line (rtl: at the far left). Notes: the test holds the caret's place, not the placeholder's (the number's float and an end float stay green); `display: flow-root` on the textarea's part is held by nothing; in Firefox an empty textarea with no placeholder on a baseline row now stands on its first line; WebKit draws the caret on the placeholder after `value = ''` while focused (old); false sentences in `result.md` (line 17), `text-field.css` (line 83) and the test's header. Its learning, for `kit/CLAUDE.md`: when a fix takes generated content out of the line, test it under an inherited `text-align` and with content wider than its box.
