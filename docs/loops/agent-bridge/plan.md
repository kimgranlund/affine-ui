# agent-bridge: the plan

The planner's plan of 2026-11-22 for the agent bridge, as returned: three lanes. Lane A (`change-path`) alone, then B (`change-controls`) and C (`agent-bridge`) at once. The user was not asked: every pick is under "Picked, not confirmed".

GOAL      Add a UI SDK-compatible agent bridge (`snapshot`, `act`, `query`, `subscribe`, `registerTools`) over the kit's live elements, on top of one cancellable `beforechange` path that every kit control's value change goes through.

QUESTIONS none. Every choice below is listed under "Picked, not confirmed".

**Source read.** I read UI SDK at commit `c321356`. Their `HEAD` moved to `8060d16` the same day. Lane A's first act is to diff the `@stable` types (`details.ts`, `agent.ts`, `observe/registry.ts`) between the two and record the result. All paths are from the repository root.

**Corrections to `docs/agent-bridge.md`, from their source**
- `subscribe`'s `ObservedChange` has no `cancel()`.
- `offPage` means a component that left the page, not one outside the viewport.
- The three marks cover everything inside the marked element, and a secret value reads `"[redacted]"`.
- `snapshot` returns a bare array.
- A step's `ref` also takes a label, row text or kind.
- `registerTools` returns an unregister function.
- A drag reaches `subscribe` once, at its commit.

## DESIGN

1. **The event.** `beforechange` is a bubbling, composed `CustomEvent` on the control whose value changes.
   - `detail` is frozen: `{ key, value, previous, reason, source, event }` (UI SDK's names). During dispatch, `el[key]` still reads `previous`, and `value` is exactly what the property will read afterwards: snapped, stripped of line breaks, resolved to an option.
   - `preventDefault()` refuses the change. Only composition steps and a cancelled drag's restore are not cancelable.
   - It fires once per new value, before the first `input` or `change` that announces it.
   - It never fires before a re-announcement: text `change` at blur or Enter, the slider's release `change`, or an `input` whose value did not change (Firefox after `compositionend`). Those still fire exactly as today.
   - In text controls the order is native `beforeinput` (from the part), then `beforechange`, then `input`.
2. **Reasons are UI SDK's own vocabulary; the kit has none of its own.**

   | Moment | Reason |
   |---|---|
   | checkbox or switch pressed | `press` |
   | radio click or Space, select pick | `item-press` |
   | radio arrow keys | `list-navigation` |
   | typing, paste, drop, composition | `input-change` |
   | number arrow keys, slider keys | `step-key` |
   | slider press on the track | `track-press` |
   | slider drag | `drag` |
   | any action called by a script or an agent | `imperative` |

   **Sources** are their seven values, worked out in `kit/core` so a component tags nothing:
   - `withSource('agent')` always wins.
   - `imperative` gives `programmatic`.
   - A `PointerEvent` gives its `pointerType`.
   - An event fired while a trusted key or pointer event is still being dispatched takes that event's source. So the `click()` that `press()` makes from Space, and the radio group's arrow-key `click()`, both read `keyboard`.
   - A trusted text `InputEvent` is `keyboard`, except a drop, which takes the last pointer's type.
   - Any other untrusted click is `virtual`.
3. **Where it fires.**
   - A user gesture: in the control's handler, before the write. For text, that is after the browser edited the part and before the value is written.
   - A script: a property write (`el.value=`, `el.checked=`), a form reset, a state restore and the select's settling fire nothing, as before. A script that calls an action method (`toggle()`, `stepBy()`, `proposeChange()`) goes through the path with source `programmatic`.
   - An agent's `act`: the same path inside `withSource('agent')`, with reason `imperative`. The action then fires `input` and then `change`, as a user's commit does.
4. **What refusing does.**
   - Text: the part's text goes back to the value, the caret goes to the end, no `input` fires, and blur stays silent and leaves the field unmarked.
   - Number step: nothing changes and no `input` or `change` fires. The `step` event still fires first, and refusing `step` fires no `beforechange`.
   - Toggle: `checked` and `aria-checked` stay as they were.
   - Slider: a refused key changes nothing. A refused drag move leaves the thumb where it is and the drag carries on; the release fires `change` only if an allowed move changed the value.
   - Select: the value stays and the list closes, as after any pick.
   - Radio: the value stays, and focus stays where an arrow key moved it.
   - Agent: the step fails with `The app refused <action> on <ref>.` and later steps do not run.
5. **How the ~35 later components get it without writing it again.** `UIElement.prototype.proposeChange(key, value, { reason, event?, announce = 'commit'|'input'|'none', input?, cancelable = true, write? }) → boolean` in `kit/core/element.js`, built on `kit/core/change.js`.
   - It returns false, writing and firing nothing, for an unchanged value or a refusal.
   - It announces `input` as an `InputEvent` (bubbles, composed, with `input` init) when `input` is given, else as `Event('input', {bubbles})`; `change` is `Event('change', {bubbles})`. These are the exact constructors and flags the controls use today.
   - `this.announce(type, input?)` is for re-announcing a value already approved.
   - A static `check` line fails on any `new Event('input'|'change')` or `new InputEvent(` under `kit/components`, `recipes`, `blocks` or `shells`, so no component can bypass the path.
6. **The bridge module.** `kit/core/agent.js` exports:
   - `createAgent({ allow?, timeout = 300000, root = document })`, returning `{ snapshot(), act({steps}, {signal}?), query({text, within, kind}), subscribe(listener) }`.
   - `agentTools`: the same tool names and input schemas as UI SDK, with descriptions in our own words.
   - `registerTools(agent, { allow })`.

   The shapes are UI SDK's `@stable` types:
   - `snapshot` returns at most 100 components, ending in `{ref:'more', component:'more', more, use:'query', actions:[]}`. Open popups are kept when the list is cut.
   - `act` returns `{ ok, error?: {step, message}, steps: [{step, ref, result?, changes?: AgentChange[], gone?: string[]}], open?: AgentComponent[], appeared: AgentComponent[], values: {"<ref> <label>": value, more?} }`. It stops at the first failing step and awaits `el.settled` after each step.
   - `query` with no input returns `{error}`; `within` returns at most 50 items plus `more`.
7. **Which elements count.** Any element whose class has a non-null `static agent` descriptor: `{ component, key, state?, actions, items?, commits? }`.
   - Elements are found by a document walk, in document order, with no registry.
   - `actions` is empty while the control is disabled or read-only. A `ui-button` inside a component adds `buttons` and `press(text)`.
   - With the manifest schema (Q6), the descriptor would move into manifests, checked against the class like props. Actions would then get argument schemas that `act` validates, `items` could come from structured `children`, and `events` could type `beforechange`'s `detail`.
8. **Marks**, each covering the element and everything inside it:
   - `data-agent-hidden`: never listed, queried or acted on.
   - `data-agent-secret`, or a `type`/`autocomplete` matching `/\b(password|current-password|new-password|one-time-code|cc-[a-z-]+)\b/i`: the value, `previous`, item labels and errors read `"[redacted]"`. Acting on it is still allowed.
   - `data-agent-confirm`: `snapshot` shows `confirm`. A step there with no `allow` fails with `Needs a person: "<text>". Ask them to … themselves.` A false answer gives `The person said no to "<text>".` No answer within `timeout` fails the step, and aborting `act`'s signal cancels it.
9. **Refs.** A ref is `c<n>`, from one counter for the whole module, minted the first time an element is seen and kept in a WeakMap.
   - The same ref is used by every agent and by `subscribe`, and it survives repeated snapshots, a move in the same task, and removal followed by re-adding.
   - A ref whose element is out of the document fails its step and is listed under `gone`. A ref is never reused.
   - A step may also name a component by label, row text or kind: whole words, ignoring case and accents (`lodz` finds Łódź, `strasse` finds Straße, `name` does not find Username). A name that matches more than one component is refused and lists all the refs.
10. **`subscribe` and WebMCP.**
    - `subscribe` reports one `ObservedChange` (`{ref, component, id, label?, key, value, previous, reason, source}`) per `beforechange` that was not refused, after its dispatch. A key listed in the descriptor's `commits` (the slider's value) is reported once, at its `change`, with `previous` from before the interaction.
    - `registerTools` calls `document.modelContext.registerTool({...tool, annotations: {readOnlyHint: name !== 'act', untrustedContentHint: true, consequentialHint: name === 'act'}, execute}, {signal})`. It asks both `allow`s, throws without its own `allow`, does nothing where WebMCP is absent, and returns an unregister function.

## STEPS (three lanes)

**1. Lane A `change-path`: the event in core.** Owner: a general agent on opus. Review risk is high: one review, covering `change.js` together with the `element.js` additions.
- **Folder:** `kit/` (core).
- **Files:**
  - `kit/core/change.js` (new) and `kit/core/element.js`.
  - `kit/test/suite.js`: `FILES` gains `change`, `beforechange`, `agent`, `agent-demo`. This lane alone writes that line.
  - `kit/test/change.test.js` (new).
  - Placeholders owned later by B and C, one comment line each: `kit/test/beforechange.test.js`, `kit/test/agent.test.js`, `kit/test/agent-demo.test.js`.
  - `docs/loops/change-path/result.md`.
- **Contract (header surface):**
  - `change.js`: `BEFORECHANGE`, `withSource(source, run)` (innermost wins, restored after a throw), `sourceOf(event?)` and `resolveSource(reason, event?)` (rules in DESIGN 2), and the `ChangeSource`/`ChangeReason` types.
  - `element.js`: `proposeChange` and `announce` (DESIGN 5), `static agent = null`, and the `@typedef AgentDescriptor`.
- **Proof:** `npm run check:static` and `node scripts/check.mjs --only change`. Every test in the file must print a pass line in all three engines; a run that prints none for the file fails. Tests on a fixture element `test-change`:
  - event order, and `previous` readable during dispatch;
  - refusal;
  - `cancelable: false` ignores `preventDefault()`;
  - an unchanged value fires nothing;
  - the three `announce` modes, with exact constructors and `composed`/`inputType`/`data`;
  - a frozen `detail` and the event's flags;
  - sources: none → `programmatic`; `withSource` → `agent`; nested scopes and a throw; synthetic touch and pen `PointerEvent`s; `drive` mouse → `mouse`; `drive` Space on a `press()` fixture → `keyboard`; a script `el.click()` → `virtual`;
  - the `write` option;
  - the inherited `agent` descriptor.
  - Break: drop the `defaultPrevented` test inside `proposeChange` and the refusal test fails.
- **Depends on:** `loop/test-split` and `loop/contrast` merged.

**2. Lane B, step B1: the guard line.**
- **Folder:** `scripts/`.
- **Files:** `scripts/check.mjs`, one static line.
- **Contract:** none. Proof: red on A's tree, naming toggle, slider, number, text, radio-group, select and `shared.js`; green after B4.
- **Depends on:** 1.

**3. Lane B, step B2: harness and pilot.** Owner: a general agent on opus. The pilot is reviewed.
- **Folder:** `kit/`.
- **Files:**
  - `kit/test/beforechange.test.js`, a harness that runs per-control rows;
  - `kit/test/beforechange/{toggle,text,slider,select,radio}.js`, with only `toggle.js` filled and the rest empty arrays;
  - `toggle/toggle.js`, `checkbox/checkbox.js`, `switch/switch.js`, and the checkbox and switch manifests.
- **Contract (manifests):**
  - A first `events` entry: `beforechange`, with "Before each new value from a gesture or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`. Cancel it to refuse the change; <the control's refusal>. Never for a property write or a form reset."
  - The existing `input`/`change` `when` texts change only to add actions, for example "When the user toggles it, or `toggle()` or an agent's action does."
  - No prop changes.
  - The descriptor for both: key `checked`, state `required`, actions `setChecked(bool)` and `toggle()`.
- **Proof:** `node scripts/check.mjs --only beforechange,checkbox,switch`, with the existing files passing unedited (the reviewer checks `git diff`). Each row drives a trusted gesture and asserts:
  - each `input` carrying a new value comes after exactly one `beforechange` for it, and `detail.value` equals `el[key]` at that `input`;
  - the reason and the source;
  - the refusal outcome;
  - `input`/`change` keep their constructor, `bubbles`, `composed`, `inputType` and `data`;
  - the descriptor's actions under `withSource('agent')` give `agent`, then `input`, then `change`;
  - for a switch inside a `ui-input`: the event targets the switch, the input fires none, and refusing it leaves the input's value and its user-invalid state unchanged.
- **Depends on:** B1.

**4. Lane B, step B3: four builders in one message, on disjoint files.**
- **Folder:** `kit/`.
- **Files:**
  - (a) `text/text.js`, `input/input.js`, `number/number.js`, `textarea/textarea.js`, their three manifests, and rows file `text.js`;
  - (b) `slider/slider.js`, its manifest, rows `slider.js`;
  - (c) `select/select.js`, its manifest, rows `select.js`;
  - (d) `radio-group/radio-group.js`, `radio/radio.js`, `button/button.js`, the radio-group manifest, rows `radio.js`.
- **Contract (descriptors):**
  - `input`/`textarea`: `setValue`, `clear`; state `placeholder`, `required`.
  - `number-input` (on `ui-number`): `setValue`, `increment`, `decrement`, `clear`; state `min`, `max`, `step`, `required`.
  - `slider`: `setValue`, `increment`, `decrement`; state `min`, `max`, `step`; `commits: ['value']`.
  - `select`: `setValue(value or label)`, `setOpen`, `open`, `close`; state `open`, `placeholder`, `required`; `items`.
  - `radio-group`: `setValue(value or label)`, `select`; state `required`; `items`.
  - `button`: `press`.
  - Manifests as in B2.
- **Proof:** `--only beforechange,input,text,number,textarea,slider,select,radio-group,field,join`. The rows add:
  - a line break pasted into `ui-input`, the slider's snapped value, and the select resolving a label: `detail.value` equals what the property reads;
  - `beforeinput` before `beforechange`, and a refused edit leaves blur silent;
  - composition steps (synthetic `compositionstart` plus an `InputEvent` with `isComposing`) and the slider's `pointercancel` restore have `cancelable` false;
  - number: `step` before `beforechange`;
  - touch and pen on the slider via synthetic pointer events.
  - No row may run in one engine only.
- **Depends on:** B2, after its review.

**5. Lane B, step B4: remove `commit`.**
- **Folder:** `kit/`. **Files:** `kit/components/shared.js` (delete `commit`) and `docs/loops/change-controls/result.md`.
- **Proof:** the B1 line turns green; full `--only` of B3 green.
- **Depends on:** B3.
- Reviews for lane B: the pilot toggle, the text family, the slider, the select, and the radio group.

**6. Lane C, step C1: the bridge.** Owner: a general agent on opus. Review risk is high: one review of `agent.js`.
- **Folder:** `kit/` (core).
- **Files:** `kit/core/agent.js` (new), `kit/test/agent.test.js`, `docs/loops/agent-bridge/result.md`.
- **Contract:** DESIGN 6–10, as the file's header.
- **Proof:** `--only agent`, on fixture elements built with `proposeChange` and `static agent`, so it does not need lane B. It asserts:
  - `agentTools`' names and input schemas deep-equal UI SDK's;
  - `snapshot`'s fields and order, `actions` empty while disabled or read-only, 100 plus `more`, open popups kept;
  - hidden, secret by mark and by `autocomplete`, and confirm;
  - ref lifetime;
  - name matching and ambiguity, `kind`, `within` with 50 plus `more`;
  - `act`'s order, stop, refusal, `Needs a person`, no, timeout (`timeout: 50`), and abort;
  - the shapes of `changes`, `gone`, `appeared`, `open` and `values`;
  - a value read right after `act` resolves is final;
  - `subscribe`: one change per gesture, a drag once, unsubscribe;
  - `registerTools` against a stub `document.modelContext`.
  - Break: drop the hidden filter and the test goes red.
- **Depends on:** 1.

**7. Lane C, step C2: the demo is agent-ready.**
- **Folder:** `kit/`. **Files:** `kit/test/agent-demo.test.js`.
- **Proof:** `--only agent-demo`. An iframe loads `/demo/` and runs `createAgent` on its document. Every listed component has a non-empty label equal to its accessible name. One `act` per component changes it, and a `beforechange` with source `agent` is heard. There is no console error, and the test prints its duration (it must stay under 10 s per engine). `demo-rating` and `demo-tier-note` are page elements, so they are out of scope.
- **Depends on:** 6, and lane B merged.

**Merge notes for the orchestrator.**
- **No lane builds.** In every lane run the two "is current" lines for `jig/dist/jig.html` and `demo/dist/demo.html` are expected red, and nothing else; the gate builds.
- **Writes at the merge.** the next free decision number in `docs/decisions.md` (D27 is taken), version 0.31.0, `docs/STATE.md`, and deleting `docs/agent-bridge.md` together with its row.
- **Exact replacement lines in `kit/CLAUDE.md`.** These bring it to 60 of 60.
  - L10: `core/element.js      UIElement, define: props, parts, effects, listeners, behaviours, proposeChange, static agent`
  - L11: `core/form.js         UIFormElement; core/change.js: beforechange, withSource, sourceOf`
  - New L12: `core/agent.js        createAgent (snapshot, act, query, subscribe), agentTools, registerTools: UI SDK's bridge`
  - L19: drop `commit, `
  - L68: `- **Forms.** A custom control overrides `formValue()`, `problem()` and `restore()`; it changes its value only through `this.proposeChange(key, value, { reason, event })`, which fires `beforechange`, then `input` and `change`, and declares `static agent` (`core/element.js`). Its own handlers check `isDisabled`: the browser does not stop a custom element's input when disabled.`
- **`scripts/CLAUDE.md`, item 2.** After "no `px` above 2" add: `; no component, recipe, block or shell makes its own input or change event`. The line count stays the same and the line stays under 70 words.

PARALLEL  After lane A merges, lanes B and C run at the same time; they share no file, since A pre-cut `suite.js`. C1 needs nothing from B. C2, and C's gate, wait for B's merge. Inside B, the four B3 builders run together once the pilot passes review. B1 has to wait for `loop/contrast`, which also writes `check.mjs` and `scripts/CLAUDE.md`.

**Picked, not confirmed**
1. **Property writes stay silent.** This rests on the confirmed headers: `select.js` says "a script write fires nothing" and `slider.js` says "Writing it fires no event". Against it are `agent-bridge.md` line 36 ("user, script and agent") and UI SDK's `imperative` reason ("a property set on a web component"). The cost: `subscribe` misses property writes, resets, restores and the select's settling.
2. **The event's name and payload.** The name is `beforechange`; the `detail` fields use UI SDK's names.
3. **When it fires.** Once per new value, never before a re-announcement, and an unchanged-value `input` keeps firing without one.
4. **What cannot be refused.** Composition steps and a cancelled drag's restore cannot be refused. The restore's reason is `drag`, because their vocabulary has no word for it.
5. **The source rules.** A `PointerEvent` reports its `pointerType` even when untrusted; an untrusted click outside a trusted event is `virtual`.
6. **Refusal outcomes in text, select and radio.** In text, the caret goes to the end and the browser may drop the undo step. The select closes, and the radio leaves focus where it moved.
7. **Agent actions commit as a user does.** They fire `input` then `change`, which can mark a field user-invalid.
8. **No registry, so no `offPage` entries.** Refs are minted at first sight, are shared across the whole module, and survive reconnects.
9. **The descriptor lives on the class.** It is `static agent`, not a manifest field, because Q6 is open.
10. **Kinds and missing fields.** Kinds are UI SDK's tag names without `ui-` (`number-input` for `ui-number`). `ui-button` is a component with `press`. There is no `row`, `text`, `pending`, `error` or `source` field.
11. **Our own tool descriptions.** Their descriptions describe tabs, menus and dialogs the kit does not have.
12. **`commit` is deleted from `shared.js`.** That breaks any page that imported it through `./components/*`.
13. **The select's `open` is not a `beforechange` key.**
14. **The demo proof's home.** It runs inside the kit suite, in an iframe.

**RISKS**
- **UI SDK is a moving beta.** Their `HEAD` is `8060d16`; if the `@stable` diff changes a shape, lanes A and C build to `HEAD` and say so.
- **Text.** Restoring the part after a refused edit may lose undo history. IME is in "Not verified". Known gaps that bite here: a nested control's `change` marks the text box, and the composition, reset, focus and move paths in `text.js` have no tests.
- **Select.** The Known gaps on settling, duplicate values and detached selects; `.value` is one microtask ahead of the form's value; `settled` does not wait for the IntersectionObserver.
- **Slider.** The Known gaps: the effect that writes `disabled` re-runs on that state, and the fieldset route of the drag end has no test.
- **The gate.** It needs equal pass counts in Firefox and WebKit, so the browser tests must not branch on the engine. WebKit's mouse lines fail while the screen is locked.
- **Time bounds.** The kit suite is capped at 60 s per engine, and the demo iframe in C2 adds to that.
- **Two kit copies on one page.** The jig bundles its own kit, so its source scope would not see the page bridge's `agent`.
- **Conflicts already recorded.** UI SDK's own tag names and a second WebMCP bridge cannot share a page with this one.
