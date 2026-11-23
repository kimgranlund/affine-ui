# agent-bridge: the result of C1

Lane C, step C1 of `plan.md`, built 2026-11-22. Nothing committed. Git ran once, read-only (`git log --oneline -3`), before I saw it was out of bounds.

## Built
- `kit/core/agent.js` (new; imports `change.js` only): `createAgent({ allow?, timeout = 300000, root = document })` → `{ snapshot, act, query, subscribe }`, `agentTools`, `registerTools(agent, { allow })` → unregister. The header documents the whole surface: which elements count, refs, the component's keys, the three marks, every message `act` fails with, and what `subscribe` hears.
- `kit/test/agent.test.js`: 14 tests on six fixture elements built with `proposeChange` and `static agent`.

## Held to UI SDK
- Read at `8060d16`: `page/agent/agent.ts`, `page/observe/registry.ts` and `page/observe/marks.ts`, plus `foundation/text/match.ts` for the folding. Lane A found the first two byte-identical to `c321356`.
- The test holds the tool names and input schemas to a literal copy of theirs, key order included. The descriptions are ours.
- Also held to their source: the component's runtime key order (`ref, component, actions, label, …`), the `more` entry, every `act` message (`Needs a person`, `said no`, `The app refused`, the timeout and cancel messages), the order of `ObservedChange`'s keys, the secret regex, `allow` asked on every step, one turn for act and query, and the annotations and second `allow` in `registerTools`.

## Proofs
- `npm run check:static`: exit 0, all checks passed. Only the two registry lines read `stale`, which does not fail.
- `node scripts/check.mjs --only agent,change,element`: exit 0, 239 pass, 0 FAIL. The 14 agent tests pass in each of chromium, firefox and webkit.
- Breaks, each run with `--only agent` in all three engines, then restored (cmp-checked), then green again:
  - Plan break, the hidden filter dropped (`FILTER_REJECT` to `FILTER_ACCEPT`): the hidden test fails in all three engines.
  - Marks, `isSecret` forced false: the secret test fails in all three.
  - Refs, a fresh ref minted at every sight: 8 tests fail in all three, the ref test among them.
  - `act`'s stop on refusal, the `refused` throw dropped: the act test fails in all three.
  - `subscribe`, the `defaultPrevented` test dropped: the subscribe test fails in all three.

## Where I left the plan, and why
- **`gone` on a failed step.** UI SDK logs no entry for a failed step. Taking the plan's "listed under `gone`" literally, a step whose ref has left the page is logged as `{ step, ref, gone: [ref] }` beside `error`.
- **Nested buttons.** A `button` is recognised by its descriptor's kind. One inside another listed element is not listed by itself; it gives that element `buttons` and `press(text)`, which calls the button's `press()`, or else `click()`.
- **AgentDescriptor typing.** `AgentDescriptor.key` is required in `element.js`, but a button has no value. The bridge treats `key` as optional. Lane A's typedef should make it optional for lane B's `ui-button`. This is typing only: nothing checks it, so I did not stop.
- **Fields added beyond the plan's list.** `disabled: true` appears next to the empty `actions`, as in UI SDK. `id` is the element's `id`, or its ref when it has none. `result` also leaves out booleans, so a `proposeChange` return of true or false is not reported.
- **Not built.** No `isShown` filter, so a listed element under `hidden` still counts. There is no `offPage`, `row`, `text` or `pending`, which follows the plan's pick 10.
- **Refusal detection.** `act` listens for `beforechange` at the document in the capture phase, for events on the element or inside it, until the call settles. It does not trust the method's return value.

## Not covered
- **No kit control yet.** No kit control has a descriptor, so the bridge has never run on a kit control. That is lane B, then C2.
- **Labels.** The label is computed in this file: `aria-labelledby`, then `aria-label`, then labels whose `control` is the element, then a button's text. A `<label for>` names only form-associated elements. The part-level names that text controls set are not followed. C2 is to compare the label with the accessible name.
- **Async actions.** An action that awaits before it proposes a change leaves the `agent` scope, so that change reads `programmatic` (see `change.js`). Refusal is still caught.
- **Trusted input.** No trusted gesture was driven: subscribe's tests use a script `click()` (source `virtual`) and a synthetic drag.
- **Not run.** The rest of the suite, the build, the demo, the jig and the full `npm run check`.
