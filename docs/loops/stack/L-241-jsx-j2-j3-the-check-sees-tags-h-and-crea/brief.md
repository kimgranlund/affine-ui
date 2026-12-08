# L-241: JSX J2+J3: the check sees tags h() and createElement write, and holds one binding core

Status: record.

Asked, in these words: "Build it out; D125, D128"

Scope: `scripts/check.mjs`, `scripts/CLAUDE.md`.
After: L-208, L-219.

## What to build

Step J2 and J3 (one layer) of `docs/loops/jsx-core/plan.md` (for the locale, the re-plan at its end), as written there: its contract, files and proof, under the user's answers in `docs/decisions.md` (D125, D128). The plan's ids are its own. Each new test red before its fix, naming the engines. Write `result.md` beside this brief: picks, reds, what is left.
