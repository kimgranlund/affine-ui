# L-217 result

Step K1 of `docs/loops/kernel-edges/plan.md`, D126.

## Built
- `kit/core/signals.js`: `scope.dispose()` guards each node's dispose, reports each error (`reportError`), never throws; header says so, and says a computed outside a scope is owned by nothing.
- `kit/core/element.js`: `disconnectedCallback` runs scope dispose, abort and unrender each guarded and reported, then clears holds and calls `disconnected()`; `consume()` runs inside the connection's scope; header sentence added.
- Tests: `signals.test.mjs` (a scope with a throwing first cleanup), `element.test.js` ("an effect cleanup that throws still stops everything", "consume() called after connect stops on disconnect").

## Red before the fix
- Signals test: red in Node without the guard (dispose throws).
- Cleanup test: red in Chromium, Firefox, WebKit with both guards removed (the element guard alone is masked by the signals one, so it is not red alone).
- consume test: red in Chromium, Firefox, WebKit with `consume` outside the scope.

## Picks
- The element's three steps share one helper loop; errors go to `reportError` directly (browser only file).
- A single effect's stop function (`effect()`'s return) still throws its cleanup's error; only scope disposal is contained.

## Left
- Nothing. Changing the kernel's computed ownership is Q2.
