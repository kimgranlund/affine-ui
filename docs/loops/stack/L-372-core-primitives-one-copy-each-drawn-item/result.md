# L-372 result: core primitives, one copy each

Status: record.

Helpers (all in existing core files, so no `CORE_PUBLIC` row; headers updated, K11 green):
- `roving.js` (it already owns items, tab stops and "focusable"): `drawnIn(root, el)` (hidden attribute, display: none up to root, visibility; root and above do not count, so a closed popup keeps its items), `itemsOf(root, selector, own?)` (owned by `own`, drawn), `disabledOf(el)` (property if boolean, else attribute).
- `fit.js` (it owns `lengths()` and the zoom rule): `reveal(el, { box, axis, clear, whole, height })`, in the box's own pixels (rect distance over rect / lengths ratio).
- `modal.js`: `topModal(doc)` (innermost holder of focus, else last open); `behindModal` uses the same holder.

Sites moved: listbox, tabs, tree, toggle-group, menu, menubar, carousel (drawn); radio-group (owned and drawn, new); disabled read in radio-group, tree, listbox, select, combobox, checkbox-group, menu, menubar; reveal in listbox, select, combobox (one-line `#reveal` wrappers), tabs, tree, grid (their copies and grid's export removed); `topModal` in live.js, toast.js, tooltip, hover-card, trigger (3 sites).

Tests (`kit/test/primitives.test.js`, in suite.js; one in `block-trigger.test.js`), red on HEAD's code in Chromium and Firefox (WebKit not run, the screen was locked): class and visibility hidden option, tab, button, tree item, menubar item, menu item taken by a key; nested radio group's and a hidden radio taken; a radio whose disabled is an attribute with no property chosen; reveal under scale 0.5 and 2 and zoom 0.5 and 2 (listbox, tabs); a tooltip shown under a second modal; the trigger panel dismissed by a second modal opening over its dialog.
Not red (said so): hover-card under a second modal (green on HEAD, kept as a guard); the `reveal` and `topModal` unit tests are red only because the export is absent; the tree's disabled test (property-less item) goes with the radio one.

Left, and why:
- `grid.js` `drawn`, `block-index` and `nav-menu` `drawn`: they judge the whole page (a box, a closed dialog around counts), not up to the container; the headers say so.
- `checkbox-group` boxes: owned, not drawn-filtered (not a key container; a hidden checked box would drop out of the value). `select.options`: no drawn filter today, not claimed.
- Containers' MutationObservers do not list `class` or `style`: a hide by class after mount is seen at the next key (roving's observer re-reads), not by `#tick` readers.
- toggle-group hands roving every owned button and names an undrawn one in `disabled` (roving's contract), so its tabindex stays -1 as an existing test requires.
- A `disabled` shadowed to undefined stands for a child not upgraded (the suite cannot make one).
- WebKit owed to the batch.
