# overlays: the pilot's result

Status: record. `ui-popover` (F1 pilot, docs/loops/parity/plan.md), experimental. Files: `kit/components/popover/`, `kit/test/popover.test.js`, a registry line, a suite line.

## What a sibling copies, and what it changes
- `popover.js` whole: the trigger effect (look up `for` by id in the root, again at DOMContentLoaded; `anchorPopup` + `disclosure` + `aria-haspopup`, each undone in the cleanup), the open effect (`open` → `showPopup`/`hidePopup`, both `hold()`-ed; a cancelled beforetoggle puts `open` back at once), `onToggle` syncing `open` from the live `:popover-open`, never `event.newState`, the `dismissable` effect while open (with `escape: false`: Escape is left to `popover="auto"`, so a select's list open inside takes the first one), and `#refocus` (back to the trigger only if focus was inside and has not gone to an element outside).
- `popover.css`: the token block, `:not(:popover-open), [hidden] { display: none !important }` (it also hides it before upgrade), and one placement rule per side: physical `position-area`, `inset: 0; margin: 0` and one physical margin for the gap.
- Tooltip changes: `popover="manual"` (so `anchorPopup` stays, light dismiss goes), no `disclosure` (it writes aria-expanded, wrong for a tooltip): append to `aria-describedby` instead, `dismissable(..., { outside: false, focus: false })` with Escape on (a `popover="manual"` layer has no native Escape; corrected by overlays-2-fix), no `#focusIn`, hover and focus listeners, a bridge as wide as `--…-offset` (built in the end from the pointer's place, not padding or a pseudo-element: docs/loops/overlays-2-fix/result.md). Hover card: the same hover path, with `#focusIn` kept off.
- The test file: `share(f, extra, side)`, `shape()`, `calm()`, the probe `token(at, value)`, the held press (down, 150 ms, up), the modal dialog case and the `document.write` case for a late trigger.

## Picks beyond the plan
- `--popover-max-height`: `100vh − 2·--page-margin`, scrolling past it (the plan named a width cap only; popup.js asks for both).
- Padding is `--surface-padding − --border`, as on the card. Side `start`/`end` are left/right and flip with `flip-inline`, which popup.js does not vouch for: a test measures the right-edge flip in three engines.
- With nothing focusable inside, focus stays on the trigger. A disabled trigger is `disabled === true` or `aria-disabled="true"`. An author's `aria-haspopup` is kept.
- `a11y.pattern` is APG "Disclosure (Show/Hide)": the APG has no non-modal dialog pattern. `tabStops: 1`, because the example is closed and only the trigger is a stop.
- Focus returns to the trigger after an outside press on nothing focusable (the plan's line), not after one on another control.

## What the plan or the core got wrong, or left out
- **Lane boundary:** `kit/test/index.html` must link every registered component's CSS (`each page links the CSS of every ui-* tag it uses`), and it is the reach lines' page too. The line is in this lane's commit; index.html is in no component lane's files, so each lane must add its own. Without it the lane's static check and reach lines fail: `<link rel="stylesheet" href="../components/popover/popover.css">`. Measured: with that line, `--only popover` passes in full (265 pass, 0 fail), and without it 7 lines fail.
- popup.js's last line ("closes on a press on its own anchor; a component handles that"): it does close before the click in all three engines, but its `toggle` comes after the click, so the click reads the `open` signal and nothing extra is needed. What does matter is syncing from the live state: a stale `toggle` carries a `newState` that may be out of date.
- The gate (`kit/test/conformance.js`, `runRow`) takes the mount's first element as the root and needs it to be or hold the tag. A popover sits beside its trigger, so every row carries `markup` wrapped in a `div`, and `open` is read by selector (`ui-popover:state(open)`). Tooltip and hover card will need the same. The gate's disabled pass is skipped here (no `disabled` prop), so a disabled trigger is proved by the component test alone. A key is `Space`, not `" "` (the schema reads that as blank).
- `cases.js` has no `open` driver for a popover: reach and headless measure it closed, where computed values still change, but the boxes are all zero.
- Not driven: touch and pen, RTL, a trigger inside a shadow root.
