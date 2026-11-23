# change-controls: the result (B1 to B4, and the fix after their review)

Lane B of `docs/loops/agent-bridge/plan.md`, built 2026-11-22. B1 and B2 first (below), then B3 (four builders at once: text, slider, select, radio group with button) and B4 (`commit` gone from `shared.js`), merged into `loop/next`. The review of B3 and B4 replayed about 58 gesture scenarios before and after in three engines; three regressions and two holes came out, fixed on `loop/controls-fix` (last section).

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

## B3 and B4: where the four builders left the plan
Read from the code and rows as merged; the builders' own reports were not in this lane.
- **Select:** `static agent` listed `setValue` alone, not the plan's `setValue`, `setOpen`, `open`, `close`: the harness asked each action of a keyed descriptor for a row that changes the value. `open` is a property, so it cannot be an action. Fixed below.
- **Radio group:** the arrow keys proposed the value directly instead of `next.click()`, against DESIGN 2 (regression 1). The context's `select` took a required second argument (hole 5).
- **Select:** `#pick` closed the list a second time after `proposeChange` returned (regression 2).
- **Text:** `compositionend` wrote the value silently, as before the range, so in Firefox a value landing there had no `beforechange` (regression 3). `ui-number`'s step went through `proposeText`, which writes as a user edit, so `minlength` began to count it (hole 4).
- **Slider:** the header and manifest said the release fires change "only if an allowed move changed the value"; the code also counts the press.

## The fix (`loop/controls-fix`)
- **1, radio arrow:** the group focuses the next radio and dispatches `click()` on it while it holds the key event. The radio's click handler proposes; the group's `select` reads `list-navigation` while the key is held, with the click as the event (source `keyboard` by the dispatch rule). A capture listener that stops the click stops the selection. A real click and Space still read `item-press`.
- **2, select:** `#pick` closes the list only when its write did not run (a refusal, or a `beforechange` listener that wrote a value itself). The write still closes it before input and change, so their listeners may open it again.
- **3, composition:** at `compositionend` the value it lands on is proposed once: what was composed, or the page's write, cut to maxlength. Reason `input-change`, the `compositionend` event, not cancelable, `announce: 'none'`. Firefox's input after it announces it. In Chromium and WebKit the composed text had its own input; a cut there is announced by the next commit (blur's change), and no new `input` was added. `proposeText` gained `announce: 'none'`.
- **4, number step:** `proposeText` gained `edit: false`, which writes as a page write does. A step therefore never makes `minlength` report too short, as the review's replay of the tree before the range showed. That it also clears what typing made is inferred, not observed: `number.js` could not set the base's private `#edited`, so its step must have been a plain property write. No tree from before the range was on disk. `touch` is unchanged.
- **5, RadioContext:** `select(value, how = { reason: 'imperative' })` returns proposeChange's boolean.
- **(a)** The harness takes `changesState: '<key under state>'`: the action must change that key, and such a row covers the action. The select lists `setValue`, `setOpen` and `close`, with rows for `setOpen(true)`, `setOpen(false)` and `close()`. `agent` and `agent-demo` pass with it.
- **(b)** `only: 'refused'`: a refused three-line paste into `ui-textarea`, plus one same-value input dispatched in the same task, fires one `beforechange` and no input. The browser's further inputs differ by engine: four in Chromium and WebKit, none in Firefox. With the `#refused` return removed, the row fails in all three engines (four inputs in Chromium and WebKit, one in Firefox). Without the dispatched input it failed in Chromium and WebKit only.
- **(c)** The slider's sentence, in `slider.js` and its manifest: "the release fires change only if the press or an allowed move left the value other than it was at the press".
- **(d)** A slider row with a refused press, then an allowed move: `beforechange` twice, then input and change, thumb at 100.
- **Harness, also:** `setup` (run before anything is heard) and `after` ({ of, is } on the settled allowed run). A `beforechange` the row's own listener refused is not left pending. A `change` with a new value and no input before it pairs with the pending `beforechange`.

### Proofs
- **Red**, before the fixes, with the rows and harness in place: `--only beforechange` gave 259 pass and 24 FAIL in each of chromium, firefox and webkit. The FAIL lines are the new rows for 1, 2, 3, 4 and 5 and the select's descriptor, and each failed for its own reason:
  - no click before the arrow's `beforechange`;
  - `open` false after the pick;
  - no `beforechange` at a late compositionend;
  - `[tooShort, valid, userInvalid]` `[true,false,true]`;
  - `Cannot destructure property 'reason'`;
  - `actions` without `setOpen` and `close`.
- The slider (d) row and the refused-paste row passed before and after: they guard, they did not find a bug. Dropping `changesState` from the three select rows fails the descriptor test in all three engines on coverage ("got [setOpen, close]").
- **Green:** `--only beforechange` gave 283 pass in each engine. `--only beforechange,input,number,textarea,text,slider,select,popup,radio-group,button,field,join,agent,agent-demo` gave 429 pass, 0 FAIL, 0 skip in each engine. `check:static` is red only on the four "is current" lines: jig and demo, plus `kit/catalog.json` and `kit/catalog.md`, which the manifest edits make stale. The gate builds.
- **Trusted probe** (`probes/run.mjs`; Playwright `insertText` "23" into `value="1"`, then Tab):
  - In all three engines, for `ui-input`, `ui-number` and `ui-textarea`: one `beforechange` `1->123`, one input, one change.
  - With `maxlength="2"`: one `beforechange` `1->12` in each.
  - A radio arrow, in all three: `click on ui-radio(b) PointerEvent`, then `beforechange` with `list-navigation keyboard`, input, change.

- **KEEP:** `diff-scenarios.js` and `refuse-scenarios.js` were run in three engines on this tree and on the shared checkout. The shared checkout holds the merged, unfixed code: the same `kit/core`, and these six files differing only by this fix. The two outputs differ only in four places, in each engine:
  - a `click` on the radio before each arrow key's `beforechange`, and the stopped click leaving the value `a`;
  - `open=true` after the pick whose `change` listener opens the list;
  - one `beforechange` at `compositionend` for input, textarea and number, in all three engines for the synthetic late scenario, and in Firefox for `insertText`;
  - the `minlength` step reading `[valid] userInvalid=false`.

  Every other line is identical.

### Left, and why
- **Source of a Firefox composition:** it reads `programmatic` with `cancelable` false, where Chromium and WebKit read `keyboard`. A trusted `CompositionEvent` is neither a key nor an input event to `sourceOf`. The fix belongs in `kit/core/change.js`, outside this lane.
- **Manifest sentences outside this lane:** the input, textarea and number manifests say `beforechange` comes "before the `input` that announces it". A cut at compositionend in Chromium and WebKit is announced by blur's `change` instead (DESIGN 1 allows "input or change").
- **Not edited:** no earlier test file.
