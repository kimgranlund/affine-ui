# L-248: fit: write follows every read under neutral (found by L-223)

Status: record.

Asked, in these words: "D129: with neutral, write follows every read"

Scope: `kit/core/fit.js`, `kit/test/fit.test.js`.
After: L-222.

## What to build

Found by L-223's builder (its `result.md`): in `kit/core/fit.js`, `decide` returns before `write` when the verdict equals the last one (~149), so a `neutral()` that clears a state leaves it cleared, against the header's (and D129's) "with `neutral`, `write` follows every read". The composer (L-224, next) mounts `fit` with a `neutral`. Make `write` follow every read when `neutral` is given (without `neutral`, keep the second-read rule and the "write only where it differs" rule as they are). Test in `kit/test/fit.test.js`: a fixture whose `neutral` clears a state and whose verdict does not change across two triggers ends with the state set, red on the current code in three engines; the existing fit tests stay green. Also add a fixture that holds `inline: true` (the IntersectionObserver): an inline child crossing the host refits, red with `inline` ignored. Write `result.md` beside this brief.
