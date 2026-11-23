# pickers: result (siblings `ui-combobox` and `ui-toggle-group`)

**`ui-combobox`** (`kit/components/combobox/`). A UITextElement whose text part has role combobox, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls` and `aria-activedescendant`. The author's `[data-part=list]` of `ui-option` becomes a named `listbox` with `popover="manual"`, anchored by `anchorPopup` under the box. It is one layer of `dismissable` with Escape on, filtered by `hidden`, and reads `SelectContext`. Keys: typing filters and opens; Down and Up open on the first and last option, then move and wrap; Alt+Down and Alt+Up; Enter chooses; Escape closes, then clears; Left, Right, Home and End drop the active option. A choice closes the list, then fires `beforechange` with reason `item-press`, then input and change. The list follows the live `:popover-open`, and Escape inside an open ui-popover closes only the list (measured in three engines). 14 keymap rows, 12 beforechange rows, 14 tests.

**`ui-toggle-group`** (`kit/components/toggle-group/`). A UIElement with role `group` over author `ui-button`s. `value` and `values` follow the listbox's shape (key `values` with `multiple`). It writes `aria-pressed` on every drawn button. `roving` runs in focus mode, horizontal, with wrap. `disabled` writes `disabled` on the buttons that have none and removes only its own. 11 keymap rows, 16 beforechange rows, 7 tests.

**Picks beyond the plan, not confirmed:**
- A choice writes the option's *value* (its text unless it has a value attribute), as a native datalist does. An option whose value is `''` clears the text. `:state(selected)` means the value is the text.
- The filter is derived from the text. An option is shown when its text or its value starts with the text, ignoring case. So after a choice, reopening shows only the options that start with it (the APG's list autocomplete). Mid-composition the filter keeps the text from compositionstart.
- Typing opens the list only when an option is shown, and nothing is active (manual selection). A press in the box opens it. A pointer moving over a row moves nothing.
- Enter on an open list with nothing active closes it and is not prevented, so it commits and submits as in ui-input.
- Escape on a closed list clears through `proposeText` (reason `input-change`, then input). With empty text it is left alone, so an outer popover takes it.
- Readonly: the list opens and the keys move the active option; a choice only closes the list. This was forced: `kit/test/cases.js` crosses `readonly` with `open`.
- No icon, no chevron button, no multi-select, no inline autocomplete. `open` is state, not a change key.
- Toggle group, single mode: pressing the pressed button releases it, so none may be pressed. The reason is `press`. Pattern: Button, since APG has no toggle-group page. It submits nothing. Its gap is `--row-gap`.

**What the pilot, core or gate got wrong:**
- Timing: a `queueMicrotask` reset of a "refused" flag, set in the base's `input` listener on the text part, had cleared before the combobox's own listener on the same part. Measured: the test failed in Chromium and WebKit and passed in Firefox. Inferred, not measured: microtasks run between the listeners of a trusted event. So the combobox overrides `proposeText` and remembers the refused event; `text.js` uses the same reset for its own `#refused`.
- Gate: `cases.js` skips only `user-invalid` for readonly, so any popup text control must open while readonly.
- `option.manifest.ts`: `within` gained `ui-combobox > [data-part=list]`. Its summary still names a select and a listbox only. An option's `aria-selected` means "its value is the text" here. The APG example may put it on the active option instead: not checked, a pick.

**Red proofs.** Each mutation was made, `--only combobox,toggle-group` run, then reverted (`scratchpad/lane-pickers/mutate.py`).
- Combobox, red: no filter; no wrap; no reveal; Enter not prevented (fails by name on `submits`); the filter not frozen while composing; a refused edit opening the list; the `[hidden]` rules; no live `:popover-open` sync; Escape off on the list's dismissable; a list press moving focus; the active option not dropped; Home keeping it; Escape never clearing; typing not opening; a choice writing the label; list offset 0; no `min-width`; the list unnamed; no `:focus-within` ring; no Alt+Down; no click-to-open; focus leaving not dismissing.
- Toggle group, red: single mode never releasing; multiple proposing one; no wrap; enabling stripping the author's `disabled`; no `[hidden]` rule; only "true" written; no `disabled` written; the hidden and nested filter in `buttons`; disabling a nested group's buttons; gap 0.
- Green under mutation, so removed: the filter's skip of author-hidden options (the next lines already leave such an option alone), and a `data-tabindex` marker against `tabStop()` (roving's effect re-runs on `disabled` and wins; a test now disables and re-enables single buttons).
- Green under mutation, kept as second guards: `active` shown only while open (closing clears it), the keydown's `isDisabled` (each action checks it too), and the group's click guard while disabled (a disabled ui-button stops its own click).

**Not verified:** right to left (not supported; the manifest says how each engine places the list). The list flipping above the box is tested since `pickers-fix`.
