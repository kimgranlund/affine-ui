# L-223: Fit M2: the button's marks on fit

Status: record.

Asked, in these words: "D129"

Scope: `kit/components/button`, `kit/test/button.test.js`.
After: L-222.

## What to build

Step M2 of `docs/loops/fit/plan.md`, as written there (its contract, scope and proof), under the user's answers in `docs/decisions.md` D129 (fit.js / fit and lengths; settled covers delivered changes only; no hysteresis band, a neutral state and a second read; each caller keeps its own rounding allowance). The plan's ids are its own: M2 is this layer. Each new test red before its fix, naming the engines. Write `result.md` beside this brief: picks, reds, what is left.

## Also: the review of L-216 (blocking, the user's "Yes, build fixes")

`docs/STATE.md`, "The review of L-216". The pin's width test (`button.js` ~104) compares the icon's computed width with the end padding that `:state(icon-end)` itself sets, so where they differ the state flips every frame: a sm `<ui-button size="sm"><ui-icon/>Go<ui-icon/></ui-button>` inside `<ui-input>` (whose `input.css` ~73 sets `padding-inline: 0` on it) flips 28 ↔ 65px at 14px after one mutation; a page `ui-button { transition: all .2s }` or `transition: padding .2s`, `ui-button { padding-inline: 12px }`, `ui-button > ui-icon { width: 20px }` flip too, three engines; bd765796~1 is stable on each. Moving the marks onto `fit` must decide the pin in a neutral state (not reading what the state sets) or by a test that does not involve the state's own lengths. Tests: each of these cases traced over frames after a mutation, no flip and the base's width, red on bd765796 in three engines. Hold `zero(cs.top)` and `zero(cs.bottom)` (each removed alone must go red). Probes: /private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/r216/probe/ (b2.mjs is the flip), read only.
