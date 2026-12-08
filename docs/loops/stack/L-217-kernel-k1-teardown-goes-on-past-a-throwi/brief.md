# L-217: Kernel K1: teardown goes on past a throwing cleanup; consume() owned by the connection

Status: record.

Asked, in these words: "do all 5 items (item 5); D126"

Scope: `kit/core/signals.js`, `kit/core/element.js`, `kit/test/signals.test.mjs`, `kit/test/element.test.js`.

## What to build

Step K1 of `docs/loops/kernel-edges/plan.md`, as written there (its contract, files and proof), under the user's answers in `docs/decisions.md` (D126 for the kernel, D125 and D128 for JSX). The plan's layer ids are its own: this layer is K1. Each new test red before its fix, naming the engines. Write `result.md` beside this brief: picks, reds, what is left.
