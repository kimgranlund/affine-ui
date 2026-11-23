# core-disclosure: the result

Lane L5 of `docs/loops/parity/plan.md`. Files: `kit/core/disclosure.js` (new), `kit/test/disclosure-core.test.js` (new), one name added at the end of `FILES` in `kit/test/suite.js`.
## Surface (the header)
`disclosure(trigger, { target, open, toggle, disabled? }) → cleanup`, imports `signals.js` only.
- `aria-expanded`: `"true"`/`"false"` from `open()`, read in an effect (follows a signal) and again at each `toggle` event of the target (popover, details, dialog). Written only when it differs. It is the kit's: a stale author value is replaced.
- `aria-controls`: an author's attribute at mount is never written or removed. Else it is set to `target.id`; a target with no id gets `ui-disclosure-<n>`. The target's own id is never changed.
- Activation: `click` only, calling `toggle(event)` unless `disabled()`. A native button gives Enter and Space; any other trigger mounts `press` (shared.js) beside it, since core cannot import components.
- cleanup removes `aria-expanded` and only what it wrote (aria-controls, the made id); a second call does nothing.
## Proofs (Chromium, Firefox, WebKit; `node scripts/check.mjs --only disclosure-core`: 7 lines pass in each)
- aria-expanded follows a signal both ways, over a stale author value, and is removed by cleanup; it follows a popover's `toggle` with no signal.
- aria-controls is made with an id when the target has none, uses the target's id, keeps the author's; cleanup removes what it made.
- A trusted click, Enter and Space on a native button, and Enter, Space and a click on a `role=button` span with `press`, each call `toggle` once.
- Disabled: a click, Enter and Space call nothing; enabled again, a click does.
- Red once: dropping the author guard on aria-controls and the `disabled()` check each failed its line in all three engines; restored, 0 FAIL.
- `npm run check:static` green (only the two `stale` published-page lines, which do not fail).
## Where I left the plan
- The plan says "a click calls toggle". Key activation is not handled in this file: `press` lives in `kit/components/shared.js`, a layer above core. The header says so.
- `aria-expanded` is always written, also over an author's value; the "never over the author's" rule is held for `aria-controls`, where an author value is a real choice.
## Not covered
- Screen readers. A trigger or target that is replaced while mounted (the effect keeps the elements it was given). Disabled writes no `aria-disabled`: that is the component's.
