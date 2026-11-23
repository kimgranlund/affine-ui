# conformance: result (lanes L1 and L2)

**What a family builder writes** in a manifest outside `FROZEN` (`kit/test/cases.js`) whose role takes focus: `a11y.pattern` (`{ name, url }` on `https://www.w3.org/WAI/ARIA/apg/patterns/…`, or null), `a11y.tabStops` (Tab stops in `example`), and `a11y.keymap`, a row per line of `keys` at least (the type is `KeyRow` in `kit/manifest.ts`). A row:

```ts
{ says: KEYS[0], markup: '<ui-tabs aria-label="Views">…</ui-tabs>', start: 'tab', before: ['ArrowRight'], keys: ['End'],
  expect: { focus: 'ui-tab[value="c"]', states: { 'ui-tab[value="c"]:state(selected)': true }, attrs: { 'ui-tab[value="c"]': { 'aria-selected': 'true' } }, changes: 1 } }
```

Also `kit/test/<id>.test.js` with a test named "… geometry at 10, 14 and 22px", and, if its `static agent` has a `key`, `kit/test/beforechange/<id>.js` (rows as in `beforechange.test.js`; it imports its own define file). A state may carry `drive: { keys, start? }` or `{ attrs }` for the reach lines. A sentence a row cannot prove (a held key, a timer) goes in `behaviour`, not `keys`.

**Lines.** Static, section `conformance`: FROZEN only shrinks; the geometry test; the beforechange file; anchor syntax inside the floor; their fixtures. The a11y and drive faults print on each `kit/<id>: the manifest holds to the schema`, proven by 19 new rows in `schema: the manifest checks catch each fault in their fixtures`. Per engine, after reach: `ui-<id> keys follow its keymap`, `roles are named and owned`, `has its tab stops`, `shows where focus is after each row`. `kit/test/conformance.test.js` proves each judgement on a fixture element.

**Picked beyond the plan, not confirmed:**
- `FROZEN` lives in `kit/test/cases.js` (it imports nothing, so check.mjs imports it): "at most 18, each in the registry".
- Interactive roles: button, link, checkbox, switch, radio(group), combobox, listbox, slider, spinbutton, textbox, searchbox, tab(list), menu(bar), menuitem*, tree(item), grid, treegrid. `option` and `gridcell` are exempt.
- The row's root is the mount's outermost element: the component, or, for an item (`ui-tab`, `ui-menu-item`), the container its rows mount. `disabled`, `changes` and bare-word states are read on it.
- `expect.states`: a bare word is `:state()` on the root; a key with `:` or `[` is a selector in the mount. `focus: 'next'` means focus left the mount forwards. `changes` counts `change` from the root or inside it.
- A row whose `expect` already holds before its keys fails. The disabled pass also focuses the root by script when Tab passes it by, and compares markup, value, checked, the manifest's states and open popovers; it is skipped without a `disabled` prop.
- Names are read from the element in every engine, and also from Chromium's tree after the keys. Owners pass over `group`, `rowgroup`, `none` and `presentation`.
- Anchor floor, from `docs/loops/core-popup/result.md`: no `position-anchor: normal` or `none`; `position-area` is two physical keywords and not `span-all`. It is read from CSS text only, not from scripts.
- The select's lines on the 500 ms reset, scrolling into view and held keys moved from `keys` to `behaviour`. The catalog carries `pattern` and `tabStops` but not the rows. `catalog.md` prints the pattern.
- A layer manifest (block, shell) is not held to the keymap rule yet.

**Guide sentences.**
- `kit/CLAUDE.md`, step 3, append: "If it takes focus, fill `a11y.pattern`, `tabStops` and `keymap` (`KeyRow`, `manifest.ts`). `check` runs every row in three engines with trusted keys, then again disabled, and reads names, owners, Tab stops and the focus ring."
- `kit/CLAUDE.md`, step 5, append: "Name one test `geometry at 10, 14 and 22px`. A control whose `static agent` has a key also gets `test/beforechange/<id>.js`."
- `scripts/CLAUDE.md`, line 17, after "parser-form lines of `a`, `b`": "and its conformance lines; `conformance` names the fixture file".
- `scripts/CLAUDE.md`, line 56 (it repeats a gap that STATE holds), replace with: "Then the conformance lines, on a page of their own, for each manifest with `a11y.keymap` (`kit/test/conformance.js`), 20s per component. They check the keymap rows, enabled and disabled, roles named and owned (Chromium's tree as well), the Tab stops of the example, and a drawn focus after each row. The fixtures are in `kit/test/conformance.test.js`."
