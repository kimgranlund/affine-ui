# Sheet fix: what the five copying recipes must do

Recipes that copy `kit/recipes/sheet` (index table, tag, grid, story, specimens):

- **hidden.** A rule that sets `display` on a root or a part overrides the UA `[hidden]`. End the stylesheet with
  `<selector>[hidden], <selector> [data-part][hidden] { display: none; }` (as `sheet.css` does) and test a hidden root, part, label and body: computed display `none`, height 0.
- **A scrolling part and its focus ring.** A part with `overflow` other than visible clips an outline at its edge, and `overflow-x: auto` makes y scroll too.
  Bleed it out into room that already exists and pad it by the same: `margin: -X; padding: X` on the sides that have room (the sheet's body: one part padding above and below, one gutter at its start).
  Use a token's private name for X; add no length. Do not bleed on a side that has no room (the sheet's end side is the sheet's edge, so a ring on a control flush at the body's end is still clipped).
  The part's box is then larger than its content: tests must read the content box (box minus padding). Test with a control that carries an outline, flush at the start and top, in the wide and the folded state; the test must fail with the bleed removed.
- **em fallbacks on a part with its own font size.** An `em` in a private name resolves on the element that reads it. A label that is an h2 or h3 reads it at the UA heading size, so without the tokens the column and the fold were wrong.
  A registered `@property` would fix it, but the layer check refuses any rule that is not in `@layer kit` and starting at the selector, so the sheet pins the part's text size instead:
  `--recipe-sheet-label-font-size` (default `var(--text-body, 1em)`) on the label, which makes its `em` the part's. A page that gives the label a role class (a size of its own) reintroduces the difference, without the tokens only.
  A copying recipe whose part has to keep a different size writes its fallbacks as `calc(Nem / size)` (`kit/recipes/CLAUDE.md`, item 6), and tests a frame with and without the token files at 16px for each element the part may be.
- **Frames.** The check's headless line renders one host at 600px, so a fold or a column that depends on width needs its own frame test: `frameOf` in `kit/test/recipe-sheet.test.js` loads a page with or without the token files.
