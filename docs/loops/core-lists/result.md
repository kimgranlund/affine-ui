# core-lists: result

Lane L4 of `docs/loops/parity/plan.md`. Each file's header documents its whole surface; in short:

- `kit/core/roving.js` `roving(root, { items, orientation='vertical'|'horizontal'|'both', wrap=false, page=10, ends=true, mode='focus'|'active', active?: {get, set?}, disabled?, onMove? }) → cleanup`. Focus mode owns the items' tabindex (one enabled item at 0: `active.get()`, else the item last focused, else the first enabled); active mode needs `active.set`, writes no tabindex and acts only on keys whose target is root. Skips disabled items, Home and End, Page keys by `page` enabled items (0 turns them off), Left and Right logical under a computed `direction: rtl`. Ignores Alt, Ctrl, Meta and prevented keys; prevents every key it handles, even with nowhere to go; no `onMove` when nothing moved. The tab stop is an effect plus a MutationObserver (children, `disabled`, `aria-disabled`, `hidden`).
- `gridNav(root, { rows, wrap=false, page=10, onMove? }) → cleanup`: focus mode only. Arrows (logical in RTL), Up and Down clamp the column to a shorter row, Home and End in a row, Ctrl+Home and Ctrl+End, Page by rows. `wrap` crosses row ends only.
- `kit/core/typeahead.js` `typeahead(root, { items, onMatch, current?, label?, disabled?, timeout=500 }) → cleanup`: the select's rule. It matches from the first item, and the same character again steps from `current()` (default: the focused item), round to the first. Space joins only a live string, and is then prevented and stopped, so an item's `press()` never sees it. Listens in the capture phase on root. The string is cleared by the timeout, by focus leaving root, and by cleanup.
- `ui-radio-group` now mounts `roving` (focus mode, `both`, wrap, `page: 0`, `ends: false`, `active.get` = the checked radio, `onMove` = the old `#navigating` click). Its own MutationObserver, children signal and keydown handler are gone. `radio.js` is unchanged.

## Proofs (`node scripts/check.mjs --only roving,typeahead,radio-group,beforechange`, three engines)
- 1087 pass. The only FAILs are `jig/dist/jig.html is current` and `demo/dist/demo.html is current` (no build in a lane). `npm run check:static`: 184 pass, the same two FAILs.
- roving: 6 tests (focus, vertical, disabled, ends, cleanup; wrap and click; horizontal and RTL; both and Page; active mode; items added, removed and disabled). gridNav: 2. typeahead: 4 (prefix and disabled; the same character; Space; the 500 ms default, focus leaving, cleanup).
- Radio group: `radio-group.test.js` and every radio row of `beforechange/radio.js` (39 lines per engine) pass, both unedited.
- Before-and-after log: before the edit, a recorder test ran a real click on Free, Space on Org, then ArrowDown, Right, Up and Left. It logged keydown, keyup, click, focusin, beforechange (reason:source), input and change, plus value, focus and tabindexes after each gesture. Chromium, Firefox and WebKit gave the same 46 entries, for example `keydown:org:ArrowDown, focusin:free, click:free, beforechange:group:list-navigation:keyboard, input, change, keyup:free:ArrowDown, value=free tabs=0,-1,-1`. That log is now `BEFORE` in `roving.test.js`, and the moved group matches it in all three engines.
- Red once each, then restored by copy and confirmed with `cmp`: wrap ignored ("Down past the last wraps to the first: expected 0, got 2", and the radio log), RTL flip off ("Left is forward in RTL: expected 1, got 0"), typeahead same-character step dropped ("bb: … expected "Blueberry", got "Banana""). Each was red in all three engines.

## Where the plan stands
- L4's contract is built as written, plus `ends` and `page: 0`. The radio needs both to keep its Home, End and Page keys unhandled, as before.
- Behaviour changes in the radio group that the log does not cover:
  - arrows with Alt, Ctrl or Meta, or already prevented, no longer move;
  - in a disabled group the arrows do nothing (before, they moved focus and dispatched a click, which was then refused);
  - from a focused disabled radio, an arrow now steps from its position;
  - a group of one radio no longer clicks itself;
  - under RTL, Left and Right are swapped (STATE says the radio was not mirrored).

## Not covered
- `gridNav` has no disabled cells and no active mode. No component uses `gridNav` or `typeahead` yet, and the select keeps its own (two typeaheads, the plan's recorded gap).
- The tab-stop observer is unknown to `settled`, so tests wait with `soon()`. No touch, no screen reader, and no full `npm run check` (not allowed in a lane).
