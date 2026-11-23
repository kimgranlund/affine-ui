# views: result of the disclosure-views siblings

Lane F3 of `docs/loops/parity/plan.md`, siblings, 2026-11-23. Built: `ui-accordion`, then `ui-tabs` with `ui-tab` and `ui-tab-panel`. **Not built: `ui-carousel`.** None of its files or registry lines exist. Its lane must first settle how a swipe on a scroll-snap part proposes a value, and scrolls back on a refusal, with stable scroll timing in three engines. Green: `npm run build`, `npm run check:static` and `node scripts/check.mjs --only accordion,tabs,tab,tab-panel,disclosure,beforechange,conformance` (1854 pass, 0 FAIL, three engines). The full check was not run.

## ui-accordion
- Members are its direct `ui-disclosure` children. Unless `multiple`, opening one closes the others by removing their `open` attribute, which fires nothing. Through the change path this happens after `beforechange` is approved, at the opener's `input`, which the accordion captures before it reaches the member. A property write or the attribute is caught by a MutationObserver. It reads attributes, so members not yet upgraded at connect count.
- It has no role, keys, agent or token block, and its CSS is layout only.
- Red once each in three engines: geometry, each key and pointer path, closing at `input` removed, `multiple` ignored, nested members taken, the observer and its childList branch, closing at `beforechange`, `open` read as a property (the parse case), and `[hidden]`.
- Found in review and fixed: the `multiple` effect tracked the members' `open`, so once a page reconnected it, it closed a member as soon as that member opened.

## ui-tabs, ui-tab, ui-tab-panel
- As the plan says: `value` is a change key, with `list-navigation` for the keys and `imperative` for `select` and `setValue`. Activation is automatic. `roving` runs in focus mode with `wrap`, horizontal (rtl through roving). The selected tab has a tint ground, and a `--border` line in line colour sits under the list.
- Enter and Space on a tab go through `press` as a click with `item-press`, which is how APG selects a focused tab that is not selected.
- Red once each: geometry, wrap, rtl (in roving, restored), the disabled skip, drawn only, the proposal and its reason, refusal, Enter and Space, the click, disabled mouse focus, the tick observer, the list scope, reveal (ltr and rtl), every `[hidden]` rule, the panel's tab stop and hidden write, the value getter, the name copy, `aria-selected`, the agent, the bare tab and panel, and the em fallback frame.

## Picks beyond the plan (picked, not confirmed)
- `value` reads the selected tab: the drawn, enabled tab with that value, else the first drawn, enabled one. A write is kept, so a tab added later with that value is selected. Removing, hiding or disabling the selected tab moves the selection silently.
- A panel belongs to the tab with its `value`, and both props are `required`. The panel is a tab stop (APG), so `tabStops: 2`.
- **Conflict with the pilot.** `ui-tabs` has no role and carries the author's `aria-label`, which it copies onto the `role="tablist"` list. The agent reads the name from the element, and a `needs-name` rule enforces it. The pilot's review moved the disclosure to `role="group"` because ARIA does not name a generic, and this pick was not reconciled with that.
- `ui-tabs` takes `disabled`, because the conformance gate sets it on the mount root of `ui-tab`'s rows. After a refused key, focus stays where the key moved it, and the selection, its panel and the tab stop stay put.
- A pointer press focuses with `preventScroll` and never focuses a disabled tab. Reveal scrolls only the list, by rects, but a key move's `focus()` is the browser's own scroll. The focus ring sits inside the tab (`-2px`).
- A tab's text size is its own property. With the token files, the text around the tab gives it no size. Without them, its em fallbacks scale with that text, as D23's fallbacks do; both cases are tested. `kit/test/cases.js` STATES gains `tab: ['focus-visible']`.

## What the pilot, core or gate got wrong
- The reach lines cannot focus a second tab stop. `ui-tab-panel:state(shown)` takes a `drive` (focus a tab, press Tab) whose claim already holds, only so `--tab-panel-focus-ring` is reached.
- `beforechange.test.js` reads a refused multi-key gesture as one `beforechange` unless the row sets `refusedEvents`.
- The define-file line wants exact text, so a define file cannot say which other define files a page needs.
- The site was `stale` before this lane began. A new component also fails `site/dist/site.html is current` until `npm run build`.
- Ink on tint (the selected tab) is a contrast pair the colour manifest does not list.
- No test catches the outer tabs' panel query widened from `:scope >`, because the inner tabs element rewrites its panels' names last.
