# Firefox bug report (L-408): to file at bugzilla.mozilla.org

Filed 2026-12-15 as https://bugzilla.mozilla.org/show_bug.cgi?id=2105683. Attach `repro.html` from this folder, with `html { zoom: 2 }` added to its style (it is shown without, as the baseline).

**Product / component:** Core, CSS Parsing and Computation.

**Title:** A registered `<length>` custom property set in `em` is zoomed twice under CSS `zoom` when substituted into `calc()`

**Steps**

1. Register `@property --F { syntax: '<length>'; inherits: true; initial-value: 0px; }`.
2. Set `html { font-size: 14px; zoom: 2; }`.
3. On a div set `--F: 1em; height: calc(4 * var(--F) - 26px);`. On a second div do the same with an unregistered `--G`.
4. Read each height with `getComputedStyle`.

**Expected:** both 30px (4 × 14 − 26), as without zoom.

**Actual:** the registered one is 86px (4 × 28 − 26): the zoom is applied to the computed length once more on substitution. The unregistered one is 30px.

| Engine (2026-12-14, macOS, Playwright 1.65.1) | no zoom | `zoom: 2`, registered | `zoom: 2`, unregistered |
|---|---|---|---|
| Firefox 159.0 | 30px | 86px | 30px |
| Chromium 159.0.8154.6 | 30px | 30px | 30px |
| WebKit 27.2 | 30px | 30px | 30px |

Browser zoom (Ctrl +) is not affected; only the CSS `zoom` property is.
