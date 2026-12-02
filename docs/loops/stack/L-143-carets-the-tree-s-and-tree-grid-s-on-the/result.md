# L-143: Carets: the tree's and tree grid's on their line, the calendar's and carousel's at the small size

Status: built.

Built: the tree grid's caret box sits at half a line (`0.5lh`) from the line's top, not at the font's x-height middle; the calendar's and carousel's `--*-glyph-size` default is `--icon-sm` (F); their boxes are unchanged. New test `kit/test/carets-line.test.js` (in `suite.js`); `carousel.test.js`'s md-caret assertion now reads `--icon-sm`.

## Picks, not confirmed

- `0.5lh` for the tree grid's caret.
- The carousel's dot stays half of md.

## Found

- The tree's caret box was already centred on its row to 0.02px at 10, 14 and 22px in three engines (its test passes without a change); a 1px lowness at 3x was not reproduced in Chromium screenshots at 14 and 22px, so the tree was left as it is.
- The tree grid's caret was 1.4px (10px text) low in Chromium (8.375 against 7), 0.87 in Firefox, 1.14 in WebKit: red before, green after.
