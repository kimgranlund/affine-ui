# L-200: D116: the alert's gap between icon and text is 2M

Status: record.

Asked, in these words: "lets try 2M"

Scope: `kit/patterns/alert`, `kit/test`, `demo`.

## What to build (D116 in docs/decisions.md)

The alert pattern's column gap between its icon and its body is 2M (`--text-edge`, or `2 * --margin`; read the token, no length literal) where it was `--surface-padding − B`: 2, 10, 26px at 10, 14, 22px text in the default theme. `--pattern-alert-gap` stays the page's override; change the private default in `kit/patterns/alert/alert.css`, its fallback in `em` at F = 16 (an exact ratio), the manifest's note and the stylesheet's comment (line ~38, "stands off the body by the alert's own padding") together. Padding, icon size and the rest unchanged. A test at 10, 14 and 22px reading the gap between the icon's box and the body, red before. Check other places the alert is drawn (demo, site sheet, the palette, toasts if they share it) and say which moved.
Gate: `node scripts/stack.mjs done L-200 --only pattern-alert`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
