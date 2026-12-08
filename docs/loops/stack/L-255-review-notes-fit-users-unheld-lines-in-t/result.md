# L-255: Review notes, fit users

Status: record.

Built: the review's notes 7, 10, 11 and 12 (L-222 to L-249 at green-99). Static check 515 passes; `--only list,block-composer,block-index,popup` 854 passes, both green. Every new test was shown red under its mutation (a mutation applied to a copy through `scratchpad/mut.sh`, popup.js through `check.mjs --only popup` in the tree, since `stack.mjs test` carries only the layer's scope).

- **List.** `list.test.js`: "a child resized by something the list cannot see": a custom property on an ancestor resizes three rows in a list of fixed height, with no mutation under it and no size change of its own. Red in three engines with `observe: () => []`. The manifest says "a descendant's class, style or hidden".
- **Composer.** `block-composer.test.js`: the model button is a tag not yet defined (a fresh name per size, 10, 14, 22px) in a box narrower than its label: no drop; once defined and a refit by `model = 'sonnet'`, it drops (so the fixture can). Red in three engines with the `:defined` line gone.
- **Block index.** Two tests. (1) The stage's height changes by a property on an ancestor, the block's own size the same: the group's block size follows. Red in three engines under each of `observe: () => []` (line 164), the verdict without `height` (166) and `#fit()` gone from `#syncStage` (273). (2) Under an ancestor `scale(0.0005)` (the stage's rect 0.38px, its CSS width 760px) a focused row opens on the stage: red in three engines with `#roomy` on the rect (141).
- **Popup test.** The two comparisons read `!(Math.abs(a - b) <= 0.02)`, and each of `direct`, `select` and `menu`, zoomed and not, must be finite. With `stepWidth` returning NaN it is red in Chromium, Firefox and WebKit (the comparison alone left Firefox green).

Picks, not confirmed: the scale 0.0005 (a rect under 0.5px is what separates the two spaces); the height test's 60px and 90px. Not run: the full check.
