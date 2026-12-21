# L-145: The three popup rims at radius 0: popover, select, combobox

Status: record.

Asked, in these words: "Square rim blend"

Scope: `kit/components/popover`, `kit/components/select`, `kit/components/combobox`, `kit/test/materials.test.js`, `docs/loops/stack/L-141-painted-rims-at-radius-0-and-the-ticks-a/result.md`.

## What to build

L-141 gave every painted rim a blend at radius 0 (a stand-in radius of H / 2 where the radius is 0, written `calc(X + var(--control-height, 2.375em) / 2 * (1 - sign(X)))`, so any radius above 0 is unchanged): read `docs/loops/stack/L-141-painted-rims-at-radius-0-and-the-ticks-a/result.md`. Three rims were outside its scope and stay hard at radius 0: `ui-popover`, `ui-select`'s list and `ui-combobox`'s list. Do the same to them, CSS and manifest together.

Proof: extend L-141's radius-0 test in `kit/test/materials.test.js` to these three (red before your change, green after, in the engines that draw `border-area`). Also correct L-141's `result.md`: the overrun it names as a property `--button-rim-overrun` is now a literal 12% in the rule, with no property (the orchestrator's change at the gate: a listed property no case could reach); say so in one line.

## How to finish

`node scripts/stack.mjs test L-145 --only materials,popover,select,combobox` until green. Never `done`, `batch` or git. `result.md` beside this brief.

## Rules

Root `CLAUDE.md`, `kit/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry. Another builder works on `ui-button` at the same time (L-146): touch nothing outside your scope.
