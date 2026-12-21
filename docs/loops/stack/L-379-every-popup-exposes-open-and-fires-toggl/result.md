# L-379 result

Status: record.

D175 built: menu, select, combobox and date-picker declare `open` (`static props`, `attribute: false`, a property only, as popover, tooltip and hover-card) and fire `toggle` on themselves.

- `kit/core/popup.js`: `relayToggle(host, popupOf)` fires the part's `toggle` again on the host (a non-bubbling ToggleEvent, same oldState and newState). Select, combobox, date-picker use it; menu is its own popover, so its native `toggle` already fired. Header corrected: the `place` mention is gone.
- Manifests: the `open` prop on all four; the `toggle` event on select, combobox, date-picker. Class and manifest agree.
- `kit/test/popup-contract.test.js` (in `suite.js`): one table over the seven popups, three tests each (declared prop, state, write opens and closes, one toggle each; a person's open and close, one toggle each; removal while open leaves no document or window listener).
- Red on the old code, Chromium and Firefox: select, combobox, date-picker on all of the first two rows; menu on the declared prop only. The three references were green. Listener row was green on all seven.
- Green: `--static` (635 passes) and `--only` of the seven, select-popup, menu-item, context-menu, menubar, conformance (1,587, Chromium and Firefox). WebKit owed to the batch.

Picks, not confirmed: `open` has no attribute (the majority; "reflects" is `:state(open)`); an embedded combobox is not a popup and fires no `toggle`; `beforetoggle` is not relayed.
