# L-012 result: the review's four regressions in L-006

Status: record.

The user's words, as for L-006: "no negative margins kit-wide". The reviewer failed L-006 (0f0b7c1) on four regressions; each is fixed here, with no negative margin and no length literal, and each fix is proven by a test that failed first in Chromium, Firefox and WebKit.

## 1. A submenu near the viewport's bottom

- **Fault.** With anchor() insets and no `position-area`, a submenu with less room below its item than its height ran off the screen (viewport 1000 × 620, trigger at top 440px, 14px text, six items: 505..695).
- **Fix** (`kit/components/menu/menu.css`). A position-try option `@position-try --ui-menu-slide { top: auto; bottom: 0; }`, and the submenu's fallbacks `flip-inline, --ui-menu-slide, --ui-menu-slide flip-inline`. Mid-page nothing changes; near the bottom it ends at the viewport's bottom (430..620, as before L-006); at the bottom right corner it also moves to the start side (820..900 by 430..620). `flip-inline` alone could not do the corner: with the slide written as `bottom: 0` in the base, both the base and the flip overflowed in the block axis and neither was taken.
- **Manifest.** The `side` value note for `end` says it slides up.
- **Proof.** New test in `kit/test/menu.test.js`, "a submenu near the viewport's bottom slides up…": mid-page, near the bottom, and at the bottom right corner. Red on the L-006 stylesheet, in all three engines: "near the bottom: open on the end side, every row on screen: expected [true,"end",true], got [true,"end",false]". Green after.

## 2. The surfaces' spacing counted undrawn children

- **Fault.** In `ui-card`, `dialog.dialog`, `dialog.drawer` and `div.empty`, a `<style>`, `<template>`, `<script>`, `<link>`, `<meta>` or the live region gave the next child the gap: a heading after a leading `<style>` sat one gap down.
- **Fix.** The set of children that neither take nor give the gap is now `style, template, script, link, meta, [hidden], [data-kit-live], [popover], dialog`, on both sides of the sibling rule and in the empty pattern's heading rule. A description takes none when nothing drawn sits between it and the heading: `[data-part="heading"]:not([hidden]) ~ [data-part="description"]:not(<sel> > [data-part="heading"] ~ :not(<undrawn>) ~ *)`, so an undrawn element between them no longer gives it the gap either.
- **Not changed, by the brief:** bare text and a `display: contents` wrapper (Q21); a child a class hides still counts, since CSS cannot tell it is not drawn. The four stylesheets' comments say both.
- **Manifest.** `dialog.manifest.ts`, `--pattern-dialog-gap`: "the description is pulled up to the heading" became "a description right under the heading takes none". "The body: anything" is left as it is.
- **Proof.** New test in `kit/test/pattern-dialog.test.js` (it loads the drawer's and the empty's CSS too): the four surfaces with and without nine undrawn elements at the start, around the heading and the description, and at the end; every drawn child must sit at the same offset and each surface be as tall. Red on the L-006 stylesheets, in all three engines, e.g. Chromium: expected `["ui-card.",212.53125,33.265625,…]`, got `["ui-card.",239.265625,40,…]`, and every empty, dialog and drawer 20px lower (50 against 30). Green after.

## 3. The join's last child

- **Fault.** `:last-child` is last in the tree: `<ui-join><ui-input aria-label="Search"></ui-input><ui-button hidden>Clear</ui-button></ui-join>` left the input with no end border and square end corners.
- **Fix** (`kit/components/join/join.css`). The end corners go to `:not([hidden]):not(:has(~ :not([hidden])))`, the last drawn child, and only a child with a drawn child after it drops its end border (`:has(~ :not([hidden]))`).
- **Manifest.** The form-control `does` says "the last drawn"; `behaviour` now says a child hidden by a class or a style still counts.
- **Proof.** New test in `kit/test/join.test.js`. Red in all three engines: "an input with a hidden button after it: its end border and both corners round: expected [1,8,8], got [0,0,8]". Green after, with a hidden third child and the button shown again.

## 4. The button's icon-side mark went stale

- **Fault.** The ResizeObserver watched the button alone, so a style that took a child out of the row with no change to the button's size (a set width) was never seen; the old test passed only because the element's first ResizeObserver delivery was still pending.
- **Fix** (`kit/components/button/button.js`). The observer also watches each element child of the button but the submit part, kept in a set: a child-list change on the button unobserves the removed and observes the new, and the teardown disconnects it. The mark is still written a frame after the delivery. White space in a text node is now what HTML collapses (`[^ \t\n\r\f]`), so a non-breaking space, and any other drawn space, is content. The header and the inline comments now say what the code does.
- **Test** (`kit/test/button.test.js`). It waits two frames after mount and then 400 ms before each style change. It hides the label by an ancestor's class as a visually hidden box (absolute, 1px, clipped, as the App Shell rail does), by an ancestor's class with `display: none`, and by a rule on the button's `aria-busy`. It writes a non-breaking space before the icon, and it appends a label after mount and hides it by an ancestor's class.
- **Proof, red in all three engines:**
  - On the L-006 code: "the label placed out of flow by an ancestor's class: the icon is at both edges (marked a frame after the resize): expected [true,true], got [true,false]".
  - With `watch()` dropped from the child-list path: "the appended label not displayed by an ancestor's class: watched since it was added, the icon is at both edges: expected [true,true], got [true,false]".
  - With `/\S/` put back: "a non-breaking space before the icon is content, not white space: the start holds text: expected [false,false], got [true,false]".
  - Green after.
- **The test's fixture changed.** L-006's test took the label out with a bare `position: absolute`. Under the new timing that case is still stale: a flex item made absolute at its own size, in a button whose width is set, resizes neither the button nor the child, so no observer fires. The test now uses the visually hidden box the shell uses, and the limit is stated in the button's manifest (`behaviour`) and in `button.js`.
- **The shell page.** `demo/shell.html` across the dock width (1400, 600, 1400, 600px), in three engines: the rail's buttons mark `11` and docked `10`, with no page error and no ResizeObserver loop error.
- **The reviewer's probe.** `p-button.mjs`, rerun on this tree: `anc-label-fix` and `attr-busy-fix` now `11`, `nbsp` `00`, in all three engines.

## `kit/CLAUDE.md`

Added under Author, as the brief asked: "**Observers in tests.** When a test waits for an observer to re-mark after a style change, let the element's first ResizeObserver delivery pass first (two frames after mount), because that delivery re-marks by itself and hides a missing trigger." The file was at its 60 non-blank lines, so the "Dates." and "Accessibility." lines were merged into one, "Accessibility and dates.", with no word changed.

## Picks, not confirmed by the user

1. The submenu's slide is a named position-try option, `--ui-menu-slide`: a global name, prefixed with the tag.
2. Text that is not collapsible white space counts as content: not only U+00A0 but every other Unicode space (U+2003 …), since each is drawn.
3. The join's end border and end corners follow the last drawn child; its start corners still go to `:first-child` (below).
4. The undrawn set for the surfaces is the brief's list. `noscript` is not in it.

## Seen

Screenshots at 1000 × 620, in Chromium and WebKit, of a menu at the bottom right, a join with a hidden last button, a join with a hidden third child, and a card with a `<style>` first and a hidden `div` between heading and description. What they showed:
- The submenu sits to the left of its menu, its last row, Telegram, at the viewport's bottom.
- Both joins have a round end and an end border: the first a full input; the second, input and Add, with one border at the joint.
- The card's heading sits at the padding and the description right under it.

They are in the session's scratchpad, which a reboot clears.

## Found, not changed

- **The join's start corners.** `ui-join > :first-child` has the mirror fault: a hidden first child leaves the next one with square start corners and its start border. It is older than L-006, and the brief did not ask for it.
- **A submenu taller than the viewport.** It fits no fallback, so the base place stands. Not measured.
- **A child placed out of flow at its own size** in a button of set width is not re-marked until the next change (above).
- **The surfaces.** Bare text, a `display: contents` wrapper and a child a class hides are as L-006 left them (Q21).

## Check

Counted from the run's own log, after the last source edit (only this file's figures were written after it):

- `npm run build`: exit 0.
- `node scripts/check.mjs --static`: "all checks passed".
- `npm run check`: exit 0, "all checks passed".
  - 6,616 `pass` lines, 0 FAIL, 0 skip: Chromium 2,077, Firefox 2,076, WebKit 2,076.
  - 3 `stale`: the site, the demo and the jig against their published hashes.
- After these figures were written, `node scripts/check.mjs --static` was run again.

## Not verified

- Nothing was looked at by eye in Firefox. The screenshots are Chromium's and WebKit's.
- A real pointer over the App Shell rail.
- A submenu under `dir="rtl"`, and one taller than the viewport.
- The engine floor for `@position-try` with a custom name and for `:has()` with a sibling combinator (Chrome 129, Firefox 147, Safari 26 by D32): only the current engines ran.
