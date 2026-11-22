# An agent bridge, compatible with UI SDK's

Status: record of 2026-11-22, waits for the agent bridge goal.

Recorded 2026-11-22, to act on after the headless restructure merges. Nothing here is built.

UI SDK (github.com/vercel-labs/ui, Apache-2.0) lets an agent read a page's components and call their actions through three tools, without screenshots. This is what it would take for a model or tool written against those tools to work on an Affine page.

Read from its source at commit `c321356`, package version 0.1.0-beta.14: `packages/core/src/page/agent/agent.ts`, the registry in `page/observe/registry.ts`, `foundation/kernel/details.ts`, `packages/web/src/`, and the guide `packages/core/skills/ui-sdk/references/agent-ready.md`. Not read: the tests, `observe/marks`, the documentation site. It is a beta that moved from beta.1 to beta.14 in four days: read the types again before building.

## The finding

Their bridge cannot be plugged into. `snapshot()` lists only UI SDK components, which enter its registry when their kernel instantiates a primitive; no public way to register a foreign element was found. Compatibility means implementing the same contract here.

## The contract (types marked `@stable` in their source)

| Piece | What it is |
|---|---|
| Three tools | `snapshot {}`, `act { steps: [{ ref, action, args? }] }`, `query { text?, within?, kind? }`, with fixed names, descriptions and JSON Schemas (`agentTools`) |
| A component, as seen | `ref`, `component`, `label` (its accessible name), `row`, its state (`value`, `checked`, `open`, `min`, `max`, `step`, `placeholder`, `required`, `errors`), `items` when ten or fewer or on the page, `text`, `buttons`, `pending`, `error`, `confirm`, `offPage`, and `actions`: what it takes now, empty while disabled or read-only |
| Finding one | By `ref`, or by label or row text: whole words, case and accents folded. An ambiguous label is refused with both refs, since labels are page text other people can write |
| Actions | API methods by name (`setValue`, `setOpen`, `setChecked`, `toggle`, `open`, `close`, `select`, `clear`, `increment`, `decrement`, `reset`, `submit`…), and `press` with a button's text |
| What `act` returns | `{ ok, error?: { step, message }, steps: [{ step, ref, result?, changes?, gone? }], open?, appeared, values }`. It stops at the first failing step |
| Limits | `snapshot` stops at 100 components and ends with a `more` entry; `query` with `within` returns up to 50 items |
| Marks in markup | `data-agent-confirm="what it does"`, `data-agent-secret`, `data-agent-hidden`. Password, card and one-time-code fields are secret without a mark |
| Approval | `allow(step, { signal })` returns a boolean or a promise; five-minute timeout. Without it a confirm-marked step fails with "Needs a person" |
| Changes | Each carries `source` (`mouse`, `touch`, `pen`, `keyboard`, `virtual`, `programmatic`, `agent`), a `reason` from a fixed vocabulary, the previous value, and `cancel()`. `subscribe(listener)` reports every change |
| WebMCP | `document.modelContext.registerTool(tool, { signal })` with read-only, untrusted-content and consequential hints. It requires its own `allow` |
| After a call | Their bridge waits two animation frames. Here: `await el.settled` |

## What the kit has and lacks

- Has: an accessible name on every control (checked), form values, and manifests listing props, events and states.
- Lacks a registry of live kit elements. `UIElement` can keep one as it connects and disconnects.
- Lacks actions: controls expose properties (`value`, `checked`), not methods an agent is offered by name. The list per component belongs in the manifest (see `docs/manifest-review.md`).
- Lacks a change path with a source. Controls fire plain `input` and `change` with no detail, and `change` cannot be cancelled. Saying "the agent did this" and letting the app refuse it needs one internal path that every change goes through: user, script and agent.
- Lacks the bridge: the three tools, label matching, the marks, `allow`, and WebMCP registration.

## Conflicts

- Their web adapter registers `ui-button`, `ui-input`, `ui-textarea`, `ui-field`, `ui-field-group` and more. Custom element names are global, so their components and the kit's cannot be defined on one page.
- Two bridges cannot share a page under WebMCP: both would register tools named `snapshot`, `act` and `query`.
- Their web markup wraps a native control (`<ui-button><button>`), which decision D22 rules out here. That does not affect the protocol.

## What it would take

One loop goal, after the restructure (it needs `el.settled`) and with or after the manifest goal (it needs actions declared).

1. A registry of live elements in `kit/core`.
2. One change path in the base classes that carries `source` and `reason` and can be cancelled. Every control is touched. **Decided by the user on 2026-11-22:** `input` and `change` stay exactly as they are; a new cancellable event fires first (the name `beforechange` was the example shown, not fixed), with `detail` carrying the source, the reason and the value, and `preventDefault()` refuses the change.
3. Actions per component, declared in the manifest.
4. `kit/core/agent.js`: `snapshot`, `act` and `query` matching their schemas and shapes, with the three marks and `allow`.
5. WebMCP registration.
6. A check that the demo is agent-ready: every control named, and a scripted `act` that changes each one.

Write an implementation of the interface; do not copy their code.
