# L-203: D118: the composer's contents sit 1.5M from its edge

Status: record.

Asked, in these words: "1.5 M"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`, `demo`.

## What to build (D118 in docs/decisions.md; after D117, L-202)

The composer's contents sit 1.5M from its outer edge: the bar's buttons' outer edges (start, end and bottom) and the typed text's start, so the + button's edge and the text share a line. Today the padding is the inset I (M − B), so the buttons sit M from the edge, and the text sits further in (the textarea's own empty end, 2M − B, on top). Derive it from the tokens (`--margin`, `--border`), no literal; the textarea's own inline ends inside the composer take whatever puts its text on the 1.5M line (state the arithmetic, including the textarea's block start).
Corners: keep them concentric (the composer's radius = the button's radius + 1.5M), a pick the user has not confirmed; say what it is at 10, 14, 22px against today's.
Wholeness: 1.5M is whole only where M is even (Glass, M = F − 8: 3, 9, 21px). Under the default theme (M = F − 9) it is 1.5, 7.5, 19.5px. Do not round. Report what `check` says about it (a wholeness or geometry line may refuse it); if a line refuses, stop and report rather than weakening the line.
Test at 10, 14, 22px, default and Glass: each bar button's edge 1.5M from the outer edge, the text's start on the same line; red before. Screenshots in Chromium at 1280 and 380px, default and Glass, in `shots/`.
Gate: `node scripts/stack.mjs done L-203 --only block-composer`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
