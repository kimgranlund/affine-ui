# L-205: D120: the composer's icon buttons are round

Status: record.

Asked, in these words: "also make the other icon-buttons round like submit-button"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`, `demo`.

## What to build (D120 in docs/decisions.md; after D117 to D119, L-202 to L-204)

In `block-composer`'s bar every icon-only `ui-button` (today add and dictate; send and voice already) is round: `aspect-ratio: 1`, `min-width: 0`, the round radius, by one rule that reaches any icon-only button in the bar (prefer the button's own state for an icon alone, `:state(icon-start):state(icon-end)` or what the button exposes, over listing parts), so a page's own icon button there is round too. Buttons with a label (model, effort) keep their shape.
The corner: L-203 made the composer's radius the control radius + 1.5M, concentric with a control-radius button. With round buttons in the corners, report what concentric would be (H / 2 + 1.5M) at 10, 14, 22px, default and Glass, against today's; do not change the corner (that is the user's), just report it in result.md.
A test: each icon-only bar button is square and its radius half its height, at 10, 14, 22px; red before for add and dictate. Screenshots in Chromium at 1280 and 380px, Glass, in `shots/`; read them.
Gate: `node scripts/stack.mjs done L-205 --only block-composer`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.

## Added (D121, the user's "add one more step", 2026-12-08)

The composer's typed text and placeholder sit 2.5M from the outer edge at start, end and top (L-204 made it 2M through `--block-composer-text-inset`, M / 2: make that M, from the tokens). Buttons stay at 1.5M. Update the manifest's notes and the geometry test (text at 2.5M at 10, 14, 22px, default and Glass), red before. The gate's `--only block-composer` covers it.
