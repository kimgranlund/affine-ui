# structures-fix: the tree pilot's review findings

Status: record of the fix lane for the F5 pilot's review (docs/loops/structures/result.md), 2026-11-22.

## What was fixed, by finding
1. **Scroll.** `#moveTo(item)` in `tree.js` sets the active item and scrolls its row (the `::before`'s height) into view: each scrolling box around it, then the page, by the least amount, as `select.js`'s `#reveal` does for its list. Roving, typeahead, Right, Left, a click, `select()` and `setValue()` all go through it.
2. **Long labels: truncated (the pick).** The item is now a block with `padding-inline-start: --tree-item-label-start` (toggle margin + slot + gap). The toggle is an inline box pulled into that padding, and the label stays on one line, `nowrap`, cut with an ellipsis. Its `line-height` is the row height, so the row stays `--control-height` and the ground and ring match it. The group's margin is `indent − label-start`, so each level still moves by slot + gutter. Wrapping beside the toggle was turned down: with child items inside the parent's box, CSS cannot give a wrapped parent row a ground of the right height.
3. **Clicks by height.** A pointer's click (detail > 0) goes to the visible item whose row band holds `clientY`. A click with no pointer goes to its target's item. The toggle opens or closes a parent only; on a leaf it selects.
4–5. The tests now assert a non-empty `aria-activedescendant` that `getElementById` resolves to the active item, and a typeahead string ("docsg") that only an own label tells apart.
6. **Kinds:** tree `["control"]`, item `["option", "control"]`. The tree's part and the group part accept `option`. A new counter-example: a tree inside a link breaks `nested-interactive`. A `ui-icon` directly inside a tree is still only advice, since it is not interactive.
7. `#visible()` walks every element between an item and the tree: a hidden group part hides its items.
8. **RTL.** `:dir(rtl)` mirrors the closed caret (`scaleX(-1)`). The open caret is the same rotation in both directions. A test covers the keys, the indent and the caret.
9. `:state(empty)` on the tree while no item can be active. With visible focus, the tree then draws the ring on itself.
10. One test per line the review listed. Each was shown red with that line removed (below).

## Picks, not confirmed
- The caret is a `clip-path: polygon(37.5% 25%, 68.75% 50%, 37.5% 75%)` triangle, drawn in `currentColor` on the toggle's `::before`. It is `--icon-sm` square, has no length literal, and is rotated `90deg` when open.
- `--tree-focus-offset: -2px`: the ring sits inside the row, so a neighbouring row's ground does not cover it.
- The gap from the toggle to the label is `--tree-item-gap: var(--gutter)`. It was the toggle's own margin before, equal at the default factor.
- Truncation over wrapping (2); `:state(empty)` as the name (9); a page scroll as well as a box's in `reveal`.

## Proof
21 mutants, each one line of the fixed code put back as it was (or removed), were run one at a time with `--only tree,tree-item`. Each turned its test red in three engines. Two were green at first and their tests were strengthened until they went red: Left to a disabled parent (the fallback matched by chance) and the nested-tree guard (a pointer click is placed by height, so only a script's click() reaches it). In every mutant run, `site/dist/site.html is current` also failed, because the site bundles the tree and was not rebuilt; it passes on the built tree. The final run: build, `check:static` and `--only tree,tree-item,beforechange,conformance`, 0 FAIL in three engines.
