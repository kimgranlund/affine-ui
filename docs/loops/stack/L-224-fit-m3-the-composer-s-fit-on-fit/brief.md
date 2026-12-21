# L-224: Fit M3: the composer's fit on fit

Status: record.

Asked, in these words: "D129"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`.
After: L-223.

## What to build

Step M3 of `docs/loops/fit/plan.md`, as written there (its contract, scope and proof), under the user's answers in `docs/decisions.md` D129 (fit.js / fit and lengths; settled covers delivered changes only; no hysteresis band, a neutral state and a second read; each caller keeps its own rounding allowance). The plan's ids are its own: M3 is this layer. Each new test red before its fix, naming the engines. Write `result.md` beside this brief: picks, reds, what is left.

## Also: the review of L-216's composer notes

The drop threshold is held from below only (`room < height * 1.3` in `composer.js` ~189 leaves every test green): assert the drop point itself (the label whole just above it, dropped just below). Sentences: `composer.js` ~175 to "…offset* and client* are whole pixels, which kept a label a fraction short of a control at 10px…"; `block-composer.test.js` ~557's title to end "…it is whole above one point and dropped below it, and dropped at 13em". Old, if cheap: with no models menu, a text node the page prepends while the label is dropped gets the old label written back beside it.

Start only after L-248 (fit: write follows every read under neutral) is done: this layer's `neutral` depends on it.
