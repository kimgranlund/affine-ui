# The kernel's edges: the plan

Status: record.

The planner's plan of 2026-12-08, as returned; the user's answers are in docs/decisions.md (D126 to D128). Layer ids in it are the planner's; the queue assigns the real ones.

I've planned the goal as four stack layers in two independent chains. The layers with a default can start now. Three answers belong to the user, and each has a default so nothing waits. Nothing was edited.

```
GOAL      Tighten the kernel's recorded edges (signals, settled and hold, teardown, dismiss under a modal, the agent bridge under two modals and in subscribe), each fixed with a red-first test or written down as the contract.
QUESTIONS three, below, each with a default so no layer waits
STEPS     K1 to K4, below
PARALLEL  K1 then K2 (both change kit/core/element.js), and alongside them K3 then K4 (K4 imports K3's new file)
RISKS     at the end
```

## The verdict on each edge

| Edge | Verdict | Reason |
|---|---|---|
| A `disconnected()` hook is skipped when an effect cleanup throws | **Fix (K1)** | It is worse than recorded. `scope.dispose()` (signals.js) takes every node off its list, then stops at the first throw, so later effects stay subscribed and keep running after the element is gone. In `disconnectedCallback` (element.js) the same throw also skips `#abort.abort()`, so listeners stay attached, and `#unrender`. |
| A `computed` made outside a scope stays subscribed | **Write it down as the contract, and close the kit's one way of making one (K1)** | `connected()` runs inside the scope, so every kit `computed` and `consume` today is owned. The one hole is `UIElement.consume()`: unlike `effect()` and `computed()`, it is not wrapped in `scope.run`, so calling it after connect (from a handler) makes a computed nobody owns. Changing the kernel itself is Q2. |
| `hold(el.settled)`, or two elements holding each other's `settled`, never resolves | **Fix (K2)**, the refusal's reach is Q1 | It is a deadlock: the period waits for itself until the element is removed. |
| `.then(again)` and `while (!cond) await el.settled` never yield to a task | **Write it down (K2)**, Q3 | `settled` is a microtask promise. Making it yield would need a new constant or would slow every `await el.settled` in the suite. |
| `settled` does not wait for the select's IntersectionObserver | **Leave it** | It is already the contract: `kit/CLAUDE.md` says `settled` waits for mutation observers only. An IntersectionObserver that closes the list decides a state from a box, which is the measuring goal's. K2 only names it in the `settled` sentence. |
| `select.js`'s header says "before the next microtask" | **Fix the sentence (K2)** | Line 17 is false: the observer delivers *in* a microtask. Line 179 says it rightly ("the next microtask checkpoint"). |
| A layer behind an open modal still takes Escape first (dismiss.js) | **Fix (K3)** | The Escape handler takes the topmost layer with `escape` on and prevents the key, so the dialog stays open. |
| The agent bridge does not order two modal dialogs by top layer | **Fix (K4)** | Today `isInert` treats an element as blocked when *any* `:modal` dialog does not hold it. With two separate modals, the top one's own controls read disabled, so an agent cannot act at all. |
| `subscribe` reports changes on a control that cannot be reached | **Fix (K4)** | The header says it reports a "listed element", but `onBefore` filters only `data-agent-hidden`. It drops a control that is not shown and keeps an inert one, which is listed as disabled. Reachability is read when the `beforechange` is dispatched. Whether UI SDK does the same is not in our notes, so this is a pick. |

## Questions for the user

**Q1: how far `hold()` refuses.** Default (a): refuse this element's own `settled`, and any `settled` whose chain of holds comes back to this element (a cycle). Holding another element's `settled` one way stays allowed, since it is a legitimate wait. (b) Refuse every `settled` promise: simpler, but stricter. (c) Only write it down. A promise derived from `settled` (`el.settled.then(f)`) cannot be detected under any option; the header will say so.

**Q2: `computed` outside a scope.** Default (a): write it down in signals.js's header and close the `consume()` route (K1). (b) The kernel unlinks a computed when its last reader goes. A computed read with no effect around it would then recompute on every read, which changes the kernel's "lazy and cached" rule, taken from the ui-frameworks skill (its rules K1 to K11). That would be a later layer; K1 holds under either answer.

**Q3: the loop that spins on `settled`.** Default (a): write it down. (b) After N idle periods in one task, the next idle period resolves on a task. N would be a new constant, and the user would have to set it.

## The layers

### K1: teardown goes on past a throwing cleanup, and `consume()` is owned by the connection
- **Folder:** `kit/`, the core files (read `kit/CLAUDE.md`).
- **Files:** `kit/core/signals.js`, `kit/core/element.js`, `kit/test/signals.test.mjs`, `kit/test/element.test.js`
- **Contract** (core files have no manifest; their header sentences are the contract):
  - signals.js: "A scope's dispose() disposes every node it owns, even when a cleanup throws. Each error is reported (reportError, as an effect's error in a flush is), and dispose() itself never throws." And: "A computed made outside a scope is owned by nothing. It stays subscribed to its sources for as long as they live. Make one inside a scope (an element's, or mount's)." The header also says the dispose rule differs from the ui-frameworks skill's copy.
  - element.js lifecycle: "A cleanup that throws is reported, and teardown goes on: every other effect stops, the listeners and behaviours go, the render is undone unless one of its own cleanups throws, and disconnected() runs." `consume()` runs inside the element's scope, as `computed()` does.
  - `disconnectedCallback` guards `#abort.abort()` and `#unrender()` each on its own, reports what they throw, then calls `disconnected()`.
- **Proof** (red before the fix):
  - signals.test.mjs (Node, the line "kit: signals tests (Node)"): three effects in a scope, the first one's cleanup throws. With `globalThis.reportError` stubbed, `s.dispose()` does not throw, and a later write runs neither effect 2 nor effect 3. The stub hears the error once. Before the fix, `dispose` throws and effects 2 and 3 run again.
  - element.test.js, "an effect cleanup that throws still stops everything": with `window.reportError` stubbed, put the throwing effect *first*, then a second effect, a `listen` and a `use` behaviour. After removal and a task: `disconnected()` was logged, a click does nothing, a write does not run effect 2, the behaviour's cleanup ran, and the error was reported once. Stubbing matters because the suite page fails on any page error.
  - element.test.js, "consume() called after connect stops on disconnect": the provider gives a signal `s`, and the consumer calls `this.consume(ctx)` in a click handler and reads `.value`. `s._n.o.size` goes up by one, and is back to its count before the click once the consumer has been removed and a task has passed. `jsx.test.js` already reads `_n.o.size` this way.
  - `node scripts/check.mjs --only element,signals,jsx,context`, then `npm run check:static`.
- **Depends on:** none.

### K2: `hold()` refuses a deadlock, and the sentences about `settled` are made true
- **Folder:** `kit/`
- **Files:** `kit/core/element.js`, `kit/test/settled.test.js`, `kit/components/select/select.js` (comment lines 17 and 179 only)
- **Contract:**
  - `hold()` throws a TypeError, and adds nothing, for this element's own `settled` and for any `settled` whose holds lead back to this element. A module-level WeakMap from each period to its element, and a walk through `#holds`, do it (Q1, option a).
  - The `settled` getter's JSDoc says: a loop that awaits `settled` until something a task makes true never yields to that task, so wait for a task or a frame there; it waits for no observer but a MutationObserver (ui-select's IntersectionObserver among them); a promise derived from `settled` is not detected.
  - select.js line 17 becomes: "when the observer delivers (at the next microtask checkpoint: list changes made in the same task after the attribute are seen with it)".
- **Proof** (red before the fix):
  - settled.test.js: `el.hold(el.settled)` throws a TypeError, and `raceTimer(el.settled, 100)` reads 'settled'.
  - `a.hold(b.settled)` while `b` has a 50 ms hold open is accepted, and `a` resolves after `b`. This guards against a refusal that reaches too far.
  - Then `b.hold(a.settled)` throws, and a three-element cycle a→b→c→a throws on its closing hold, so a walk only one step deep fails. Before the fix there is no throw and the reads time out.
  - The sentence edits have no red-first test; they ride on this layer's tests. `node scripts/check.mjs --only settled,select`, then `npm run check:static`.
- **Depends on:** K1 (the same element.js). If the measuring goal's scope holds select.js, move the two select sentences into that goal.

### K3: a layer behind an open modal dialog no longer takes Escape
- **Folder:** `kit/`
- **Files:** `kit/core/modal.js` (new), `kit/core/dismiss.js`, `kit/test/dismiss.test.js`, `kit/CLAUDE.md` (add `modal.js` to the existing line that lists the shared core files; add no line)
- **Contract:**
  - modal.js imports nothing and exports `behindModal(el) → boolean`. It returns true when an open modal `<dialog>` that does not hold `el` blocks the document.
  - The blocking dialog is the innermost open modal that holds `document.activeElement`. Inert content cannot hold focus, so focus is inside the top modal.
  - With focus in no open modal (on body), every open modal that does not hold `el` counts. That is the safe side: Escape goes to the dialog, and an agent does not act.
  - It returns false with no open modal. It keeps no observer and no listener.
  - dismiss.js's Escape sentence: the key goes to the topmost layer with `escape` on for which `behindModal(layer)` is false. Layers behind are passed over, untold, and are not prevented, so the dialog takes the key. dismiss.js's header now names modal.js as its one import.
- **Proof** (each red before the fix in three engines, using real Escape presses):
  - (1) A layer with `focus: false` and `outside: false` (the tooltip's options) sits outside a modal, and then `showModal()` runs. Escape closes the dialog, and the layer is not told. A layer with `focus: true` would already be dismissed when focus moves into the dialog, so it would pass before the fix.
  - (2) Two separate modals, with the later-opened one *earlier* in the DOM, in both DOM orders:
    - with a layer in the lower dialog, Escape closes the top dialog and the layer is not told;
    - with a layer in the top dialog, the layer takes Escape and the top dialog stays open.
  - (3) With focus blurred to body, the safe side is pinned: the top dialog takes Escape.
  - The existing test at line 90 (a layer inside the one modal takes Escape first) stays green.
  - `--only dismiss,tooltip,combobox,block-command,block-nav-menu,block-trigger`, then `npm run check:static`. That line includes the package lines: a new core file ships because dismiss.js imports it.
- **Depends on:** none. It can run with K1 and K2.

### K4: the agent bridge orders modals and does not report unreachable controls
- **Folder:** `kit/`
- **Files:** `kit/core/agent.js`, `kit/test/agent.test.js`
- **Contract:**
  - `isInert` becomes `!!el.closest('[inert]') || behindModal(el)`. The header names modal.js as an import beside change.js, and says "outside the open modal dialog that blocks the page (modal.js)".
  - subscribe: "per beforechange on a listed element (shown, not in data-agent-hidden), read when it is dispatched; an inert one, listed as disabled, counts". `onBefore` adds `!isShown(el)`. A `commits` interaction starts only from a shown beforechange, and nothing is checked again at `change`.
- **Proof** (red before the fix):
  - Two separate modals, later-opened earlier in the DOM, in both orders: the top one's control has actions, while the lower one's and the page's read disabled. `act` setValue on the top control changes it and on the lower one fails. Before the fix, the top control reads disabled.
  - With focus on body, both read disabled (pinned). The nested case at line 506 stays green.
  - subscribe: a `ui-input` in a closed dialog, and one under `hidden`, changed by their own setValue are not heard (red before). A control behind a modal *is* heard, which proves the filter is `isShown` and not "inert or not shown". A control in an open non-modal dialog whose page `input` listener closes the dialog is heard, which proves reachability is read at the beforechange and not at the microtask.
  - `--only agent,agent-demo`, then `npm run check:static`.
- **Depends on:** K3 (`behindModal`).

## Risks
- **K1:** after it, `scope.dispose()` and jsx's `mount` dispose report errors where they threw before. A caller that relied on catching the throw changes; none was found in the kit. signals.js also stops matching the ui-frameworks skill's copy.
- **K2:** the refusal is a new throw from a public component API. Nothing in the kit holds a `settled` today (the 14 `hold(` callers hold popups, scrolls, images and parsing). It touches the known gap "`settled`" in docs/STATE.md.
- **K3:**
  - A tooltip passed over behind a modal stays open until its own trigger closes it.
  - The trigger's panel (`kit/blocks/trigger/trigger.js` ~216 and ~230) and `kit/test/conformance.js`'s modal exemption still take the first `dialog:modal` in document order. Each could use `behindModal` in a later layer; they are not recorded edges, so they are out of this scope.
  - It touches the known gap on `kit/core/dismiss.js` in docs/STATE.md, and the WebKit lock: the Escape tests need a WebKit run, so they may be owed to the batch.
- **K4:**
  - The "pick by focus" rule rests on two things: focus fixup moves focus out of inert content, and `showModal` focuses into the dialog. K3's both-orders fixtures in three engines are what prove it. If one engine disagrees, K3 falls back to the safe rule and the edge becomes a written contract.
  - It touches "The agent bridge on the demo" under "Not verified", and `docs/loops/agent-demo/result.md`'s "Not covered", which the orchestrator corrects.
- **The STATE lines:** removing "`kit/core/signals.js`" and "`settled`" from Known gaps, and the agent bridge line from "Not verified", is the orchestrator's. No layer's scope holds docs/STATE.md.
