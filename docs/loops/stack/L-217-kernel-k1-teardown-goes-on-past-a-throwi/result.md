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

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The kernel's edges (L-217, L-218, L-220, L-221, D126, 2026-12-08, the user's "do all 5 items").** A scope's `dispose()` disposes every node though a cleanup throws (reported, never thrown), and an element's teardown goes on: effects stop, listeners and behaviours go, the render is undone, `disconnected()` runs; `consume()` after connect is owned by the connection (L-217). `kit/core/modal.js` (`behindModal`): a layer behind an open modal no longer takes Escape (L-218). `hold()` throws on its own `settled` and on a cycle of holds, a one-way wait allowed; the `settled` sentences name what it does not wait for (L-220). The agent bridge acts only in the top modal, chosen by focus, and `subscribe` drops a control not shown (L-221). Each red before in three engines (the signals line in Node). Not reviewed.

- **Kernel edges (D126):** L-217 (dispose and consume), L-218 (`kit/core/modal.js`, Escape behind a modal), L-220 (`hold()` refuses its own `settled` and cycles), L-221 (the agent bridge's top modal, `subscribe` drops a hidden control).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-217 to L-241 (at green-99)** passed eight layers and failed L-208: its schema line names `unknown-attribute` and `boolean-value`, which no counter-example or fixture holds. Notes: the index line holds no types or parts; the loader's sheets-first and the A2UI adapter's binding skip are unheld, the adapter throws on a null item and a cycle and reads prototype names; `locale.js` throws on an invalid `lang` and on null or number entries; the modal's innermost pick and `hold()`'s stale period are unheld; the teardown sentence; the packaged `catalog.md` names repo paths in prose. Built in L-252 (a fixture per schema id; the index holds types and parts; the loader's sheets-first held; the adapter skips a null item or a cycle with a note and reads own properties only; the packaged `catalog.md` names no repo path) and L-253 (an invalid `lang` reads the browser's; null and number entries fall through; own-property holes; the modal and stale-period guards held; the sentence). Not reviewed.
