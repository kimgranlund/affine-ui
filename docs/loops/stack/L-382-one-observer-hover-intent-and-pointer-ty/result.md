# L-382 result: one observer, hover intent and pointer type in core

Status: record.

Helpers (kit/core; headers updated, K11 green; no new core file, so no `CORE_PUBLIC` row):
- `element.js` `this.observe(target, init, fn?, { count?, shared? })` returns a count signal with `.observer` and `.stop()`; `fn(records)` runs in the delivery, `false` leaves it uncounted; `count` is a signal the class already reads (`#tick`); `shared` is one observer per target and init for every element that asks (button's `form`). Stops with the element.
- `change.js` `lastInputType()` (pointer type or `keyboard`), `pressedIn(el)` (the task of a trusted pointerdown in `el`), `heldIn(el)` (until its pointerup); `lastPointerType()` unchanged.
- `popup.js` `triggerOf(el)`, `inZone`, `hoverIntent(popup, trigger, options)` → `{ follow, reset, stop }`; options carry what differed between the twins (popupHoldsFocus, skipFocus, blurCloses, pressCloses).

Sites: 30 `new MutationObserver` in components and blocks now `this.observe` (tabs, tree, listbox, option, field, carousel x3, toggle-group x2, number, context-menu, button, menu x2, menu-item, text-field x3, checkbox-group, icon, grid, input, accordion, locale, menubar, select x2, combobox x2, composer x2, nav-menu, transcript, dialog, command); the `disconnected()` of checkbox-group and locale's observer teardown are gone. Dialog (core), tooltip, hover-card and listbox read the pointer from change.js; tooltip, hover-card and popover find the trigger by `triggerOf`; calendar's five formatters are a per-language cache.
Left: text-field's module-level per-root label observer (a module cache, K10 allows it); core's own (roving, fit, lens, toast, loader, specimens). Option and menu-item keep one observer each (their own text and name; a shared one would see every change of the page).

Tests, red on HEAD in Chromium and Firefox (WebKit owed to the batch): a hide by class and by style after mount drops a listbox's and a tree's active item (4 reds); the calendar builds no formatter on four repaints (32 built on HEAD). Red only because the export is absent: `observe` (count, callback, `false`, count option, disconnected refusal, shared one observer for 30 members, stop), the change.js trio. Not red, kept as guards: tab stop after a hide by class or style in a toggle group and a tab list (menubar not reached on HEAD); a script focus after a click elsewhere opens a tooltip and reveals a listbox row at once, while the trigger's own press waits.

Found: the container observers had no `class` or `style` (tree and listbox added both); `kit/CLAUDE.md` still says "do not write teardown" without naming `this.observe` (outside this scope); the listbox's old `#pressed` stayed true when a pointer was released outside it, `heldIn` clears at the window's pointerup.
