# L-200 result

Status: record.

The alert's column gap between icon and body is `var(--text-edge, 0.875em)` (2M, D116) where it was the padding less the border: 2, 10, 26px at 10, 14, 22px text in the default theme (11, 19, 35 before). `--pattern-alert-gap` stays the page's override. Changed together: `kit/patterns/alert/alert.css` (default and comment), `alert.manifest.ts` (default, note, `--text-edge` added to `tokens`), `kit/test/pattern-alert.test.js`.

Proof: the geometry test at 10, 14, 22px reads icon right to body left against `--text-edge`; red before the change in three engines (9 FAIL lines), green after.

Moved: every `div.alert` (the demo's alerts, the alert's site sheet and specimens). Not moved: the toast (own stylesheet); the alert dialog is a dialog pattern.
Fallback: 0.875em is `--text-edge`'s value at F = 16, as `input.css` writes it.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The alert's icon gap (L-200, D116, 2026-12-07, the user's "lets try 2M").** The gap between an alert's icon and its body is `--text-edge` (2M: 2, 10, 26px at 10, 14, 22px text) where it was the padding less the border (11, 19, 35px); the geometry test red before in three engines. The demo's and the site's alerts move; the toast has its own stylesheet and does not. Not looked at on screen; reviewed (pass).
