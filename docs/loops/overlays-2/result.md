# overlays-2: the siblings' result

Status: record. `ui-tooltip`, `ui-hover-card` and the toast recipe (F1 siblings, docs/loops/parity/plan.md), experimental, no shadow. Files: `kit/components/tooltip/`, `kit/components/hover-card/`, `kit/recipes/toast/`, `kit/core/toast.js`, `kit/test/tooltip.test.js`, `hover-card.test.js`, `recipe-toast.test.js`, registry, suite and index.html lines.

## Built
- **ui-tooltip:** the pilot's lookup, open effect and live-state sync; `popover="manual"`, role tooltip, its id appended to the trigger's `aria-describedby` after the author's (a made id `ui-tooltip-<n>` when it has none; only its own id removed); opens on pointer enter and on focus, no delay; closes when the pointer has left both and the trigger has no focus, or focus leaves while the pointer is over neither; `dismissable` with Escape on, outside and focus off; text only (`accepts: ["text"]`), takes no focus. Keymap: Tab onto the trigger, Escape.
- **ui-hover-card:** the same hover path; `popover="manual"` (an auto one would close an open ui-popover: tested); `dismissable` with all three on; focus inside holds it; Escape with focus inside returns it to the trigger without reopening it. Keymap: four rows.
- **Toast:** `section.toasts` written once; `await toast(content, { action?, timeout?, tone?, dismiss? })` → 'action' | 'dismiss' | 'timeout'; announced through `announce()`; a manual popover shown while it holds a toast, moved into the topmost open modal dialog (and back on its `close`), re-placed at each call and at each focus change; `--page-margin` from the block-end, inline-end corner.
- Proof in three engines, trusted input, opposite state first. 47 copy-and-restore mutations (no git), each red in its own test: tooltip 15, hover card 13, toast 19, geometry and 16px fallbacks included. Three are red in WebKit only: the toast's `tabindex`, and the tooltip's close when a modal elsewhere takes focus (Chromium and Firefox close it by another path). `--only tooltip,hover-card,recipe-toast,popover,conformance`: 579 pass, 0 fail. The site's `stale` line is expected: the site was rebuilt with three new entries, and republishing it is not this lane's job.
- Found and fixed: a tooltip open under a resting pointer kept its Escape layer under a modal opened elsewhere and took the modal's first Escape. It now closes when focus moves into a modal that does not hold it. The hover card already closed, through `dismissable`'s focus rule.
## Picks beyond the plan
- **The bridge** is a transparent `::before` ring, one offset wide past the border on every side, not padding: `flip-block` mirrors margins, not padding, so a one-sided bridge would sit on the wrong side when flipped. It needs `overflow: visible`, so the hover card has no height cap and does not scroll (the popover has both). The ring also keeps the popup open while the pointer is that close to it elsewhere.
- Tooltip look: paper, edge, ink as the popover; `--control-radius`; padding `--margin − --border` block and `--text-edge − --border` inline; it inherits the text size. `side` kept from the pilot, default `below`.
- Hover card: no role; the trigger's `aria-details` names it (unless the author wrote one); a11y.pattern null (the APG has none). Its look is the popover's.
- Toast: native buttons with `tabindex="0"` (a recipe's script imports no component; WebKit's Tab skips a native button without it), labelled by `action` and `dismiss` (default "Dismiss"); `tone: 'bad'` sets `data-tone="bad"` and announces assertively; Escape with focus in a toast dismisses it and is cancelled; a given timeout stands still while the pointer is over it or focus is in it; focus that was in a removed toast goes back to where it was before entering the region, else the next toast; newest last; padding `--margin − --border`, buttons `--control-height`, gap `--gutter`, a `--recipe-toast-region-bg` (transparent) in place of the popover's ground.

## Waiting for the user (the plan's register)
- Popup widths: all three are `max-content` capped at `100vw − 2·--page-margin`.
- Timing: no hover delay, open or close; no default toast timeout.
- Status colours: the toast is neutral or `data-tone="bad"` only.

## What the pilot, the core or the guides got wrong or left out
- `docs/loops/overlays/result.md` still says the tooltip takes `escape: false`; the fix result and `kit/CLAUDE.md` say a manual layer keeps Escape, which is what is built.
- `kit/recipes/CLAUDE.md` says "a recipe creates nothing: every child is by author". `toast()` creates each toast and its parts; the manifest lists them `by: "author"` because the type allows nothing else. The schema needs a `by: "script"` for a recipe with a script.
- A toast already showing when a page opens a modal by script without moving focus stays under it until the next `toast()` or focus change. `live.js` has the same shape of gap for a message written before the modal opens.
- Not driven: touch and pen, RTL placement of the two popups (physical keywords, not mirrored; the toast's logical corner is tested), a trigger inside a shadow root, screen readers. Not run: the full `npm run check`.
- The scratchpad is shared between lanes: another lane's `mutate.py` overwrote this lane's, and one call ran that lane's script against `lane-pickers`. Probes now live in a folder named for this lane.
