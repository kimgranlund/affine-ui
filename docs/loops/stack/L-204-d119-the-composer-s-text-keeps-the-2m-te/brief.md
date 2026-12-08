# L-204: D119: the composer's text keeps the 2M text edge

Status: record.

Asked, in these words: "text should have more inset/padding"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`.

## What to build (D119 in docs/decisions.md; after D112, D118, L-203)

In `block-composer` the typed text (and its placeholder) starts 2M from the composer's outer edge at its start, end and top, as D112's text edge; the bar's buttons stay 1.5M from the edge (L-203). Today L-203 sets the text part's start, end and top padding to 0 so the text sits at 1.5M: make it M / 2 (2M less the 1.5M the composer's padding and border already give), through the block's own `--block-composer-text-end` (and a top counterpart if needed), from the tokens, no literal. Update the manifest's notes and the stylesheet's header (it says text and buttons share a line). The geometry test: text start, end and top at 2M, buttons still at 1.5M, at 10, 14, 22px, default and Glass; red before. Screenshots in Chromium at 1280 and 380px, Glass, in `shots/`.
Gate: `node scripts/stack.mjs done L-204 --only block-composer`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
