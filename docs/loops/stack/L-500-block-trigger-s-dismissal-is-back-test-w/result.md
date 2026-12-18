# L-500: block-trigger's dismissal-is-back test waits for the re-arm

**The flake** (green-160, green-172, PR 34): Chromium, "block-trigger panel: a modal dialog opened from inside … and a press outside closes it again: the dismissal is back", expected false, got true; it passed alone and on rerun.

**The cause.** The test waited for focus to come back to `#first`, then pressed outside. Chromium and Firefox return focus inside `dialog.close()` itself, while the panel mounts its dismissal again only in a `#later` task after the dialog's `close` event (`#under` in `kit/blocks/trigger/trigger.js`). Under load an input event, which Chromium schedules ahead of timers, can arrive between the two and land on no dismiss layer. No kit change: a person cannot press within that task, and moving the remount ahead of the focus mend would change what a focus return outside the panel does in WebKit.

**Red first.** With the remount delayed 300 ms (a mutation of `#under`), the old test failed this assertion in Chromium, Firefox and WebKit. The test now awaits the dialog's `close` event, then `t.settled` (the remount is held work); with `#later` delayed 300 ms it passed in all three engines (866 lines of `--only block-trigger`, 0 FAIL).
