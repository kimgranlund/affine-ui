# agent-demo: the result of C2
Lane C, step C2 of `docs/loops/agent-bridge/plan.md`, built 2026-11-22. Nothing committed, no build. Git ran once, read-only (see the end).

## What `kit/test/agent-demo.test.js` asserts (10 tests)
- An iframe outside `#stage` holds `/demo/`'s own markup, fetched, as `srcdoc` with `<base href="/demo/">` and one classic script first. That script hears `console.error`, `error` and `unhandledrejection`, and cancels `invalid`. The test asserts it ran while the document was `loading`. `createAgent` is imported in the frame's realm with `win.eval(import(...))`: a parent copy has its own `change.js`, `Element` and `Node`.
- **snapshot:** no `more` entry, one entry per kit element with a descriptor, in document order. Every kit control a person can operate is listed, and nothing else takes an action. That set is found by role (the text part's role for text controls), `checkVisibility()`, not `inert` and not behind a modal, not by descriptor. The closed dialog's Cancel and Delete are not listed (F2). Nothing listed is inside `[hidden]`; the demo has no `[hidden]` region, only the hidden submit parts. `demo-rating` and `demo-tier-note` are not listed.
- **Labels:** each label is non-empty and equal to an accessible name the test derives itself, from the role-bearing node. The order is `aria-labelledby`, `aria-label`, `labels`, then content for button, checkbox, switch and radio.
- **Actions:** each kind's `actions` equal a table written out in the test, and every kind is on the demo.
- **query:** "Scheme", "Font size", "Note" and "Replicas" each return their control's ref.
- **act:** for every keyed control and every action in the table, with arguments taken from `items`, `min` and `max`, by ref. The value really changes (read from the element), `changes` reports it, and a `beforechange` on that element reads source `agent`, the key and reason `imperative`.
- **Refused:** with a capture listener that cancels every `beforechange`, each keyed control's first action fails with `The app refused <action> on <ref>.`. The key, the form's data, and the absence of any `input` or `change` stay as they were.
- **Buttons** have no key, so no `beforechange` can fire. A `press` must give exactly one click on the button. "Delete the file" opens the dialog modal: its two buttons are then listed with `press` and in `appeared`, every other control reads `disabled` with no actions, and a `setValue` on Scheme fails and changes nothing. Cancel closes it, the demo writes "Answer: cancel", the two buttons are gone and the page is back.
- No error was heard in the frame, and a last test's name carries the duration, which must be under 10 s.
## Found on the demo: 54 components (52 listed while the dialog is shut)
- **select** `setValue`: Scheme, Environment, Region, List.
- **input** `setValue, clear` (20): Work email ×3, Team, Name, Repository, Channel, On call, Email, Phone, Full name, Street address, Postcode, City, Username, Keywords, Neighbourhood, Alert name, Send to, Search.
- **textarea** Note; **number-input** Replicas (`setValue, increment, decrement, clear`); **slider** Font size (`setValue, increment, decrement`).
- **checkbox** and **switch** (`setChecked, toggle`): Email me when they join, Show them in the public directory, Remember, Alerts.
- **radio-group** Role and Tier (`setValue, select`).
- **button** `press` (21): Delete the file, Cancel and Delete in the dialog, Default ×2, Primary ×2, Send invite, Reset, Deploy, Cancel, Continue, Back, Save search, Cancel, New member, Cancel, Download, Invite, Create link, Rate.

## Findings
- **F1, fixed: checkbox and switch labels were empty.** In three engines: `label undefined, name "Email me when they join"`, the same for the other three. `nameOf` fell back to content only for kind `button`. It now does so too for the roles named by content (`BY_CONTENT`: button, checkbox, switch), read from the role attribute or the element's internals. The header in `kit/core/agent.js` says so. The labels test caught it, and the 19 earlier agent tests stay green.
- **F2, fixed at the coordinator's word: unreachable controls were listed.** The closed dialog's Cancel and Delete showed with `press`. `kit/core/agent.js` now follows UI SDK's `agent.ts`. A control that is not shown (`isShown`: `checkVisibility` with `visibility` counted, `hidden` as fallback, `aria-hidden="true"` above it) is not listed or queried, and a step that names it by ref, label, item or kind fails as `No component "<name>" on the page.`, without naming it. Under `inert` (UI SDK's `isInert`) it is listed `disabled` with no actions, so no step runs; that is UI SDK's rule, not "not listed". Ours, where UI SDK has none: outside an open modal dialog counts as inert. Buttons inside an owner count only while reachable. Open dialogs and popovers, and scrolled-out controls, are listed.
## Proofs
- `node scripts/check.mjs --only agent-demo,agent,change,element,recipe-dialog`: exit 0, 84 pass per engine, no FAIL or skip. `agent.test.js` gained 9 fixture tests: one per way of not being shown (closed dialog, closed popover, `hidden`, `display: none`, `visibility: hidden`, `content-visibility: hidden`, `aria-hidden`), one for inert and modal, and one for open dialog, open popover and scrolled out. `npm run check:static`: all checks passed (two `stale` publish lines, which do not fail).
- **Duration per engine,** from module start, frame load included: chromium 0.2 s, firefox 0.3 s, webkit 0.2 s.
- **Breaks,** each run in three engines, then restored from a scratchpad copy and checked with `cmp`:
  - (1) `clear` removed from `ui-textarea`'s `static agent`: the actions, act and refused tests go red.
  - (2) The bridge ignores `aria-label` for `ui-slider`: the labels and query tests go red.
  - (3) `withSource('agent')` dropped from `act`'s call: the act test goes red (the source is not `agent`). F1's red run is the original `agent.js`.
  - (4) `isShown` dropped from `scan`: the 7 not-shown fixtures, the inert-and-modal fixture and the demo tests go red. (5) `isInert` dropped from `isOff`: the inert-and-modal fixture and the demo press test go red.
## Not covered
- One modal is read correctly; two modals not nested in each other are not ordered by top layer. `subscribe` still reports changes on an unreachable control.
- The accessible name is the test's own accname, not the browser's tree. Native links and `demo-rating` are out of scope.
- The setup runs at the file's top level: a demo that never loads holds the suite until its 60 s bound.
- No trusted input; `subscribe` is not run on the demo. A console error the browser logs itself (a failed fetch) is not heard.
- The frame is `srcdoc` of the fetched markup with a prelude, not a navigation to `/demo/`, so `location` is `about:srcdoc`; the demo does not read it.
- The rest of the suite, the full `npm run check` and the build were not run. Git ran once, read-only (`git status --short`), to list the changed files.
