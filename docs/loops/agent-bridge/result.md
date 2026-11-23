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

## The review fix (lane agent-bridge-fix, 2026-11-22)

Five blocking findings and three notes, in `kit/core/agent.js` and `kit/test/agent.test.js` only. Nothing committed. Git ran once, read-only (`git log --oneline -3`), at the start, before I saw it was out of bounds.

### What changed
1. **Confirm with no text** (test at line 361). `confirmOf` follows UI SDK's `marks.ts` at 8060d16: any `data-agent-confirm`, empty or not, is a mark; its text is trimmed, cut at 200, and reads "This needs a person." when empty. Distinct marks over several elements are joined by "; ", as there.
2. **Confirm on a pressed button** (line 376). `perform` resolves the button that a `press` on its owner names before `allow` is asked (`buttonFor`, the old lookup moved out of `call`), and reads the mark from that button. That covers a mark on it, between it and the owner, and on the owner. `allow` gets `confirm`. `snapshot` shows the marks of the element and its buttons.
3. **Secrets** (line 393). `stateOf` now keeps raw values, which are compared and never returned. `shown` redacts what leaves: the key unless it is empty, and any state that is not a boolean or empty (an array item by item, so `errors` reads `["[redacted]"]`). It is used in `describe`, `changes` and `values`. An action on a secret target (the element, or a pressed button inside a mark) that throws fails with `<action> on <label or kind> (<ref>) failed: [redacted]`. Its result, unless a boolean, reads "[redacted]". Both follow UI SDK's `agent.ts` (`entry.secret || isSecret([press.button])`). **Past UI SDK:** it redacts only `query` and `errors` among state keys. Our descriptors name arbitrary keys, so every non-boolean state is redacted, a placeholder too.
4. **Hidden text** (line 421). `textOf` is UI SDK's: it skips a child with `data-agent-hidden` or `aria-hidden="true"`. `nameOf` ignores an `aria-labelledby` target or a `<label>` that sits inside `data-agent-hidden`. `act` and `query` match on the same names.
5. **The settled test** (line 294). A fixture whose `setValue` holds a 40 ms promise that writes `data-late`. The test reads it once `act` resolves.

### Notes
- The header now says what is redacted where, errors and results included. It also says that `subscribe` redacts value and previous even when empty, as UI SDK's `registry.ts` does.
- A filled secret changed to another filled value is now in `changes`, because the comparison is on raw values (fixed by 3).
- `subscribe` on a `commits` key (test at line 438): the held interaction remembers the last value it heard, and a beforechange whose `previous` differs from it starts anew. The reviewer's u2 probe now reports `[50, 60]` in three engines; it reported `[1, 60]` before.

### Proofs
- **Red.** The original `agent.js` (main's copy) run against the new tests with `node scripts/check.mjs --only agent`: five tests FAIL in each of chromium, firefox and webkit. They are the tests at lines 361, 376, 393, 421 and 438.
- **Finding 5.** M20 (`await el.settled` removed) on the old test file: 0 FAIL. On the new one: line 294, "a hold the action made has ended: expected "v", got null", fails in all three engines.
- **Green.** `node scripts/check.mjs --only agent,change,element`: exit 0, 279 pass, 0 FAIL, with the 19 agent tests passing in three engines.
- **Mutations.** I ran a copy of the reviewer's `mutate.mjs` that restores the file from a saved copy instead of git. It held 42 mutations: 30 of the reviewer's unchanged, M4 and M5 rewritten for the new code, and 10 new ones (N1 to N6 with their b, c and d variants). All 42 bite in all three engines. A 43rd, run by hand, also bites: the isSecret of the owner dropped for a press.
- **Probes.** `probe-marks.js`, `probe-act.js` and `probe-settled.js` ran in full in three engines after the fix. Findings 1 to 4 and u2 give the answers above. Probes 3, 5b, 6b and 6c answer as they did before the fix. The only page error is the probe's own throwing listener ("listener boom").

### Left
- **Items.** DONE 4 names items, but `agent.js` has no element to filter there. Items come from the descriptor's method as plain `{ value, label }`, so hidden text in an item is the component's to leave out.
- **Labels.** The guard against a `<label>` inside `data-agent-hidden` has no test or mutation: the fixtures are not form-associated, so `label.control` never points at one.
- **A disabled button.** After `allow` answers, the bridge does not check again whether the button turned disabled while the person decided (UI SDK does). It checks only whether the button left the page.
- **`mutate.mjs`.** The copy in `probes/` still names the old M4 and M5 sources and prints "SOURCE NOT FOUND" for them. The probes folder is read-only to this lane.
