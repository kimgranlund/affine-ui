# L-248 result

Status: built.

- `kit/core/fit.js` (`decide`): with `neutral` given, a verdict equal to the last one is still written (`write` follows every read, as the header and D129 say). Without `neutral` the early return, the second-read rule and "write only where it differs" are unchanged.
- `kit/test/fit.test.js`: two tests. (1) A `neutral` clears `:state(wide)`; the verdict stays true across a text change and a resize; the state must end set. Red on the old early return in Chromium, Firefox and WebKit. (2) `inline: true`: a child crosses the host by the host's scroll (`mutations: null`, no size change, so only the IntersectionObserver can refit). Red with `crossing` forced off in Chromium, Firefox and WebKit.

Picks, not confirmed: the inline fixture scrolls the host rather than moving the child, because a style change on the child is a mutation and would refit anyway.
Left: the composer (L-224) can now mount `fit` with a `neutral`.
Proof: `--only fit,list,button,block-index,popup` 815 passes; `--static` 497 passes; both green.
