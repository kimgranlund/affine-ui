# L-341: ui-list follow in the nearest scrolling box (D164)

Status: result. Built 2026-12-11. Scope: `kit/components/list/`, `kit/test/list.test.js`.

## Built
- `follow` follows a box: the list itself when it scrolls (horizontal, or content already past its room, or a set `max-block-size`), else the nearest ancestor with `overflow-y` auto or scroll, else `document.scrollingElement`. Resolved at each look; a change of box takes the new box's scroll as the starting point (the reader's left-the-end verdict is kept) and moves the scroll listener (the document's for the page).
- The guards are L-332's, now on that box: a move of the scroll the list did not make sets pinned by whether it is within 2px of the end it last saw; focus inside stops it; writes are `behavior: 'instant'`; decided in `fit`'s neutral step. A list that scrolls itself behaves exactly as before (L-332's tests unchanged and green).
- Manifest: the `follow` note, the `following` state and the behaviour line say which box is followed.

## The list's end, and a sticky footer
The list writes the box's scroll end (`scrollHeight`), not a scroll-into-view of its last child, so it does not read `scroll-padding-block-end`. A footer that sits in the flow after the list (sticky, as the chat's dock) leaves the last child above it at the box's end, with or without scroll-padding (tested with it set, 120px). A footer that overlays the box's bottom (fixed) needs room in the box (`padding-block-end` on the page or box); scroll-padding cannot add scroll range. Tested with a fixed dock and 120px of body padding.

## Two lists in one box
Each decides alone from the one scroll: a reader's scroll away stops both, a scroll back starts both. Focus inside one stops only that one, and the other, still following, scrolls the shared box, so the focused list's content moves. Held by a test.

## Picks, not confirmed
- A vertical list counts as "scrolling itself" only when it overflows now or has a `max-block-size`. A list whose height comes only from a flex or grid parent, and is not yet overflowing, follows the ancestor until it overflows; if the ancestor also scrolls it is scrolled to its end meanwhile.
- A horizontal list always follows itself (never an ancestor).
- Ancestor choice is by `overflow-y` auto/scroll/overlay, not by whether it overflows now; `hidden` and `clip` ancestors are skipped.
- A resize of the page or box alone (no content change) is not a trigger.

## Mutations (snapshot copy, `check.mjs --only list`; each exit 1)
| Mutation | Red, all three engines |
|---|---|
| `look()` never updates `pinned` | the L-332 scroll-up and one-frame tests, and the new page, one-frame, ancestor and two-lists tests (six in WebKit) |
| focus guard `!inside()` dropped from the write | L-332's focus test and the new page focus test, chromium, firefox, webkit |
| `behavior: 'instant'` dropped | L-332's smooth test and the new page test (it sets smooth), chromium, firefox, webkit |
| box always the list itself | the page, page one-frame, sticky dock, ancestor and two-lists tests, in chromium and firefox; five of them in WebKit |

## Check
`node scripts/stack.mjs test L-341 --only list,pages` green: 860 passes, one full run, WebKit run (no skip line).
