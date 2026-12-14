# L-377 result

Status: record.

Built in the worktree `.claude/worktrees/stack-L-377`, uncommitted.

1. No "should": 5 in README.md, 1 in packages/tokens/README.md, 1 in packages/kit/README.md ("You should see" to "You see"), 14 in manifests and comments (listbox, checkbox, button x2, switch, icon x2, select, index, checkbox-group.js, choices.ts x3 questions), 1 in tokens/CLAUDE.md. `grep -w should` over the scope now finds 0. Rows of docs/decisions.md that quote the user's "should" are unchanged (their words).
2. Decision rows: 6 had an empty Cost cell (D108, D109, D133 to D136); each now has one, restated from its own row's text (no outside source). D28 and D152 only look short to a naive cell count (`\|` inside a cell). Rows D183 to D193 untouched.
3. D177: kit/core/dismiss.js prose (about 30 places), combobox (2 manifest lines, plus 3 where a block was meant), popover and date-picker manifests say "dismiss layer"; concept `dismiss-layer` in docs/vocabulary.json; `dismiss` is a layer compound in scripts/token-schema.mjs. The vocabulary check reads dismiss.js's comments and the dismiss-stack phrases of the component and pattern manifests (5 new fixtures, red when the compound is missing). kit/blocks (nav-menu, index, command, trigger) still say a bare "layer": outside this scope, not read by the check.
4. D179: choices.ts, select, radio-group, toggle-group and checkbox-group say "seven options or fewer" and "more than seven" where they said "a few" and "many" (8 phrases). Carousel's "a few slides" stays (D179 names options).
5. kit/core/popup.js header: the slide paragraph now describes the side with more room, capped and scrolling (D186, D190); position-try-order is "not used by choice", no longer "later than the floor".
