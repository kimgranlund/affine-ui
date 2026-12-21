# L-329 result: the alert's actions part

Built: `actions` part (`div[data-part="actions"]`, last in the body), `--pattern-alert-actions-gap` (default `var(--row-gap, 0.875em)`), `--row-gap` in the manifest's tokens, the example "Critical, with Retry". The part is a wrapping flex row; its top margin and the gap are the one property. A hidden part is `display: none`.

Geometry (alert 40F wide, critical, Retry and Dismiss small buttons): the row sits one `--row-gap` under the description, the buttons one `--row-gap` apart on one line, the alert keeps `--surface-padding` below the row; a public `--pattern-alert-actions-gap: 7px` moves both. Pinned boxes with no actions part (width, height, icon top, body, heading, description heights, body bottom): 10px 400, 50, 12, 26, 14, 12, 38; 14px 560, 82, 20, 42, 22, 20, 62; 22px 880, 146, 36, 74, 38, 36, 110.

Mutations (each in a snapshot copy, `check --only pattern-alert`; red in chromium, firefox and webkit at 10, 14 and 22px): margin 0 (row-top test), gap 0 (spacing test), hidden rule removed (hidden test), `padding-bottom: 1px` on the body (pinned test, nine lines), default 9px (row-top and spacing tests plus the manifest-matches-css line).

Check: `stack.mjs test L-329 --only pattern-alert,site,pages` green, 929 passes. The unmutated `--only pattern-alert` run printed a webkit `skip` (screen locked then, WebKit owed); the five mutation runs did run WebKit. Not run: the full check; a screenshot.
Pick, not confirmed: the part wraps (`flex-wrap`).
