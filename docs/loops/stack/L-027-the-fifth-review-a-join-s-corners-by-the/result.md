# L-027: result

Status: record.

The fifth review's regression (a joined control with its own `dir` got its round corners on the join's inner side) and three tests that could not fail. Each item has a test that was red first in Chromium, Firefox and WebKit, or a mutation of the line it guards that turns it red in all three. The probes and screenshots are in the session's scratchpad (Q20).

## 1. A join's corners and joint by the join's direction

- **Cause.** L-025 moved button, input, number and select onto logical corner longhands (`border-start-start-radius` and the rest). A logical property resolves against the element's own writing mode and direction. So a child with its own `dir` placed `--radius-start` on its own start side, not the join's. The joint rule `border-inline-end-width: 0` in `join.css` is older than L-025 and had the same cause: such a child dropped its outer border and kept the joint's, doubling it.
- **Fix.** Nothing on a child is logical any more, and the join's `:dir()` decides.
  - The four controls read the two channels on physical corners: `border-radius: start end end start`, so `--radius-start` is a child's two left corners and `--radius-end` its two right ones.
  - `join.css` has four rules that each set one channel: left to right, the first drawn child takes `--radius-start` and the last `--radius-end`; right to left, the reverse. A single child gets both.
  - The joint drops `border-right-width` under `ui-join:dir(ltr)` and `border-left-width` under `ui-join:dir(rtl)`.
  - `:dir()` follows the `dir` attribute on the join or an ancestor, and `dir="auto"`. It ran in the three current engines; the versions it needs (Chrome 120, Firefox 49, Safari 16.4) are from memory, under the floor if right.
- **Undrawn by nature.** "Drawn" in every join selector is now the patterns' set, the one the dialog, drawer and empty use since L-014 and L-017: `:not(style, template, script, link, meta, datalist, [hidden], [data-kit-live], [popover], dialog)`. A style, a datalist, and a `ui-menu` or `ui-tooltip` (each sets `popover` on itself) are never the first or last drawn child. The channels and the joint rule are not set on such a child either: an open menu between two buttons used to lose its right border, and a button inside it lost its corners.
- **`dir="auto"`, driven.** In an ltr join, an empty `ui-input dir="auto"` is `:dir(ltr)`. With a Hebrew value set by `setValue` (not typed) it is `:dir(rtl)` with computed `direction: rtl` in all three engines. Its text moves to the right; its corners and joint stay the join's (`[8,0,0,8]`, right border 0).
- **Manifest, header.** The join manifest's effect sentence and its first `behaviour` sentence now say this. A second sentence says a direction set by a style alone is not seen. `join.css`'s header says the same.
- **Red, then green.** Five new tests in `kit/test/join.test.js`.
  - Four were red in all three engines before the fix. Each value is `[tl, tr, br, bl, left border, right border]`.
    - A child with `dir="rtl"` in an ltr join: an input, number, select or button, first and last, a middle button, and a child with `style="direction:rtl"`. Before: `[0,8,8,0,0,1]` for a first child, so the round corners and the dropped border were on the inner side.
    - Under the join's own `dir="rtl"`, or an ancestor's, with `dir="ltr"` children, and a single child. Before: `[8,0,0,8,1,0]` for the first child, which sits on the right.
    - `dir="auto"` with a Hebrew value set. Before: `[0,8,8,0,0,1]`.
    - A style first and last, a template between, a script first, a `ui-menu` last, and a `ui-tooltip` last in an rtl join. Before: `[[0,0,0,0,1,0],[0,0,0,0,1,0]]`, both square. A trailing datalist was added to it after the set was widened; it passes, and was not run red.
  - The fifth: a popover or a hidden child in the middle. With the old subjects put back (`ui-join > *` and the joint's `:has()` without the drawn test) it is red in three engines: `got [[8,8,8,8],1,0,[0,0,0,0]]`, the open menu without its right border and the button in it square.
  - All five are green after, with the earlier join tests: hidden first, last and middle children, a single child, rtl on an ancestor, and a small button in a joined input.

## 2. The outside submit button as the far form's default button

- **Test.** "ui-button: Enter in a field of the far form submits it with the outside ui-button type="submit" form="x" as the submitter, as a native button form="x" does" (`kit/test/button.test.js`). A trusted Enter is pressed in three forms, each with two text fields, so Enter submits only through a default button:
  - a native input, with a native `<button form>` outside its form;
  - a native input, with an outside `ui-button`;
  - a `ui-input`, with an outside `ui-button`.

  Each form's submitter must be its own outside button (the `ui-button`'s part), with `act=save` in the data.
- **Red, then green.** With `this.#own()` removed from the type effect (`kit/components/button/button.js:66`), it is red in three engines: `got [null,null]`. Nothing submits, because the part has no `form` until something syncs it. It is green with the line. The red was taken before the submitter comparison was tightened from a tag name to the expected element; with no submit event at all it reads the same.

## 3. Each entry of the click filter

- **Test.** "ui-checkbox: a trusted click on each kind of interactive element inside does not toggle; on a plain span or contenteditable="false" it does" (`kit/test/checkbox.test.js`). It has eleven checkboxes, each holding one element, and clicks each with a trusted click:
  - nine are matched by one `OWN_CLICK` entry only: `a[href]`, an `area[href]` on an image map, a native button, an input, a `select size="2"` (no native picker), a textarea, a `summary`, a `span tabindex="-1"` and a `span contenteditable`;
  - two must toggle: a plain span and a `span contenteditable="false"`.
- **Red, then green.** Each entry dropped from `OWN_CLICK` in turn is nine runs, and each was red in three engines, 27 FAIL lines. In each run exactly the dropped entry's checkbox read `true`, and the plain span and the `contenteditable="false"` span read `true` as wanted. Green with the full list.

## 4. A composite inside a closed dialog or details

- **Cause.** When nothing can take focus, the first enabled item, which may be `display: none` itself, holds the stop. Opening the dialog or details changes nothing under the root, so nothing re-ran the choice, and Tab skipped the group.
- **Fix** (`kit/core/roving.js`). In focus mode `roving` also observes its root with a ResizeObserver. When it fires, the root is drawn, and the item that holds the stop cannot take focus, the stop is chosen again. The test is one item's and the root's `checkVisibility()`, so a plain resize and a close cost nothing. With 2000 items only the open re-walks them, once, as any observed mutation does. `gridNav` is unchanged. The header now says when the rule holds.
- **Red, then green.** "roving: a composite in a closed dialog or details whose first item is display: none gives the stop to the first drawn item once opened, and Tab reaches it" (`kit/test/roving.test.js`). Two frames pass after the mount before it opens. Before the fix it was red in three engines: `dialog opened: … expected ["Item 1"], got ["Item 0"]`. After the fix it is green for the dialog and the details, by the stop and by a trusted Tab from the button before.

## Check

After the last source edit: `npm run build`, `node scripts/check.mjs --static` (398 passes, 0 FAIL, 0 skip) and `npm run check` (exit 0; 6,742 passes, Chromium 2,115, Firefox 2,114, WebKit 2,114; 0 FAIL, 0 skip). The only other lines are three `stale` ones for the site, the demo and the jig, which need republishing. 6,742 is 24 more than green-9's 6,718: eight new tests in three engines.

## Picks (not confirmed)

- **Behaviour this layer removes.** A join whose direction comes from a style alone (`direction: rtl` with no `dir` anywhere) was drawn right at green-9, through the logical corners. It is now drawn wrong. In the screenshot, in all three engines, the corners are on the inner sides, the row's outer border at the right is gone, and the joint is doubled. The fix trades it for a child's own `dir` or `direction`, which the brief names, and the manifest says to write `dir`. The other way out (logical corners, with the join swapping the channels for a child whose `:dir()` differs) keeps the reviewed fault for a child styled `direction: rtl`. It also breaks `<div style="direction:rtl"><ui-join><ui-input dir="rtl">`, which was right at green-9.
- **The channel names now mean physical sides:** `--radius-start` is a child's left corners, `--radius-end` its right ones. The names are kept because `scripts/lib.mjs` (`readsRadiusStart`) and the check's channel list read them, and `scripts/` is outside this layer's scope.
- The children's corners use the `border-radius` shorthand, one declaration in place of four longhands. The small button's own `border-radius` still wins inside a joined input.
- The undrawn set in a join is the patterns' (above); `noscript` and `input type="hidden"` are not in it, as they are not in the patterns'.
- Roving re-chooses the stop on a root resize only when the root is drawn and the stop it holds cannot take focus.

## Sentences in `docs/STATE.md` now false

1. Under "Known gaps", "After L-006 … Older, recorded by that review and not fixed: a trailing `style`, `ui-menu` or `ui-tooltip` in a join leaves the last drawn child with no end border;". Corrected: delete that clause.
2. Under "Known gaps", "L-025, picks not confirmed": "so it acts as that form's default button when Enter is pressed in one of its fields (not driven)". Corrected: drop "(not driven)" (L-027 drives it).
3. Add to "Known gaps": "A `ui-join` whose right to left comes from a style alone, with no `dir` on it or an ancestor, draws its round corners on the inner sides, drops its outer border and doubles the joint (L-027: the join's `:dir()` decides, so a child's own `dir` cannot move them)."

## Found, not changed

- A child hidden by a class or a style still counts as drawn in a join (CSS cannot tell), as before.
- A root under `display: contents` gets no ResizeObserver delivery, and an ancestor's `visibility: hidden` changes no size. Either way the stop is chosen again only at the next key, focus or observed mutation, as before.
- `kit/CLAUDE.md` is at 60 non-blank lines, so no learning was added there.

## Not verified

- Screenshots read at 720px wide, 2x, in Chromium, Firefox and WebKit (scratchpad, Q20), taken after the last edit to `join.css`. They show nine joins, among them an open `ui-menu` between two buttons, which kept one border at the joint and its own four borders and corners (the page lacked `menu-item.css` and opened the menu by `showPopover()`, so it sat unanchored at the top left with large marks). The others: an rtl child in an ltr join; an rtl select and button after a number; an rtl join with an ltr input; an rtl ancestor with a number, a select and a button; `dir="auto"` with Hebrew; a style first and a menu last; a hidden first child with a single input; and the style-only rtl row. Every row but the last has round corners only at the row's outer ends and one border at each joint, alike in the three engines. The last row is the limit above.
- A `ui-tooltip` in the middle of a join was not tried.
- The cost of the roving re-choice at 2000 items was reasoned, not measured.
- Screen readers, real Safari and touch were not used.
