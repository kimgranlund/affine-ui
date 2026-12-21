# L-093, group C: text controls (result)

Status: record.

Four findings of the review of L-074 to L-092, on the text controls. Each has a test that fails on the code before it: 1 to 3 were red in Chromium, Firefox and WebKit before any source change; 4 passed on today's code and was red in all three with the call removed (a mutation, restored).

## 1. A press in the empty start (blocking, L-087)

Since D86 a single-line control's empty start is the host's `::before`, H / 2 wide (15px at 14px text). A press there landed on the host, and the host's `mousedown` (`input.js`, `number.js`, `combobox.js`, `date-picker.js`, `otp.js`) or `click` (the base) called `focus()`, which puts the caret at the end. Red before: "ltr ui-input: unfocused, a press in the empty start puts the caret at the start: expected [true,0], got [true,11]".

Built in the base, `kit/components/text-field/text-field.js`, so no combobox or date-picker file changed: a `mousedown` listener on the host in capture, for single-line controls. It acts on a press on the host itself, or on an icon, a `span` or a `kbd` written in it (not a part, not a control, not a focusable element inside the affix). It focuses the part and places the caret with `caretFromPress`: before the text part in the inline direction, at 0, with the part scrolled to its start; after it, at the end; inside the part's span (above or below the line), under the press by `caretPositionFromPoint` or `caretRangeFromPoint`, else the end. Under `:dir(rtl)` the start is on the right. Capture runs it before each subclass's own `mousedown`, whose `focus()` then finds the part focused and leaves the caret. A textarea is left as it was: its part fills its box, and a press on its border keeps the caret at the end (`textarea.test.js`).

The test (`kit/test/text-field.test.js`) presses with trusted input in ltr and rtl: `ui-input`, `ui-number`, `ui-combobox` and `ui-date-picker` start, unfocused; for `ui-input` and `ui-number` the end, then the start again while focused; a leading icon; and a press above the text in its span lands under the press. The text-field test file now imports the combobox's and date picker's define files.

The unit of `ui-number` is a part, which the base leaves alone, and sits before the text: `number.js`'s own `mousedown` now calls the exported `caretFromPress` after `focus()`, so a press on the unit puts the caret at the start. Its row was red in three engines with that line removed ("expected [true,0], got [true,5]"; a mutation, restored).

Red first, as seen: the run on the old code stopped at the first row, `ltr ui-input`, so the number, combobox and date-picker rows were not seen red one by one; the leading-icon row was seen red against a first version of the handler that took only a direct child (an icon's glyph is inside it).

`input.manifest.ts`'s sentence now says where the caret goes.

## 2. A textarea's text inset (blocking, L-092)

The textarea's text part padded `--text-edge` less the border (2M − B) inline, while a field's label and help start at H / 2 since L-092. Now it pads H / 2 less the border, inside its border, like the other controls, in `--textarea-text-padding` and `--textarea-mono-text-padding` (the mono fallback over 14). The textarea no longer reads `--text-edge` (dropped from its manifest's `tokens`). The text starts 7, 15 and 31px from the outer edge at 10, 14 and 22px text (it was 2, 10 and 26), where the label and help start. Red before: "10px: … expected [7,7,7], got [2,7,7]". The test is in `kit/test/field.test.js`, plain and mono; `textarea.test.js`'s padding figure moved from 9 to 14 at 14px.

## 3. An icon after the text (note)

`ui-input > ui-icon:is(:first-child, :last-child)` is H − B: an end icon's cell sits inside the border as a start icon's does. Red before: "10px: … expected [13,13,0], got [13,14,0]". Test in `kit/test/input.test.js` at 10, 14 and 22px.

## 4. The composition's valueFor (note)

A test in `kit/test/text-field.test.js` with the `t-upper` subclass: a composition that leaves "ABC" in the part ends on the value "abc". With `if (!scripted) next = this.valueFor(next);` removed it was red in three engines ("expected [\"abc\",\"abc\"], got [\"ABC\",\"ABC\"]").

## Proof

`node scripts/check.mjs --only input,textarea,number,field,text-field,otp,combobox,date-picker` (before the unit row): exit 0, no FAIL or skip line, 183 browser passes in each engine; four `stale` lines (the site, demo and jig pages, and the run board). The last run, with the unit row and the other test files that press a text control (`--only` those and hover-press, block-command, block-index, pattern-dialog, beforechange, agent-demo, select, grid): 1,091 browser passes in each of Chromium, Firefox and WebKit, no browser FAIL, no skip; exit 1 on two `serve` lines, both from `site/news.mjs` failing to parse at line 12 (another group's file, mid-edit), not from these files. The reviewer's probes, run against this tree in three engines: `caret2.mjs` puts the caret at 0 for every press from 1px to the text's start at 14 and 22px (the review measured a 13px strip at 14px that went to the end); `fieldalign.mjs` reads label, help and text at 7, 15 and 31px for the input and the textarea at 10, 14 and 22px. Screenshots `shots/field-textarea-label-vs-text-22px-after-<engine>.png`, read in all three engines: the textarea's text sits on the label's and help's line, as the input's does, alike in the three.

## Found

- The shared checkout carried two mutations, each for one `--only text-field` run of about ten minutes, restored by the same command: the `valueFor` call in `text-field.js` (about 21:50 to 22:00 PST) and the unit line in `number.js` (about 22:14 to 22:24). A stray red in another group's run then, on a subclass that overrides `valueFor` (the date picker) or a press on a number's unit, is from them.
- Not mine, stale: `tokens/control/control.manifest.ts` line 77 says `--text-edge` is the inline padding of a text box, "an input, a number, a select's box, a textarea"; since D86 none of them reads it (the textarea was the last).
- Picks not confirmed: the new `input.manifest.ts` sentence (before the text, start; after, end; above or below the line, under the press; `<label for>` the end); a press on an icon, a `span` or a `kbd` affix places the caret as the box does.

- The press rule acts on `ui-otp` too (it shares the base): a press on its box outside the part now goes to the start or the end by side, where it went to the end, a pick not confirmed. No otp test changed.
- A press on `ui-number`'s unit (a part) still goes to the end through `number.js`; a press on a nested control is the control's.
- A `<label for>` still puts the caret at the end (`focus()`).
- The manifests of `ui-combobox`, `ui-date-picker` and `ui-number` say nothing about where a press puts the caret, so none needed a change; no combobox or date-picker file was edited.
