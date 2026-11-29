# L-093: the review of L-074 to L-092, four blocking findings and its notes

Status: done.

Four groups, each with its own result file. Every fix has a test that was red before the fix:

- **A, the button** (`result-button.md`): an md `ui-button`'s label is back in inline flow (an inline-block, not a grid), so bare text and inline elements share one line, keeping their spaces, at 10, 14 and 22px in three engines. An empty end is H/2; an icon end is a floated cell H − B wide; one icon alone is inline, H − 2B wide. Pick, not confirmed: a set-width button with one icon end keeps the icon in its edge cell, with the label beside it. Left: when the label is wider than a set width, an end icon drops below the line.
- **B, the combobox** (`result-combobox.md`): a multiple combobox's text basis is min(2H, 100% − chevron − chip gap), so an empty box keeps its chevron on the first line; with chips it could still take a line of its own (the review of L-093 and L-094, fixed in L-095). L-092's wrong change to the test is reverted.
- **C, the text field** (`result-text.md`): a press in the start end puts the caret at the start, and in the end end at the end, under rtl too (`caretFromPress` in the base, the number's unit included); the textarea's text inset is H/2 − B, in line with the field's label and help; an end icon cell is H − B; the composition's `valueFor` has a test. Picks, not confirmed: `ui-otp` shares the press rule; an icon, span or kbd affix places the caret as the box does.
- **D, the notes** (`result-notes.md`): `mediaUrl` reads the host from the authority and refuses an empty one; the four lines that had no test now have one.

Also changed: `docs/model.md`, `site/news.mjs` (0.36.0) and the jig rail's comment no longer call the button a grid; the `--text-edge` use sentence no longer names a button or a field's label.
