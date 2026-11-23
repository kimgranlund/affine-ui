# core-popup: result (lane L3)

**Look-up** (MDN browser-compat-data 8.1.10, read 2026-11-22; Chrome / Firefox / Safari, the floor is 129 / 147 / 26):

| Feature | First version | Inside the floor |
|---|---|---|
| `anchor-name` and `position-anchor` (any element, set from script) | 125 / 147 / 26 | yes. BCD has no row for "set from script". Its `position_after_layout` row (144 / no / 27) covers anchors under a transform or zoom |
| `position-anchor` initial value | `none` from 144 / 147 / 27, `normal` from 151 / 151 / 27 | the kit always writes a name, so no initial value is read. Never write `none` |
| `anchor-scope` | 131 / 147 / 26 | no |
| `showPopover({ source })` and its implicit anchor | 137 (partly 133) / 144 / 26, implicit 133 / 147 / 26 | no |
| `popover="hint"` | 151 / 153 / 27.3 | no |
| `position-visibility` | 125 / 147 / 26.2 | no |
| `anchor-size()` | 125 / 147 / 26; in inset or margin 132 | yes in sizes, no in inset or margin |
| `position-try-fallbacks: flip-block` | 128 / 147 / 26 | yes (`flip-x` and `flip-y` 144 / 147 / 26.2: no) |
| `position-try-order` | 125 / 148 / 26 | no |
| `position-area` single `top`/`bottom` (and logical) keywords | partial below 144 / 148 | the bug note: a single keyword, or one with `span-all`, lets the box overflow the viewport. Two keywords such as `bottom span-right` are inside |
| `position-area` turns `margin: auto` and `inset: auto` into 0 | 143 / 148 / 26.2 | no. Write explicit insets and margins |

The floor holds a design for a trigger that is not the popup's parent: a unique name set from script, on a popover in the top layer. **Correction to the plan and to STATE:** keeping to physical keywords does not avoid the bug at the floor. Two keywords do.

**Surface** (the header of `kit/core/popup.js`): `anchorPopup(popup, anchor) → release`. An anchor gets one name, `--ui-anchor-<n>`, which its popups share. The name is added after the anchor's computed `anchor-name`. `release` puts the popup's inline `position-anchor` back. It puts the anchor's inline `anchor-name` back when no popup uses the anchor any more. It never writes `none`, and a second call does nothing. Anchoring a popup again moves it. `showPopup` and `hidePopup` resolve at the next `toggle`. They resolve at once when the popup is already in that state, or when a show is cancelled. A show and a hide in one task share one coalesced `toggle`. They reject with the browser's error, for example when the popup is not in a document. `onToggle(popup, (open, event)) → off`. None of them adds a scroll or resize listener, a frame or an observer.

**What a popup's CSS must carry:** `position-area: bottom span-right`; `position-try-fallbacks: flip-block`, which also mirrors the margins; `inset: 0; margin: 0; margin-top: <gap token>`; `width: max-content`; `max-height` and `max-width` as lengths from tokens. A cap of `calc(100% - gap)` never overflows, so it never flips. I tested this. The plan's "a cap set by the area" is therefore wrong. `min-width: anchor-size(width)` is allowed. The rule differs from `place`'s "more room above": the popup flips only when it does not fit below and does fit above.

**Proofs** (`kit/test/popup-anchor.test.js`): 7 tests, 21 lines, which pass in Chromium, Firefox and WebKit. Under the button at F = 10, 14 and 22. The gap is the probed `--margin`: 1, 5 and 13. The flip above, with the gap mirrored, and back with no script. A `100% - gap` cap stays below. Following a scroll in a box. A spy on `addEventListener` sees no listener added. Two popups, each under its own anchor. Release: the author's inline name and a stylesheet name are kept, a shared anchor is released in either order, and a re-anchored popup is handled. Show and hide resolve after `toggle`: already open, cancelled, coalesced, disconnected. `onToggle` hears a trusted outside press and Escape. Chromium delivers that `toggle` more than two frames late.

Red once each, then restored, in all three engines: Flip removed: "above: its bottom is the anchor's top less the gap". Author name not kept: "inline author name kept". Resolving before `toggle`: "show resolves after its toggle".

`npm run check:static` exits 0, and so does `node scripts/check.mjs --only popup-anchor`.

**Not covered:** The engines that ran (Playwright's current ones) are far past the floor, so no line proves floor behaviour. Only the table does. Not tested: right to left (the CSS would need `bottom span-left`), an anchor under a transform or zoom, and an anchor inside a container whose `overflow` clips it. A `popover="auto"` closes on a press on its own trigger, because at the floor there is no invoker link. Each component has to handle that. No component uses this file yet. The select still uses `place`.
