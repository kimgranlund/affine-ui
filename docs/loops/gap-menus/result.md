# gap-menus: result

The lane fixes five faults about lists and menus that `docs/STATE.md` lists under "Known gaps". It works from `loop/next` at aebdccc7.

Two runners produced the evidence:

- **[one-engine]**: a scratch Playwright runner. It loads `kit/test/index.html?only=<files>` in one engine, with trusted input like `check`'s `drive`. It produced every red result and every per-engine green result below.
- **[check]**: `node scripts/check.mjs --only` and `node scripts/touched.mjs`. They produced the final green results, given at the end.

## 1. A submenu's chevron points to the side its submenu is drawn on

**The gap.** The record for L-044 to L-049 says: "A submenu flipped to the end side keeps its chevron pointing to the start."

**The test.** It is in `kit/test/menu.test.js`, named "ui-menu: ltr|rtl: a submenu's chevron points to the side its submenu is drawn on, …":

- It reads the direction from the screen: the bounding box of the caret's path is set against its svg's box.
- It checks both directions, in three places: mid-page, at the end edge, and at the bottom corner of the end edge.
- With the submenu closed, the chevron points to the default side.
- Open, the chevron points where the submenu is drawn.
- After the submenu closes again, the chevron points to the default side.
- Last, the submenu is open while the trigger moves to the end edge and a `resize` fires.

**Red.** In Chromium [one-engine], the case "at the end edge" failed in both directions: `expected ["left","left"], got ["left","right"]` under ltr and `["right","right"]` against `["right","left"]` under rtl.

**The fix.** It is in `kit/components/menu-item/menu-item.js`:

- In the capture phase, the item hears its own submenu's `toggle`.
- It sets the submenu's box against its own and turns a chevron it made toward the side the submenu is on. To turn it, it mirrors the path on its 256 grid with an SVG `transform` attribute.
- While the submenu is open, it reads the side again through `followRoom` (`core/popup.js`).
- When the submenu closes, it removes the transform.

This adds no state, part, token or manifest word.

**Negative control.** With the `followRoom` call deleted, the case that moves the trigger while the submenu is open goes red in both directions. Chromium [one-engine].

**Green.** Chromium, Firefox and WebKit [one-engine].

## 2. The caret comes from `icon/marks.js`

**The gap.** The pilots' record says: "`ui-menu-item`'s caret lives in its own file, not `icon/marks.js`."

The brief's wording was inverted. The fault was the local copy: `marks.js` already exports the same `CARET_RIGHT`.

**The test.** It is in `kit/test/menu-item.test.js`, named "the chevron's caret comes from icon/marks.js; menu-item.js holds no copy of the path". It checks two things:

- The drawn path equals `marks.js`'s `CARET_RIGHT`.
- The source of `menu-item.js` imports `CARET_RIGHT` from `../icon/marks.js` and does not hold the path's text.

A test of the path alone passes on HEAD, so the red comes from the source assertion.

**Red.** Chromium [one-engine]: `expected [true,false], got [false,true]`.

**The fix.** `menu-item.js` imports `CARET_RIGHT` with `CHECK`. The local constant and its comment "Kept here until…" are deleted.

**Green.** Three engines [one-engine].

## 3. A listbox does not grow when its widest row is selected

**The gap.** The pilots' record says: "a listbox grows a few pixels when its widest row is selected". The record of `listbox-fix` found that no rule using tokens alone can reserve the bold width.

**The tests.** Both are in `kit/test/listbox.test.js`.

The first is "ui-listbox: selecting its widest row does not widen it (…)". It runs:

- plain, zoomed 1.5 and scaled 2;
- single and multiple mode;
- at 10, 14 and 22px.

Its fixture has a group with a label, an option with an end part, and `--option-selected-font-weight: 700`. Each case first asserts that the selected row's text really is wider, so the fixture bites.

The second is "a listbox shown after a hidden start, and one whose widest row is added or retexted, …". It covers:

- a listbox shown after starting hidden;
- a wider row appended, then selected;
- that row retexted, then unselected;
- a container narrower than the rows still capping the listbox at the container's width.

**Red.** All seven cases failed in Chromium [one-engine]. For example: `10px: … expected 135.094, got 143.047`, and `shown after a hidden start: … expected 189.75, got 200.891`.

**The fix.**

- `listbox.js` runs `fit()` (`core/fit.js`). Its read sets `width: max-content`, `min-width: 0`, `max-width: none`, and the option's `--_option-selected-font-weight` as the listbox's own `font-weight` (which unselected rows inherit). It measures with `lengths()`, puts those declarations back, and writes the width in px (first as the channel `--popup-content`, now its private `--_listbox-width`: see below).
- With no box, the read gives no verdict.
- It reads again on a row added, removed, retexted or hidden, on a size change and on a font load.
- Its mutations leave out the `style` attribute, which the read itself changes. A style attribute on a row, or on anything else inside the listbox, starts a read through a signal (`when`); one on the listbox itself does not.

A third test followed from review: "more than eight rows: its widest row hidden by an inline style narrows it, …".

- **Red.** With the `when` trigger deleted, it fails in Chromium [one-engine]: `the widest row hidden by a style: 248.766, with it 248.766`.
- **Green.** With the trigger, it passes.
- `listbox.css`: `width: var(--_listbox-width)`. `max-width: 100%` still caps it.

**A sentence made false, and fixed.** The rules line of `listbox.manifest.ts` ("…its width can grow by a few pixels … picked, not confirmed") now says the listbox is as wide as its widest row at the selected weight, measured, so selecting a row never widens it.

The option manifest's summary is untouched.

**The width is a private name, not a channel (the coordinator's change).** The first version wrote the width as the channel `--popup-content`. A channel is inherited, so a listbox inside a popup that writes `--popup-content` took that value until it wrote its own. That is the fault the after-merge audit found with `--pn` in `ui-otp` (PR 58).

The test is "inside an ancestor that writes --popup-content it never takes that width, before or after its own measure; a page's --listbox-width sets it". Its fixture is an ancestor with `--popup-content: 37px` and a listbox shown after a hidden start, read at once with no frame.

- **Red** on the channel version, Chromium [one-engine]: `… not the ancestor's 37px: 37`.
- **The fix.**
  - The token block declares `--_listbox-width: var(--listbox-width, max-content)` on every listbox, so no listbox inherits an ancestor's value. `width` reads it.
  - `listbox.js` writes the measured px inline as `--_listbox-width`.
  - Where a page sets `--listbox-width`, the read's verdict is `page` and the inline value is removed.
  - A change of `--listbox-width` in the listbox's own style attribute starts a read.
- **Green.** The listbox's 41 tests pass in Chromium, Firefox and WebKit [one-engine].

**A word added to the manifest.** The check requires every private name to have a public name in the manifest, so `listbox.manifest.ts` gains the property `--listbox-width` (default `max-content`, with a note), and its rules sentence names it. The orchestrator may want this public property confirmed.

**Green.** All 39 listbox tests then passed in three engines [one-engine], including the geometry tests that were already there. With the third test, 40 of 40 pass in Chromium [one-engine]. The other engines' results are in [check] below.

**Dependents.** One Chromium pass [one-engine] of `flush`, `context-menu`, `menubar`, `block-nav-menu`, `beforechange`, `conformance`, `select` and `combobox`: 862 of 864 tests pass. The two failures are the select tests that load `parse.html` with `kit.iife.js`. The check builds that bundle, and this runner does not have it.

## 4. The treegrid caret's `margin-block` in Firefox: already done

L-148 (5aed0322) removed the `margin-block` rule that the gap names. Since then, a zero-width space with `line-height: 0` places the caret.

Two tests in `kit/test/carets-line.test.js` measure where the caret is drawn:

- "the caret is centred on its row …"
- "the caret keeps its offset from the label …"

Both pass on HEAD in Firefox [one-engine]. They bite there, under two mutations of `treegrid.css`:

- **`line-height: 0` removed:** both tests go red (`10px: the caret's middle is the row's middle: expected 19, got 1`).
- **`vertical-align: top`:** both tests go red (`expected 7, got 1`).

No code changed.

## 5. The treegrid caret's hit box under rtl

The gap says the hit box "still reads the cell's own direction". That sentence describes correct behaviour, so the orchestrator should strike or reword it in `docs/STATE.md`. The caret is the cell's `::before`, laid out in the cell's own direction, so the hit box must read that direction too. The zoom fault below is a separate finding.

A probe clicked the drawn caret for every mix of a `dir` on the table, the row and the cell. Every click opened its row, in all three engines. That part was already done.

The probe also found a real fault: the hit box added computed lengths, in CSS pixels, to a screen rect. Under an ancestor `zoom` or `transform` the hit box was off, the case L-213 describes in `.claude/rules/measured-states.md`.

**The test.** It is in `kit/test/treegrid.test.js`, named "ui-treegrid: a click on the caret as drawn opens a level 2 parent and one at its mirror place does not, …". It runs plain, zoomed 1.5 and scaled 2, each with five direction mixes.

**Red.** Chromium [one-engine]: the plain case passed. Zoomed and scaled failed, the first time at `ltr: a click on the caret as drawn opens it: expected "kit core", got "kit"`.

**The fix.** It is in `treegrid.js`, `#caret`. It scales the caret's computed width, margins, padding and border by the ratio of the cell's rect to its border box from `lengths()`.

**Green.** Three engines [one-engine].

## Final runs [check], after the private-name change

- **`npm run build`** exited 0.
- **`npm run check:static`** exited 0. Its last line: `all checks passed`.
- **The first `node scripts/check.mjs --only listbox`** exited 1. Its only failures were the line `<ui-listbox> examples keep their boxes before and after the script`, in three engines. "Many may be selected, with a disabled option" and "Options in groups, each named by a visible label" grow by 1.6 to 2.1px at upgrade. That is the measured width, which no selector can reserve. These were not predicted: the earlier `--only` run was stopped before that line ran.
- **The fix.** Those two examples, block and hug, are listed in `MOVES` of `kit/test/preupgrade/listbox.js`, with their reason.
- **The second `node scripts/check.mjs --only listbox`** exited 0, with no FAIL or skip line. Port 4180 was free.
- **`touched.mjs loop/next`** would choose the full check, because of the lane's untracked `node_modules` symlink, so it was not run. Without that path its names are `listbox,menu-item,menu,treegrid`.
- **Earlier [check] results:** an `--only listbox,menu-item,menu,treegrid,carets-line` run passed every suite line in three engines before the coordinator stopped it (exit 144).

## The coordinator's two questions

**1. The jump at upgrade.** Two examples with nothing selected now widen by 1.6 to 2.1px at 14px when the script arrives: 86.7 to 88.3px and 94.1 to 96.2px, and their hug boxes 119.8 to 121.5px and 127.3 to 129.3px. Before this lane they did not.

The script writes the rows' width at the selected weight, which no rule can know before the script runs. The only stand-in that gives the same box is to draw every row at that weight before upgrade (`ui-listbox:not(:defined) ui-option { font-weight: … }`). The check refuses each way of writing that weight:

- `var(--_option-selected-font-weight)` is ui-option's private name, and a rule reads only its own block's private names and the channels.
- A literal `500` is a look literal (`font-weight` is in the check's `lookProps`).
- A private name of the listbox's own needs another public name, `--listbox-…-font-weight`, which would not follow a page's `--option-selected-font-weight` anyway.
- It would also flash every row bold until upgrade, a change of look the before-the-script rule does not allow for.

"No width rule until defined" does not help either: the box before upgrade is the rows' regular `max-content` either way.

So the box cannot match within the rules. The user's pick, 2026-12-21: keep the reserve, with the two examples listed in `MOVES` with their reason.

**2. The public name.** The user's pick, 2026-12-21: keep `--listbox-width`. The alternative of a non-inherited registered channel is dropped.

## Left

- **A stale listbox width.** The listbox can be left at a stale width after a change outside it that alters only the widths of its rows: an ancestor's class that changes `letter-spacing`, or the selected weight. Nothing inside the listbox changes and its height stays the same, so nothing starts a read. Until the next trigger, the rows can then clip (`overflow-x: hidden`) instead of widening the box. The alternative is the reserve as a capped `min-width` over `width: max-content`, which leaves slack instead of a clip. It was not taken, because a flex item could then no longer shrink below the reserve.
- The keys of a flipped submenu are still the default side's: Right opens it under ltr and Left under rtl, whichever side the room drew it on. That was not in this lane's items.
