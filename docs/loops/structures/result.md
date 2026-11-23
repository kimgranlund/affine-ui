# structures pilot: ui-tree and ui-tree-item

Status: record of the F5 pilot lane (docs/loops/parity/plan.md, "F5 structures, Pilot"), 2026-11-22.

## What a sibling copies, and what it changes
- **Provider and items.** `tree.js` holds `value` and the active item and provides `TreeContext { value, active, disabled, tick }`; `tree-item.js` consumes it and writes its own aria and states. Copy this split for `ui-treegrid` (rows instead of items); `ui-grid` drops the item class and uses `gridNav` on the author's cells.
- **Active mode, not focus mode.** Focus stays on the root (one tab stop, `tabStop()`); `roving(..., { mode: 'active' })` and `typeahead(..., { current })` move `#active`; the root writes `aria-activedescendant`, the item `:state(active)`. A nested item's box holds its children, so a focus ring on the item would ring the subtree; the ring and the tint are on the item's `::before`, as tall as the row. The treegrid keeps this; the grid, whose cells are leaves, may use focus mode.
- **Structure from one observer.** A MutationObserver on the root (childList, subtree, `hidden` and `data-part` only, never an attribute the kit writes) bumps a `tick` signal; one effect writes `aria-level`, `-setsize`, `-posinset` and `role="group"`. Visible items are computed from `expanded` signals and `hidden`, and are the only items given to roving and typeahead.
- **Row layout.** The item is `display: flex; flex-wrap: wrap`: the created toggle part (slot square, one margin round it) and the label text on the first line, the group part at `flex: 0 0 100%` with `padding-inline-start: --slot + --gutter`. `line-height: 1` on the item, so the toggle box, not the inherited body line, sets the row at `--control-height`. Collapse is CSS (`:not(:state(expanded)) > [data-part=group] { display: none }`), no DOM write.
- **Tests.** `kit/test/tree.test.js` holds the keys, structure, disabled, dynamic items and geometry, and a short runner for `beforechange/tree.js` and `tree-item.js`; delete that runner once `beforechange.test.js` imports rows by id.

## Picks beyond the plan
- Active-descendant mode (above), and the ring drawn by `tree.css` on `ui-tree:focus-visible ui-tree-item:state(active)::before`.
- `expanded` from a gesture (Right, Left, a click on the toggle part) has reason `press`; `change.js` has no expand reason.
- A click on the toggle part opens or closes and does not select; a click elsewhere on the row selects. Selection never follows the arrows. PageUp and PageDown are left alone (`page: 0`).
- A parent is an item with a group part; a leaf still gets an empty toggle part so labels line up. `aria-selected` is "true" or "false" on every item in a tree; `aria-expanded` only on a parent. They are attributes, not ElementInternals, so the keymap's `attrs` can read them; an author's `aria-level` is overwritten.
- Disabled item: muted colour on its row only (its children keep theirs), skipped, never selected or opened. `ui-tree` has `disabled`; it is a `UIElement`, not a form control.
- `agent`: tree `{ key: value, state: [disabled], actions: [setValue, select], items }`, item `{ key: expanded, state: [disabled], actions: [toggle, expand, collapse] }`.

## What the plan or core got wrong, or lacks
- **Kinds.** The plan gives items `option` and `control`; `KIND_ROLES` in `scripts/check.mjs` allows those only for roles `option`/`radio` and its control list, so `treeitem` fails. Built as tree `["group"]`, item `["part"]`. The gate kept the table as it was, so these kinds stand. To restore the plan: add `treeitem` to `KIND_ROLES.option` and `.control` and `ROLE_KINDS.treeitem = ['option', 'control']`; `tree` to `ROLE_KINDS` if it should be `control`.
- **`kit/test/index.html`** must link every component's CSS (the page-links line), so this lane added two links there, outside its file list.
- **beforechange rows** now run from `beforechange.test.js` by id; each rows file imports its own define files. `tree.test.js` no longer runs them.
- **Accessible name.** A treeitem's name from content includes its child items' text; nothing here reads the name a screen reader gives a parent. A sibling with labels to protect needs a label part or `aria-labelledby`.
- **Core:** nothing patched. `typeahead`'s default label is `textContent`, wrong for any nested item: pass `label`. RTL is handled for Left and Right in the tree, but the caret is not mirrored and nothing tests RTL.
- **Proof.** 16 deliberate breaks of tree.js, tree-item.js and tree-item.css, one at a time, each turned its group red in three engines. The first hidden-item test could not fail (its fallback was also the right answer) and was rewritten until it did.
- **Gate fault:** `kit/test/conformance.js` passes over `group` when it looks for a treeitem's owner, then lands on the parent treeitem and fails a nested item, though ARIA 1.2 lets a treeitem sit in a group. Fix: accept `group` as an owner of `treeitem`, or stop the walk at a group under a treeitem or a tree. Every other keymap, tab-stop and focus line passes, so the component was not changed.
