# L-220 result

Status: record.

Built K2 (D126). `hold()` throws a TypeError, adding nothing, for this element's own pending `settled` and for any `settled` whose holds lead back to it: a module WeakMap from each period to its element, and a walk through `#holds` (`#leadsBack`, visited set). A resolved (stale) period is not refused. The `settled` JSDoc now names the three limits (task-yielding loops, MutationObserver only, derived promises undetected); select.js's header says "at the next microtask checkpoint".

Test: `kit/test/settled.test.js`, "hold: an element's own settled and a cycle of settled are refused, a one-way wait is not": own, one-way b then a, the reverse closing, a three-element cycle. Red in chromium, firefox and webkit with the throw switched off; green with it.

Picks: the error text "hold() would wait for its own settled"; one test, not several.
Left: a derived promise (`el.settled.then(f)`) is not detected, as documented.
