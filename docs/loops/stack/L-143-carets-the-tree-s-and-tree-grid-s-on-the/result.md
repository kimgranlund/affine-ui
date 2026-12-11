# L-143: Carets: the tree's and tree grid's on their line, the calendar's and carousel's at the small size

Status: built.

Built: the tree grid's caret box sits at half a line (`0.5lh`) from the line's top, not at the font's x-height middle; the calendar's and carousel's `--*-glyph-size` default is `--icon-sm` (F); their boxes are unchanged. New test `kit/test/carets-line.test.js` (in `suite.js`); `carousel.test.js`'s md-caret assertion now reads `--icon-sm`.

## Picks, not confirmed

- `0.5lh` for the tree grid's caret.
- The carousel's dot stays half of md.

## Found

- The tree's caret box was already centred on its row to 0.02px at 10, 14 and 22px in three engines (its test passes without a change); a 1px lowness at 3x was not reproduced in Chromium screenshots at 14 and 22px, so the tree was left as it is.
- The tree grid's caret was 1.4px (10px text) low in Chromium (8.375 against 7), 0.87 in Firefox, 1.14 in WebKit: red before, green after.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-143 to L-147 (2026-12-02, at f0a6752)** passed L-144 to L-147 and failed L-143 on one regression: the tree grid's caret hangs half a line from the line box's top, so beside an md button or an avatar in the first cell it sits 3 to 13px above its label at 14 and 22px (three engines); fixed in L-148 (the caret's box is a zero-width line of no height on the label's baseline, so it takes the middle of a label in the cell's own font whatever else the line holds; six shapes, three of them (md button, avatar, a tall inline-block) red before in three engines), which no reviewer has read. Its sentences fixed in L-149 and here. 14 mutations, each caught. Left: in Chromium and WebKit a page's unitless `--popover-radius: 0` (or a list's) under a lit material loses the popup's ground (old, before the range); a `span.tag` or `span.count` in an Editorial button took the capitals (the tag "V1.2" grew 40.91 to 49.30px): they keep their own case since L-150 (D97); the tree was never measured low (L-143 left it). Its learning, not written (the guide is at its budget): when a fix re-anchors an inline mark from the text to the line box, test a line made taller by an inline control too.
