# change-controls: the result (B1, B2)

Lane B of `docs/loops/agent-bridge/plan.md`, steps B1 and B2, built 2026-11-22. Stopped before B3, as briefed. Nothing committed.

## Built
- **B1**, one braced block before `section('generated')` in `scripts/check.mjs`: "no component, recipe, block or shell fires its own input or change event". esbuild (`minifyWhitespace`) strips comments and settles spacing and quotes, then it flags `new InputEvent(`, `new Event`/`CustomEvent` of `input`/`change` (any quote, namespaced), `emit('input'|'change')`, and `commit` taken from `shared.js` by a named, aliased or namespace import. It walks `kit/components`, `recipes`, `blocks`, `shells`; missing folders are skipped.
- **B2**, the toggle: `toggle.js` drops `commit`. A click (Space, and Enter on a switch, arrive as click) proposes `checked` with `{ reason: 'press', event }`. The actions `setChecked(checked)` and `toggle()` propose with `reason: 'imperative'`, return proposeChange's boolean, and return false when disabled. Each of `checkbox.js` and `switch.js` gets a frozen `static agent = { component, key: 'checked', state: ['required'], actions: ['setChecked', 'toggle'] }`.
- Manifests: a first `events` entry `beforechange` (the plan's text, plus key `checked`, reasons `press`/`imperative`, "`checked` and aria-checked stay as they were, and no input or change fires"). The `input`/`change` entries now end "or `setChecked()`, `toggle()` or an agent's action does". No prop changes.
- `kit/test/beforechange.test.js`: the harness, with every assertion. `kit/test/beforechange/toggle.js`: 27 rows. `text.js`, `slider.js`, `select.js`, `radio.js`: `export const agents = {}; export default [];`.

## For the four builders
- **Your rows file** (`text.js`, `slider.js`, `select.js`, `radio.js`) exports `agents` (tag → the exact `static agent`) and a default array of rows. Copy `toggle.js`. A row asserts nothing itself; the harness header documents every field.
- **Fields the harness reads:** `name`, `markup`, `pick?`, `key`, then `gesture` (async, `drive(...)` for a trusted one) or `action: [name, ...args]` with `as: 'agent' | null`. Then `changes: [{ value, previous, reason, source, cancelable? }]`, `state?`, `returns?`, `log?` (further types such as `beforeinput` and `step`, heard in capture; then `events` is required), `input?: { ctor, composed, inputType, data }`, `events?`, `refusedEvents?` and `refused?`.
- **Per row:** "allowed" and, if `changes` is not empty, "refused", each on a fresh mount. Per tag: one descriptor test. Plus one registry test.
- **What turns your family on:** giving a class a non-null `static agent`. From then on the registry test fails until that tag is in your `agents`, and the descriptor test fails until each action has an agent row on that tag whose `changes` is not empty. So a converted control cannot pass with an empty rows file. Families with no descriptor yet pass today.
- **Disabled:** a browser delivers no real click to a disabled control. Dispatch it from a script, and add a `<fieldset disabled>` row.
- **The button rule (d):** `ui-button` has `press` and no value, so its `static agent` has no `key`. The harness then checks only that `state` names properties and each action is a method. Its rows use `changes: []`, and for a descriptor with no `key` any agent row covers an action, so one agent `press` row on `ui-button` turns coverage green.

## Proofs
- `npm run check:static`: red only on B1 and the two "is current" lines (jig, demo). B1 prints, as expected: `number.js: new InputEvent(, new Event('change'); radio-group.js: commit from shared.js; select.js: commit from shared.js; shared.js: new Event('input'), new Event('change'); slider.js: new Event('input'), new Event('change'), commit from shared.js; text.js: new InputEvent(, new Event('change')`. On lane A's tree it also named `toggle.js: commit from shared.js`.
- `--only beforechange,checkbox,switch,change,element,input,field`, after the merge and the review notes: 104 pass, 0 fail, 0 skip in each of chromium, firefox and webkit (48 of them beforechange). `--only text,field,radio-group` before the notes: 33 pass in each. `checkbox.test.js` and `switch.test.js` are unedited.
- Red runs, all in three engines, each restored by copy and verified with `cmp`. Toggle breaks turned these red: reason, an action passing an event, order (an extra change), pairing (a write that writes nothing), how input is built, a stray beforechange on the parent, the state after refusal, the nested input's user-invalid state (a change fired on the `ui-input` after a refusal), what an action returns when refused, the descriptor, the state names, the method names, and the coverage of agent rows by tag. A temporary `dispatchEvent` override that re-dispatches an unfrozen, non-bubbling copy turned the flags and frozen-detail assertion red. `announce: 'none'` with a row's own `events` turned "every beforechange is announced" red. A flipped per-change `cancelable` and a swapped `log` order each went red.
- Review notes, each red in all three engines and then restored:
  - A handler that writes during `beforechange` broke "el.checked still reads previous" (34 FAIL).
  - Dropping `ui-switch` from `agents` broke the registry test.
  - Removing the handler's `isDisabled` test broke both disabled rows on each tag; counting only the element's own `disabled` broke the fieldset rows.
  - A no-change `setChecked` row no longer covers the action.
  - A `ui-input` that fires its own `input` broke the nested row.
  - A wrong `key` goes red; a descriptor with no `key` passes.
  - With every agent row changing nothing, only the keyed `ui-switch` went red; a keyless checkbox passed.
- The merge conflict in `scripts/check.mjs` was resolved by keeping my guard block and all of the other side's `layers` section. `check:static` is red only on B1 and the two "is current" lines, and the guard's list is unchanged.
- B1 forms: a commented-out form stays green. A spaced form, a double-quoted one, a backtick `window.CustomEvent`, `emit`, an aliased import and a namespace import each go red (the namespace form first passed unseen; its pattern was fixed and proven).

## Where I left the plan, and why
- B1 also flags `commit` taken from `shared.js` and `emit('input'|'change')`. The plan's constructor-only rule cannot name toggle, radio-group or select, which only call `commit(this)`.
- The descriptor is `Object.freeze`d. A proposed action returns true only if the value changed; lane C reads false as "unchanged or refused".
- Not exercised by a toggle row, only shown red: a non-cancelable change and `returns` overriding the default.
- Guard limit: `new Event(type)` with a non-literal type passes.
- A backup-name slip during the red runs overwrote `toggle/toggle.js` once; I rewrote it from this session's text and reran every proof after. I ran git read-only twice (`log -3`, a `show` with no output) before I caught it.
