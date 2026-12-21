# L-143: Carets: the tree's and tree grid's on their line, the calendar's and carousel's at the small size

Status: record.

Asked, in these words: "Carets"

Scope: `kit/components/tree-item`, `kit/components/treegrid`, `kit/components/calendar`, `kit/components/carousel`, `kit/components/icon`, `kit/test`.
After: L-141.

## What to build

Two leftovers of L-117 (`docs/loops/stack/L-117-carets-and-chevrons-at-the-small-icon-si/result.md`, "Left"):

1. **The tree's and the tree grid's carets sit about 1px low** (seen at 3x). Wanted: the caret's glyph centred on its row's label line, as L-117 centred the select's and the disclosure's, at 10, 14 and 22px.
2. **The calendar's and the carousel's controls (prev, next) still draw their carets at md.** Wanted: the small icon size, centred in their boxes, as L-117 did for the others; their boxes unchanged.

Each with a test that fails first (`kit/test/`, listed in `kit/test/suite.js`), in three engines.

## How to finish

`node scripts/stack.mjs test L-143 --only tree,treegrid,calendar,carousel,<your test>` until green; screenshots at 14 and 22px into `shots/`, read. Never `done`, `batch` or git. `result.md` beside this brief.

## Rules

Root `CLAUDE.md`, `kit/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry.
