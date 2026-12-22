# left-offset: an open list follows its offset token

The user's pick (2026-12-21, "Follow while open"): `--select-list-offset` and `--combobox-list-offset` move an open list when they change.

## What changed

- **Cause.** `side.js` read the gap once per placement (the list's computed `margin-top`), then wrote inline `margin: 0` and a `top` with the gap already added in px. A token change resized nothing, so nothing placed the list again, and the list stayed at the old distance.
- **Fix: CSS adds the gap, not the script** (no observer, no new public API). `side.js` still reads the gap to choose the side, but it no longer writes it. It writes three channels on the list:
  - `--popup-y`: the top before the offset.
  - `--popup-shift`: 1 below, -1 above, 0 above and capped.
  - `--popup-room`: the raw room on the list's side, only when the list is capped.
- `select.css` and `combobox.css` turn those channels into `top: calc(var(--popup-y, 0px) + var(--popup-shift, 0) * offset)` and a cap of `calc(var(--popup-room, 100dvh) - offset)`. A list that has not been placed yet computes what it did before. The token can be set on the element, a scope or a theme, and it holds below, above and capped.
- `side.js` now writes inline `right` and `bottom: auto` instead of `inset: auto`, and `restore()` removes the channels. `scripts/check/tokens.mjs` lists `--popup-shift` and `--popup-room` as channels.
- **Words.** No manifest said "read at open". The `--*-list-offset` notes and the placement sentences in the select and combobox manifests now say an open list follows the token. The `side.js` header and the `select.css` placement comment are corrected too. `kit/core/popup.js` is unchanged: its sentences still hold.
- **A contract change for review.** The placed `top` and the cap now come from the kit's stylesheet (`@layer kit`), where before they were inline. So a page's own unlayered `top` or `max-height` on the list now beats the placement. A grep found no reader of the old inline values in `kit/test` or `scripts/check`. It found one block rule: `block-command` sets `inset` and `max-height: none` on the embedded combobox's list. That list never goes through `side.js`, and the new `top` rule is only on `:not(:state(embedded))`.
- **Test.** One new test in `kit/test/select-popup.test.js`: "an open list follows a change of its offset token in the next frame, below, above and capped, at 10, 14 and 22px". It covers select and combobox, with the token set on the element and on its scope, at 20, 3 and 11.5px. Each value is checked one frame after it is set. The first observer delivery is let pass before the token changes. The capped case runs in a frame 200px tall and first asserts the list scrolls.

## What ran

- `npm run build`: exit 0.
- `npm run check:static`: exit 0, "all checks passed", 760 pass lines. It printed six `stale` lines: the roadmap, agent-system, site, demo and jig pages are behind their published copies, and the Runs board is 46 rows behind. The page lines are expected after a build. I did not compare against the base: the site, demo and jig embed the changed CSS, so this change may account for part of them.
- **No browser test has run** (the shared Mac is out of memory tonight; no Playwright). That is the new test and every existing placement test. Every open now takes the new path, so the placement sweep in `select-popup.test.js` and `select.test.js` (flip, rtl, zoom, pinch, filter) is the real guard, and it is unrun too. All of it runs in the morning gate.
- I could not see it red. Reasoned against the old `place()`: the uncapped lists are short, so the token change fires no ResizeObserver. The old inline `top` would keep the old gap, and every `near(gap, px)` line would fail.

## Left open

- If a token change makes the list cross its room (it fit below and no longer does), the side is chosen again only at the next cause: a resize of the list or the box, a scroll, or a window resize. A change of the cap resizes the list, so a capped list is placed again by the existing observer.
- `docs/STATE.md` (orchestrator): the `kit/core/popup.js` line under "Works" could add that the select and combobox lists follow their offset tokens while open.
