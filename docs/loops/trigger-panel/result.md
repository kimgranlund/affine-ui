# trigger-panel: the lane's result (L9 trigger panel)

## The markup a page writes
`<block-trigger><block-trigger-handle data-part="handle" aria-label="Open the settings">…</block-trigger-handle><div data-part="panel" popover aria-label="Settings">…</div></block-trigger>`. Link `handle.css` and then `trigger.css`. Any control inside is the page's own, with its own CSS and define file.

## Picks beyond the plan
- The panel stays optional (`required: false`). The plan's "required to be `div[popover]`" is read as: if there is one, it is a `div[popover]`. Every L6 fixture has none.
- The block sets `popover="auto"` whatever the author wrote. It sets `role="dialog"` unless the author wrote a role, and `aria-haspopup="dialog"` on the handle unless written. `aria-expanded` and `aria-controls` come from `disclosure`. The block adds `:state(open)`. The handle and the panel are found at connect only.
- The panel copies `ui-popover`: its padding is `--surface-padding` minus the border, as on a card. Its ground is bench, not paper. Its properties are the eight `--block-trigger-panel-*`, `-gap` (`--margin`) included.
- Placement uses no fallbacks; the place picks the side. Top places: below the handle; bottom places: above it; `left` and `right`: beside it, running down (`span-bottom`). Corners run away from the side edge; `top` and `bottom` run to the right (`span-right`), since `span-all` is refused at the floor.
- The caps are `min(12H, 100% − inset)` across the anchor's area, and `100% − gap − inset` along it. So the panel always fits, never covers the handle, and keeps one inset from the far edges; past that its content scrolls.
- Physical keywords only: the sides are written for left to right, and `dir="rtl"` was not measured.
- On open, focus goes to the first focusable inside, as in `ui-popover`. After a close, focus goes to the handle only when it was inside the panel and is now nowhere or still on the panel; a press on another focusable element keeps it.
- A modal dialog opened from the panel closes it (in all three engines). When the dialog closes, the block focuses the handle, also when the dialog's own focus return would aim at the hidden panel button. Only a dialog outside the panel was tested; one inside the panel keeps the panel open (by the spec, not measured).

## What the plan or core got wrong
- **WebKit fires no `toggle`** when `showModal()` hides an auto popover. The dismissable focus sweep closes the panel's record, but a close that waits for `toggle` never runs. The block now runs its close step when its effect finds the panel already closed. `core/popup.js`'s header does not say this; `ui-popover` likely has the same gap (not measured).
- **Firefox and WebKit fire no `toggle` either when a same-task move hides the open panel**: its record stayed open and the next Enter opened nothing. `connectedCallback` now sets the record from the live state; a test covers it, red in those two engines without the fix (Chromium fires the toggle).
- A press on the handle light-dismisses the panel before the click (probed: `:popover-open` is false at the click in all three), so `#flip` reads the record, as `ui-popover` does. A mutant that reads `:popover-open` instead stays green, because it is equivalent: the late toggle closes the record either way.

## Proof
- `node scripts/check.mjs --only block-trigger,drive`: 356 pass lines, no FAIL, in Chromium, Firefox and WebKit. WebKit's mouse lines passed. `npm run check:static` passes. The full check was not run.
- New tests, all driven by `drive`: the eight places at 10, 14 and 22px (inside the viewport, one `--margin` away on the expected side, lined up with the expected handle edge, at most 12H wide and as wide as the room when that is less, an edge and no shadow); click, Escape, a second click, a press outside; the modal dialog; a `ui-select`'s Escape; a drag that closes the panel before the release.
- Red once each, in all three engines: the area of one place, the 12H cap, a shadow, the gap, `popover="manual"`, the modal return, `escape: true`, the drag's close, the refocus, the focus on open; the move fix in Firefox and WebKit. Only the equivalent "flip" mutant stayed green.
