# listbox-fix: result (the review of the `ui-listbox` pilot)

**Fixed, each red on the pilot's code, then green in three engines:**
1. First press. A `pointerdown` in capture marks a press, and the focus it gives no longer scrolls to the active row, so the click lands on the row pressed. There are two tests per mode: a scrolled list clicked at a visible row, and an unscrolled list with `value="y"` clicked at row c. A Tab still reveals the active row (its own test, red with the reveal removed).
2. `value=""`. It works as in ui-select: a key, a click, `value=""` and a write of `''` all select the option. `value` reads `''`, `values` reads `['']`, the option is submitted as `''`, and in single mode `required` reads it as missing. The setter no longer maps `''` to none. When nothing is selected, moving onto that option writes the selection with no event: `value` reads `''` either way, so `proposeChange` sees no change, the same as ui-select's pick of it. Picked, not confirmed.
3. Hidden ancestors. `options` leaves out an option that is hidden, or that sits inside a hidden element in the listbox: no key, no value, not in `items()`. Tested with a hidden group between drawn options, shown again.
4. Reconnect. `disconnectedCallback` clears focus. A move within one task never calls `disconnected()`. This was red in Firefox and WebKit; Chromium passes either way.
5. Unguarded lines. Each test below is red with its line mutated:
   - Cmd+A;
   - a held Space (two keydowns, so a repeat that toggled would end where it began);
   - Shift+C typed (never extends);
   - the multiple-mode refusal, now over three options with the active option asserted.
6. Keymap. The first four rows use five options, starting at the middle one, so Down is not End and Up is not Home.

**Sentences.**
- The listbox manifest says what the review gave, plus the new behaviour and its kinds `form-control, control`.
- The option manifest and the `option.css` header now speak of both homes: the summary as given, and two options with one value both reading selected in a listbox.

**Picks, not confirmed:**
- The empty-value moves above.
- A selected option that becomes disabled stays selected and is still submitted.
- The listbox's width grows by a few pixels when its widest row is selected. Weight 500 on a `max-content` row causes it, and no rule using tokens alone reserves the bold width. Recorded, not fixed.

**Found:**
- `drive()` has no wheel step, so the "after a wheel" test scrolls by script.
- WebKit's own `elementFromPoint` misses a row in a list scrolled by script: it finds the listbox at the row's centre once the select's test files have run before. Alone, it finds the row. So in WebKit that half asserts only that the list did not scroll, and the unscrolled half runs everywhere. Chromium and Firefox must hit-test the row, and the test fails if they don't.
