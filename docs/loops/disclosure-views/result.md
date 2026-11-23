# disclosure-views: result of the pilot

Lane F3 of `docs/loops/parity/plan.md`, pilot `ui-disclosure`, 2026-11-22. Green: `npm run build`, `npm run check:static`, `node scripts/check.mjs --only disclosure,beforechange` in three engines.

## What a sibling copies
- `disclosure.js`: props, `static parts` (a created mark at `start`), `static agent` with `key` and two actions that go through `proposeChange(..., { reason: 'imperative' })`, then `connected()`: states in one effect, find the author's parts, return early if one is missing, `tabStop` and `press` on a non-native trigger, `disclosure()` from core, and the click handler as the one place a person changes the value.
- `disclosure.css`: the token block, then a one-column grid; the caret sits over row one with `pointer-events: none`, so a press on it lands on the summary. Every part rule names both trigger forms (direct child, and inside an h1–h6).
- `kit/test/beforechange/disclosure.js` (rows) and `kit/test/disclosure.test.js` (geometry at 10, 14 and 22px, keys and pointer with the opposite state asserted first, refusal checked after each gesture, heading, nested, native button, disabled, and a runner for the rows until the conformance lane imports them).
- Manifest: `a11y.pattern`, `tabStops`, `keymap` rows built from two shared `expect` objects.

## What a sibling changes
- Accordion: no key of its own; it writes each member's `open` as a silent property write, which fires nothing (checked here: "a property write fires nothing").
- Tabs and carousel: `value` instead of `open`, `roving` instead of one tab stop, reason `list-navigation`.

## Picks beyond the plan
- A native `<button data-part="summary">` is accepted: no role, tabindex or `press` is added, so it toggles once per key.
- `disabled` prop: takes the summary's tab stop, writes `aria-disabled`, refuses presses and actions.
- Actions are `setOpen(open)` and `toggle()`; the agent component name is `disclosure`.
- The caret points to the inline end while closed (`-90deg`; in RTL the rotation is negated, since `scale` applies before `rotate` and cannot mirror a symmetric glyph), down while open; it turns over the motion tokens.
- Picked, not confirmed (after review): `--disclosure-summary-font-size` (default `var(--text-body, 1em)`), set on the summary and on a heading around it, so a heading gives structure, not size, and lays out as a bare summary with and without the tokens.
- Picked, not confirmed (after review): the root is `role="group"` named by the summary through `aria-labelledby` (an id is made for the summary), unless the author named it; ARIA does not let a generic be named, and `core/agent.js` reads only aria-labelledby, aria-label, labels or content roles.
- `kit/test/index.html` gained one link and `kit/test/cases.js` one STATES line (`focus-visible`): the page-links check requires the first.

## What the plan or core got wrong
- `kit/core/disclosure.js` header: `this.use(press, …)` mounts press on the host, which ignores keys from the summary. The working form is `this.use(() => press(summary, …))`.
- `CARET_DOWN` is not in `kit/components/icon/marks.js` (Wave 0 not landed); a local copy sits in `disclosure.js` until it is.
- `ensurePart` sees direct children only, so "a summary one level down" needs its own lookup.
- The validator reads a summary inside a heading as `stray-part` advice, and rejects a created part that is not a direct child (so the caret cannot live inside the summary).
- `core/change.js` reads a native button's key-made click as `virtual`, not `keyboard`.
- Since the conformance merge, `beforechange.test.js` runs these rows itself; `disclosure.test.js` no longer does. The gate judges a disabled row "opened" by `:state(open)` after the keys, not by a change, so a row that starts open fails disabled: the close row starts closed and opens with `before`.
