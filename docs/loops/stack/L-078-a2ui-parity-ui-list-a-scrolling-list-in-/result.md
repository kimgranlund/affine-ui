# L-078: result

Status: record.

`ui-list`, A2UI's List (v1.0 basic catalog: "a scrollable list of components"; `direction` vertical, the default, or horizontal; a horizontal list hides its scrollbar and caps its children's width). Built after the orchestrator widened the scope to `demo/demo.js`. Before that, the first attempt stopped on that plan defect: the demo's build bundles only `demo/demo.js`, so a component the demo shows is defined there. The same gap is in L-079, L-080, L-081 and L-085.

## Changed

- `kit/components/list/`: `list.js`, `list.define.js`, `list.css` and `list.manifest.ts`, all new.
- `kit/components/registry.ts`: a new section `a2ui`, holding `listManifest`.
- `kit/choices.ts`: a new choice `one-after-another` with the options `ui-stack`, `ui-list` and `ui-carousel`.
- `kit/test/list.test.js`, new, with seven tests. `kit/test/suite.js` lists `list`, and `kit/test/index.html` links `list.css`.
- `demo/demo.js` imports the define file, and `demo/index.html` links the CSS.
  - The demo's "Recent builds" gains a List card at the front: a horizontal list of four cards. The oldest card ("The site") is removed, as `demo/CLAUDE.md` says.
  - Displays gains a List card: a log of twelve rows in a list five control heights tall.
- `kit/test/cases.js` and `site/` are unchanged. The site's sheet comes from the manifest. The reach lines reach `at-end` through the state's own `drive`, and `focus-visible` has no case.

## Picks, not confirmed, with the A2UI property each answers

| Pick | A2UI |
|---|---|
| Tag `ui-list`, class `UIList`, base `UIElement`, kinds `group`, status `experimental` | List |
| Attribute `orientation`, values `vertical` (default) and `horizontal`. The name follows `ui-splitter` and ARIA; CSS `direction` means the writing direction. | `direction` |
| No children of its own: the author's children, never moved, wrapped or given a role; each keeps its size along the axis (`flex: none`) | `children` |
| A vertical list scrolls (`overflow-y: auto`) once its content passes `--list-max-size` (default `none`: the container sets the room) | `direction="vertical"` |
| A horizontal list scrolls sideways and hides its scrollbar (`scrollbar-width: none`, plus `::-webkit-scrollbar` for older WebKit). Each child is capped at `min(var(--shell-measure), 100%)`: the content measure, 44F, and never wider than the list. | `direction="horizontal"`, and the guide's max-width note |
| The horizontal list snaps a hand scroll near a child's start (`scroll-snap-type: x proximity`), as the arrows step | not in A2UI |
| Gaps: `--group-gap` for a column, `--row-gap` for a row, as `ui-stack`'s | not in A2UI |
| Padding `--list-ring-room`, 2px: the ring's width, so a child's focus ring at no offset is not clipped by the scroll box (the splitter's pick) | not in A2UI |
| **Role: none.** A2UI's List holds any component. A `list` role would need every child to be a `listitem`, which would write over a child's own role (a button, a heading) and cannot see the role of a kit child defined later. The cost: a tab stop with no role cannot carry a name (`aria-label` is prohibited on a generic element), so a screen reader meets an unnamed scroller and reads its content. A page that wants list semantics writes `role="list"` and its `listitem`s itself. | not in A2UI |
| A tab stop (`tabindex="0"`) only while it overflows (WCAG 2.1.1). It never writes over an author's tabindex, and removes its own when the content fits and on disconnect. | not in A2UI |
| Keys on the element itself (a key inside a child is the child's): Down and Up on a column, Right and Left on a row (mirrored right to left) scroll by one child, the next drawn child's start meeting the room's start, but never further than the room's own size. Home and End go to the ends. The scroll follows the page's `scroll-behavior`. | not in A2UI |
| States `overflow`, `at-start` and `at-end`: the keymap's proof, since a row cannot read a scroll position, and a page's hook for edge fades. They update at once after a key and also on scroll, on a resize of the list or a child, and when a child is added or removed. | not in A2UI |
| Its relation to the stack and the carousel, as two `avoid` entries on `ui-list` and the new choice `one-after-another`: `ui-stack` when the children fit, `ui-carousel` for slides one at a time with controls. The manifests of `ui-stack` and `ui-carousel` are untouched. | not in A2UI |

A2UI's `align` (v0.9's List) is not in the v1.0 guide's section and is not built. The sentences of `use`, `avoid`, `behaviour` and the choice are the builder's drafts (D53).

## Proof

- `kit/test/list.test.js` has seven tests: geometry at 10, 14 and 22px; children keep their size and their roles; the tab stop; the keys on a column; the keys on a row in ltr and rtl, including a child with its own `dir`; the states after a hand scroll and an orientation change; and `hidden`. The keymap has six rows.
- Each test was shown to fail. One `--only list` run with the guards removed together failed all seven tests in three engines, and the keymap's rtl row as well. The guards removed: `flex: none`, the children's cap, the row gap, the snap, the `[hidden]` rule, the tabindex removal, the drawn-child filter, the rtl flip and the scroll listener. Each test's own guard was not mutated alone.
- `node scripts/check.mjs --only list,pages,site` on the final tree, built first: exit 0, 729 passes, 0 FAIL, 0 skip; 98 passes in each of Chromium, Firefox and WebKit. WebKit ran; the screen was not locked. It printed three `stale` lines (the site, the demo, the Runs board), all expected.
- After that run, one example's title was renamed ("A row of cards that scrolls sideways" became "A row that scrolls sideways", since its children are not cards). Then `npm run build` exited 0, and `npm run check:static` exited 0 with 432 passes, 0 FAIL, 0 skip and the same three `stale` lines. The browser lines did not run again after the rename.
- An earlier run of the same check was red on combobox's site tables. That was L-082 in the middle of an edit, and it was gone on the next run.

## Found

- The site's fit rule (`fitWalk` in `scripts/site-check.mjs`) counts a scroll box's hidden content as too wide unless the box snaps. The first horizontal example failed it at 1280 and 2000px (about 1,130px "more than it shows"). Proximity snapping, a fair look for a row that steps by child, passes it. A list that scrolls is meant to hold more than it shows, and the rule's exemption names only snap.
- The catalog's leak line refuses any `--list-*` property name in a prop's note or an example. So the manifest's example caps itself with `max-block-size:9em`, not `--list-max-size`.
- `getComputedStyle().scrollSnapType` reads `x` for `x proximity` in all three engines.
- Screenshots are in `shots/`: the demo's two cards and the site's sheet, at 1280 and 380px, 14 and 22px, light and dark in Chromium, and once each in Firefox and WebKit.
  - The horizontal card row shows its second card cut at the edge, the cue that it scrolls.
  - The log shows four and a half rows.
  - At 380px with 22px text one card fills the row, and the page does not scroll sideways.
  - No scrollbar shows in either list: a headless engine draws overlay scrollbars, so a vertical list shows no sign it scrolls until scrolled. A fade is not built.
  - Firefox and WebKit look the same as Chromium.
- Hidden scrollbar: a mouse with a plain wheel scrolls a horizontal list only with Shift held, or by the keys.
