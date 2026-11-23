# change-path: the result

Lane A of `docs/loops/agent-bridge/plan.md`, built 2026-11-22. Nothing committed. Git was run read-only once (`log`, `branch --merged`, `diff --stat`, `status`) before I saw it was out of bounds.

## Built
- `kit/core/change.js` (new): `BEFORECHANGE`, `withSource`, `sourceOf`, `resolveSource`, the `ChangeSource` and `ChangeReason` typedefs. Window capture listeners keep a `WeakRef` to the last trusted key or pointer event. "Still being dispatched" means its `eventPhase` is not `NONE`; there is no timer.
- `kit/core/element.js`: `proposeChange`, `announce`, `static agent = null`, `@typedef AgentDescriptor`, and the header text for all four.
- `kit/test/change.test.js` (new, 14 tests, fixtures `test-change` and `test-change-press`); `kit/test/suite.js` gains one line, `'change', 'beforechange', 'agent', 'agent-demo'`; one-comment placeholders `beforechange.test.js`, `agent.test.js`, `agent-demo.test.js`.

## UI SDK diff
Fetched `packages/core/src/foundation/kernel/details.ts`, `page/agent/agent.ts` and `page/observe/registry.ts` at `c321356` and `8060d16` from raw.githubusercontent.com. All three are byte-identical (sha256 prefixes 00ef7efc…, 8ce871bc…, a58296f9…). No shape changed, so lane A is built to the plan as written. Every reason the plan uses is in their `ReasonVocabulary`.

## The surface, as the headers document it
- `proposeChange(key, value, { reason, event?, announce = 'commit', input?, cancelable = true, write? }) → boolean`. A declared prop's value is coerced first. The call returns false, firing nothing, when the value is unchanged. Otherwise it fires `beforechange`: a bubbling, composed `CustomEvent` with frozen `{ key, value, previous, reason, source, event }`, and `this[key]` still reads `previous` while it is dispatched. A refusal returns false and writes nothing. Otherwise it calls `write(value)`, or does `this[key] = value`, then announces. The dispatch, the write and the announcements all run inside `withSource(source)`. A change one of their listeners makes with no event of its own reads that source too, unless its reason is `imperative`.
- `announce('input' | 'change' | 'commit', input?)` fires no `beforechange`. With an init, `input` is `InputEvent('input', { bubbles, composed, ...input })`; without one it is `Event('input', { bubbles })`. `change` is `Event('change', { bubbles })`.
- `sourceOf` and `resolveSource` follow DESIGN 2. With no event, the source is always `programmatic`, or the enclosing scope's, even during a trusted dispatch. The innermost scope wins, so `pen` inside `agent` reads `pen`.
- `AgentDescriptor`: every field names a member of the element (`key` and `state` are properties, `actions` and `items` are methods), so the descriptor can move into a manifest as data.

## Proofs
- `npm run check:static`: only the two expected "is current" lines are red (jig and demo, since no build runs here). The record shows `stale` for the jig page, which does not fail.
- `node scripts/check.mjs --only change`: 14 pass lines in each of chromium, firefox and webkit.
- `--only element,beforechange,agent,agent-demo,checkbox,switch`: green; the placeholders load.
- Red runs: each break was applied, run in all three engines, and restored (cmp-verified, then green again).
  - The plan's break alone, dropping the `defaultPrevented` test, turns only the refusal test red.
  - Run 1: removing the unchanged check, the freeze, the untrusted pointerType rule, the `write` option, and setting `agent = {}`. These turned the refusal, unchanged, frozen detail, touch/pen, write and descriptor tests red, plus the scopes test, through its touch case.
  - Run 2: forcing `cancelable: true`, making `Event('input')` composed, `withSource` without `finally`, and dropping virtual. These turned the cancelable, announce, order, scopes and virtual tests red.
  - Run 3: writing before dispatch, ignoring a trusted mouse's type, and dropping the active-dispatch rule. These turned the order, refusal, announce, mouse and keyboard tests red.
  - Run 4: dropping the `withSource` wrap, the no-event rule and innermost-wins. These turned the listener, keyboard and scopes tests red. Dropping the `isComposing` spread turned the announce test red.

## Where I left the plan, and why
- A non-agent `withSource` gives way to an event's own source, as in UI SDK's `resolveSource`. A trusted `KeyboardEvent` passed itself reads `keyboard`, which lane B's step keys need.
- An untrusted `click` never takes its `pointerType`. That way, `el.click()` reads `virtual` in every engine, whatever pointerType the engine gives it.
- A trusted click with no pointerType reads the last trusted pointer's type when it has a `detail`, and `virtual` without one.
- `AgentDescriptor`'s field types are my pick; the plan gives only the names. Lanes B and C build on them.
- Only `imperative` maps to `programmatic`, as the plan says. UI SDK also maps `reset`, `restore` and `timeout`, and marks `withSource` `@experimental`.

## Not covered
- A drop's source (`insertFromDrop`), and trusted touch and pen, were never driven.
- `withSource` across an `await` is documented, not tested.
- Run only on the changed `element.js`: the `change`, `element`, `checkbox` and `switch` files and the placeholders. The rest of the suite, the build, the demo, the jig and the full check did not run.
- No control uses the path yet; that is lane B. `kit/CLAUDE.md` is unchanged; its replacement lines are for the orchestrator.

## The fix after review (loop/change-path-fix, 2026-11-22)

Files: `kit/core/change.js`, `kit/core/element.js`, `kit/test/change.test.js` (19 tests, five new). Nothing committed; git not run.

### What changed
- **A label's forwarded click (DONE 1).** The capture listener now notes the last trusted click on a label that has a source of its own, with its `timeStamp`. A trusted click with no `pointerType` and the same stamp is the click the label forwarded, and reads the label click's source. WebKit forwards with `detail` 0, no `pointerType` and the label's stamp, after the label's dispatch has ended; Chromium and Firefox give the forwarded click `pointerType: 'mouse'` already. A script's `el.click()` and `label.click()` in a timer after a real click still read `virtual` in all three: untrusted clicks never enter the rule, and a later stamp never matches.
- **Sentences (DONE 2).** The `sourceOf` header of change.js states the label rule and when `virtual` is read. Enter and Space on a native button read `virtual`, measured in all three engines. element.js step 1 has the reviewer's wording verbatim.
- **Re-entry (DONE 4), fixed.** A per-key count of path writes is taken before `beforechange`. If a listener's own proposal for the same key was written during the dispatch, the outer call writes and fires nothing more. It returns true only if the value is the one it proposed. So the same value fires one `input` and one `change`, and another value is written once with a true `previous`: the inner one now wins, where the outer won before. A plain property write from a listener is not counted, and keeps its old log. A chain proposed from `input` listeners is not re-entry and still fires three `change` events at the last value; one from `change` listeners fires `input` and `change` per value in turn (measured in Chromium). The header says both.
- **`lastPointerType()`**: a new read-only export, for a test only (below).

### Red on the old code, with the new tests (three engines)
The old `change.js` had one line appended, `export const lastPointerType = () => lastPointer;`, so that the new test file would load.
- WebKit: "a real click on a label …": `got [["virtual"],["virtual"],["virtual"]]`.
- All three: "a beforechange listener … supersedes": the log ends `input@b, change@b, input@b, change@b`.

### Mutations on the fix, each alone, three engines (each red in all three unless noted)
- `bubbles` dropped from the `InputEvent`: "an input with an init bubbles …", `got []`.
- `pointerdown`, `pointerup`, `mousedown`, `mouseup` or `click` dropped from the watch list, each alone: "an action inside a trusted … listener". The missing entry reads `programmatic`/`virtual`. Dropping `click` also turns the WebKit label test red.
- The `lastPointer` assignment dropped: the same test, `lastPointerType()` `got null`.
- The trusted `InputEvent` branch returning null, and the click `detail` branch always reading `lastPointer`: "typing reads keyboard, and a native button … reads virtual".
- The forwarded lookup dropped: the label test, red in WebKit only (by design).
- The re-entry guard dropped: the re-entry test.

### Green
`node scripts/check.mjs --only change,element,agent`: every change, element and agent line passes in Chromium, Firefox and WebKit, with 0 skip. The only FAILs are the two "jig/demo dist is current" lines, since this lane runs no build. probe3 now gives `mouse` for WebKit's label clicks on `ui-checkbox` and `ui-switch`. probe2's re-entry rows give the logs above; its label row prints no source.

### Not small, or not done
- `lastPointer` cannot be told from its `mouse` fallback with a mouse-only driver, and `scripts/` is out of bounds, so no touch or pen. Its test reads the new export `lastPointerType()`. That adds surface the orchestrator may reject, and the touch and pen values stay undriven.
- The label rule rests on the forwarded click's stamp equal to the label click's, seen in Playwright's WebKit only, not in a real Safari.
- No component in `kit/components`, `kit/blocks` or `kit/shells` calls `proposeChange` yet, so no caller depends on the outer call's return.
- `touchstart`, `touchend` and `pointercancel` in the watch list have no test, for the same reason.
- The plan's DESIGN 2 sentence "`withSource('agent')` always wins" is the stale one. In the code and the lane's contract, the innermost scope wins (a pen scope inside an agent scope reads pen). The code is left as it is.
