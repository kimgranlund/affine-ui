# L-095, group B: the multiple combobox's chevron with chips, and the review's three notes

Status: record.

## The finding

`ui-combobox multiple` with chips put its chevron alone on a line (one chip, 14px text, 154 to 173px wide: 55px tall, the chevron at the start of line two; with five wrapped chips, on the last line). L-093's cap on the text's basis helped only an empty box: the chevron was the last item of a wrapping flex row, so any line the chips and the text filled pushed it down.

## The fix (structural)

`kit/components/combobox/combobox.css`, with `multiple`:

- The chevron is out of the wrapping flow. The box is `position: relative`; the chevron is `position: absolute` on the first line, `top` the block padding plus half the difference of the chip height and the slot (its centre H / 2 from the outer top), half the height (`--_combobox-end-width` inside the border) from the end edge, the side chosen by the box's own `:dir()`, not a logical inset on the part.
- The box's end padding keeps the chevron's column clear on every line: E + S while `:state(affix-end)` (the chevron drawn), E when a page hides it. The chips and the text wrap before it, so it is on the first line with any number of chips and never on a line of its own.
- A leading icon stays in the flow, first, as in L-094 (a first version took it out too; at the narrowest widths that left a chip no room for its label and, in WebKit at 22px, put a chip's X on the chevron, so it went back).
- The text's basis is plain `--_combobox-multiple-text-min-width` (2H): beside chips it keeps 2H, else it wraps to a line of its own and shrinks there. After an icon, `min(2H, 100% − slot − chip gap)` (the review's line 86, kept) so an empty box with an icon is one line at any width.
- The combobox's `min-width: 0` on the text (the review's line 85) is deleted as redundant: text-field.css sets the same on the same part, and the part has `overflow: hidden`, whose automatic minimum is 0 anyway. A mutation adding `min-width: auto` back left every test green in three engines, so no test can hold it.

No new property: every length is from existing private names. The manifest's geometry sentence and the notes of `--combobox-end-width`, `--combobox-chevron-size` and `--combobox-multiple-text-min-width` say the new layout.

## Tests

- `kit/test/combobox.test.js`: the old "at any width down to its least" test (empty boxes only) is replaced by a sweep: 0, 1, 2 and 5 chips (Bern first, the reviewer's case), with and without a leading icon, ltr and rtl, at 10, 14 and 22px, widths from 2H + S to 14F + 3H in steps of S / 4 (one mount per case, the width changed in the loop). At each: the chevron's centre at H / 2 and its end E from the end edge; the icon's centre at H / 2 and its start E from the start edge; no chip, icon or text overlaps the chevron; the box H + (lines − 1)(S + M), one line when empty; the text at least min(2H, the room on its line). Then, per case, the chevron hidden: the text ends E from the end edge.
  Red first: with L-094's `combobox.css` (the reviewer's clone `rev-094`) in place it fails in Chromium, Firefox and WebKit at "10px ltr, 1 chips, 40px: the chevron is on the first line: expected 7, got 20".
- `kit/test/text-field.test.js`: a `ui-input` 160px wide, text typed past its width (Hebrew under rtl, so the text's start is the box's start), `scrollLeft` asserted non-zero first, then a press in the empty start: caret 0 and `scrollLeft` 0, ltr and rtl.

## Mutations (each in Chromium, Firefox and WebKit, then reverted; the file compared after each)

| Mutation | Result |
|---|---|
| no end reservation | red, 3 engines: the text under the chevron |
| the reservation kept with the chevron hidden | red, 3 engines: text ends 19px, not 7, from the end edge |
| the chevron back in flow | red, 3 engines: not on the first line (and the older geometry test) |
| no `:dir(rtl)` side | red, 3 engines: rtl chevron 21px from the end edge |
| chevron `top: 0` | red, 3 engines |
| text basis 0 | red, 3 engines: the text 2.5px wide beside a chip |
| no icon basis rule (line 86) | red, 3 engines: an empty box with an icon at 40px is two lines |
| the icon basis without the chip gap | red, 3 engines, the same |
| `min-width: auto` on the text (line 85) | green, 3 engines: redundant, deleted |
| `part.scrollLeft = 0` removed (`text-field.js:166`) | red in Chromium (scrollLeft 295) and Firefox (296.9) through the test; WebKit's run of that test is void (the lock), so a probe typed past the width and called `caretFromPress` directly, no mouse: with the line `scrollLeft` 297 to 0, without it 297 stays, so the line is needed in WebKit too |

## The partial check

`node scripts/check.mjs --only combobox,text-field,input,date-picker,otp,block-command` on the final tree: exit 1, 858 `pass` lines, a partial run, WebKit not run. Its four FAIL lines:

- `webkit: the screen is unlocked, so its test mouse lands where it is sent` (the lock).
- Chromium only, three reach lines of `block-command`: "every listed property restyles…, set on the element" and "…set on an ancestor reaches…" (`--block-command-active-bg` restyles nothing), and "each case reaches its state and holds still" (its `open` and `caret-focus` cases). Not this change: the same three FAIL with L-094's `combobox.css` swapped back in (`--only block-command`, then restored), and block-command's combobox is not `multiple`. They ran beside the button builder's mid-edit tree, so their cause is open; Firefox passed them.
- Every combobox, text-field, input, date-picker, otp and block-command test passed in Chromium and Firefox, the two new ones among them.

## WebKit and the lock

The screen was locked (`CGSSessionScreenIsLocked` true) for the whole session. The layout sweep needs no mouse and passed in WebKit, red first and green after; every WebKit test that clicks failed for the lock (seven in combobox, four or five in text-field, the same before and after the change), the new scroll test's rtl press among them. `check` refused WebKit outright. WebKit's press tests are unverified here.

## Screens

`shots/combobox-multiple-{10,14,22}px-{chromium,firefox,webkit}.png`: boxes of 0, 1, 2 and 5 chips at three widths (the first 2H + S + 20px), with and without an icon, ltr and rtl. Read: 14px Chromium, 22px WebKit, 22px Firefox (three of nine; the other six were taken, not read). In each the chevron sits at the end of the first line in every box, chips and text wrap below it, rtl mirrors. At the narrowest width with an icon, a chip does not fit beside the icon, so the icon and the chevron share line one and the chips start on line two; a chip there shows two letters and its X (as in L-094). At 22px in WebKit the narrowest empty rtl box with an icon draws its placeholder "Add" touching the chevron.

## Picks, not confirmed

- Every line, not only the first, ends a slot short of the end edge (E + S): a wrapping flex row cannot reserve the chevron's room on its first line alone.
- The icon may share line one with the chevron alone when the first chip does not fit beside it.
- The chevron's column is given back when a page hides the chevron (`:state(affix-end)`).
