# L-141: Painted rims at radius 0, and the ticks at a join's joints

Status: record.

Asked, in these words: "Square rim blend; Ticks in joined buttons"

Scope: `kit/components/card`, `kit/components/tooltip`, `kit/components/hover-card`, `kit/components/button`, `kit/components/join`, `kit/components/menu`, `kit/components/date-picker`, `kit/patterns/dialog`, `kit/patterns/drawer`, `kit/patterns/toast`, `kit/patterns/alert`, `kit/patterns/empty`, `kit/patterns/item`, `kit/patterns/preview`, `kit/blocks/trigger`, `kit/blocks/nav-menu`, `kit/shells/app`, `tokens/materials`, `kit/test`, `docs/model.md`.

## What to build

Two faults of the painted rims (D90, L-118), each recorded and not fixed:

1. **At radius 0 a rim has no blend.** A lit or floating surface's rim is a gradient whose blend is `--relief-<relief>-blend` × its radius (L-128), so at radius 0 (Square and Dense, Editorial's cards since L-130, any control under Square and Dense) the light and the shade meet with no blend and the border reads as two hard halves. Source: `docs/loops/stack/L-129-a-theme-sets-the-card-s-corner/result.md` ("Left"), `docs/loops/stack/L-118-painted-borders-the-lit-rim-is-the-borde/result.md`. Wanted: at radius 0 the rim still blends between its tones over a length that is a line in F (a pick: name the length and its reason in `result.md`), and at every radius above it nothing changes (byte-identical screenshots, or a test that reads the rim's computed gradient before and after).
2. **Ticks at a join's joints.** In a `ui-join` under a lit material a joined button's rim leaves ticks under 2px at the joints (L-118's "Left"). Wanted: no tick at a joint, the outer rim unchanged.

Each fix with a test that fails first (`kit/test/`, listed in `kit/test/suite.js`), in three engines where the engine can draw it. Do not edit `scripts/check.mjs` (another layer owns it now).

## How to finish

`node scripts/stack.mjs test L-141 --only <names>` until green. Screenshots under Physical, Frosted Glass and Liquid Glass at radius 0 (the Square and Dense theme) and in a join, light and dark, into `shots/`, and read them. Never `done`, `batch` or git. `result.md` beside this brief: what changed, picks, what is left.

## Rules

Root `CLAUDE.md`, `kit/CLAUDE.md`, `tokens/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry.
