# L-222: Fit M1: kit/core/fit.js, with ui-list as its first consumer

Status: record.

Asked, in these words: "Plan the measuring behaviour after L-216; D129"

Scope: `kit/core/fit.js`, `kit/test/fit.test.js`, `kit/test/suite.js`, `kit/components/list`, `kit/test/list.test.js`, `kit/CLAUDE.md`.

## What to build

Step M1 of `docs/loops/fit/plan.md`, as written there (its contract, scope and proof), under the user's answers in `docs/decisions.md` D129 (fit.js / fit and lengths; settled covers delivered changes only; no hysteresis band, a neutral state and a second read; each caller keeps its own rounding allowance). The plan's ids are its own: M1 is this layer. Each new test red before its fix, naming the engines. Write `result.md` beside this brief: picks, reds, what is left.
