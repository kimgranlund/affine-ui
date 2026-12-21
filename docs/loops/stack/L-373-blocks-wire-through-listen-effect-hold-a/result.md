# L-373 result: blocks wire through the element

Status: record.

Sites moved (kit/blocks; kit/shells held none):
- K3: composer `dictate` and `voice` through `this.emit` (manifest and header say composed, cancelable). Kept raw, listed with reason: composer `submit` (does not bubble), `tool`, `stop`, transcript `end`, command `command`: each manifest says "not cancelable", pinned by tests; `emit` is cancelable. kit/components: none.
- L2: trigger's window pointermove/up/cancel are `this.listen` for the connection, read only while `#press` is held; `disconnected()` in trigger, dialog, command, block-index became `this.effect(() => () => …)` registered last. block-index's scroll and resize through `this.listen`. Timers and frames of block-index (hover open and close, refit) and trigger (three tasks) go through a `#later` that `hold()`s its promise, a cancel resolving it (as transcript's already did).
- L3: block-index's caption and card through `index.view.js` (`Caption`, `Card`, manifest `view`); jig's none button through `NoneButton` in `jig.view.js`.

Check lines (scripts/check/layers.mjs): K3, L2, L3, K5/K6, each with its own "on fixtures" line, and one grounding line (a listed site that is gone, or has no reason, fails). Mutation: one fault per rule planted in dialog.js, static run: all four rule lines red, fixture lines green; reverted.
K5/K6 lists: nav-menu and block-index `drawn` (page-wide, L-372), grid, list, tabs `disabledOf`.

Proof: static 648 passes; `--only` the seven blocks, 1170 passes in Chromium and Firefox; WebKit owed to the batch. Not run: a neutered-regex pass of the fixture lines.
