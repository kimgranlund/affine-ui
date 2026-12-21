# L-214: The composer's model button drops to its caret when the bar has no room (D124)

Status: record.

Asked, in these words: "Drop to the caret"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`, `site/news.mjs`.

## What to build

D124 (`docs/decisions.md`): when the composer's bar has no room for the model button's label, the button shows its caret alone; the row stays in the box and does not scroll.

- Today (`kit/blocks/composer/composer.css`): the model button (`[data-part="model"]`) shrinks with `overflow: hidden; text-overflow: ellipsis`. In WebKit at 22px text in a 22em-wide composer it squeezes under its caret cell (65.77px against 60) and paints "C…" over the caret (L-213's `result.md`).
- Build: the label is dropped when, cut with an ellipsis, it would be narrower than one H (the orchestrator's pick, D124; state it in `result.md`); between that and full width the ellipsis stays as now. With the label dropped the button is its caret alone (an icon-only shape: square, H wide), keeps the chosen model's label as its accessible name (an `aria-label` the block writes, or the text kept in the tree but not drawn: your call, name it), and gets its label back when room returns (a resize, a model pick, a text size change). The block writes the label (`composer.js`), so it may measure; a ResizeObserver on the bar or the block is fine. Expose it as a state of the block or the part if a page needs to style it (name it in `result.md`; update the manifest's states and parts sentences).
- Do not make the round rule (`:state(icon-only)`) depend on this unless that is the cleanest; the caret-only model button may keep the control radius or be round: pick, and say which.
- Tests in `kit/test/block-composer.test.js`, each red before in the engines where it can be: at 22px text in a 22em composer the caret is not painted over (the label's box does not overlap the caret's) and the row does not overflow the box, in three engines; the accessible name is the model's label while dropped; widening back restores the label; at 14px in a wide composer the label is whole (unchanged). Prove each red without your change.
- `site/news.mjs`: if it holds an entry under work for the next version, add one sentence; if its newest entry is 0.39.0 and the check holds it there, leave it and say so.
- Build, `node scripts/stack.mjs test L-214 --only <the composer test names>`, and write `result.md` beside this brief (picks, what was red before, what is left: a row too narrow even for the caret alone, which still overflows; measure where that starts).
