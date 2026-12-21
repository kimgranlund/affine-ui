# L-049: result

Status: record.

Built in the main checkout on `main`, uncommitted. The rtl menu now reaches its place by its own rule, with no fallback in use, so WebKit places a submenu inside it from where it really is. The fixtures for findings 3 and 5 are added, and the two sentences of findings 6 and 7 are corrected.

## 1. Finding 1: the rtl menu, placed without a fallback

- **Measured first.** A probe in the session's scratchpad (1000 × 700, 14px) opened a menu with its submenu, the trigger mid-page, at the start and end edges and at the bottom, under ltr and rtl, in the three engines. On the base code WebKit was wrong in four places:
  - rtl at the left edge: the submenu at x = 51.6, where 150 was due;
  - rtl at the bottom-left corner: x = 51.6, and top 630 where 613 was due;
  - rtl near the bottom mid-page: top 630 where 613 was due, so `flip-block` is wrong in WebKit too;
  - ltr near the bottom mid-page: the same 630 against 613.
- **The two rules, tried by hand.** Injecting the flush rule (`right: auto; left: 0`) and the above rule (`top: auto; bottom: anchor(top)`, margins swapped) as the menu's base rule put the submenu right in WebKit.
- **What changed.**
  - `kit/components/menu/menu.js`, in the open effect, right after `stepWidth`: under `:dir(rtl)`, for a menu that is not `end` or `point`, `#pin` reads where the fallbacks put the menu against its trigger and marks it with up to three custom states:
    - `flush`: its right edge is not the trigger's;
    - `above`: it ends above the trigger's top;
    - `slide`: it is neither below the trigger nor above it.
  - The close clears them.
  - `menu.css` gives each state the rule its fallback had: flush `right: auto; left: 0`; above `top: auto; bottom: anchor(top)`, with `margin-bottom` the offset; slide `top: auto; bottom: 0`. The `anchor()` insets stay, so the menu still follows its trigger on a scroll. The fallback list stays, for a page that resizes while the menu is open.
  - Ltr is untouched: the rule and the measure are both under `:dir(rtl)`.
- **After.** The same probe is unchanged in every ltr row in the three engines, and in every rtl row in Chromium and Firefox. In WebKit the rtl rows now equal Chromium's (left edge: submenu [150, 160, 210, 230]; bottom-left: [150, 613, 210, 683]; bottom mid: [135.6, 613, 195.6, 683]). WebKit's ltr bottom-mid row is still 630 (left as it was; Found).
- **The other openers.** A second probe, under rtl in all three engines:
  - The menubar's menu at the left edge was flush, and at the bottom-left `flush` and `above`. Its submenu sat at x = 120, level with its item, in each engine.
  - A context menu opened by Shift+F10 at the bottom-left corner was a point menu (`openAt` already measures it). It had no fallback, and the three engines agreed.
- **Tests** (`kit/test/menu.test.js`).
  - The WebKit exemption is gone: the mirrored submenu case at the end edge runs in all three engines.
  - Three new tests, absolute rather than mirrored (at the corner the ltr area slides over its trigger):
    - near the bottom: the menu one margin above its trigger, from its right edge;
    - at the bottom-left corner: the same, flush with the left edge;
    - fitting neither side: ended at the viewport's bottom.
  - In each, the submenu sits against the parent's border, its first row level with its item.
- **Red first.** On the base code (`node scripts/check.mjs --only menu`), all four were red in WebKit and green in Chromium and Firefox:

  | Case | WebKit on the base code |
  |---|---|
  | End edge | `49.61,109.61,265,335`, against the mirror `150,210,265,335` |
  | Near the bottom | first row expected 633, got 650 |
  | Bottom-left corner | first row expected 633, got 650 |
  | Fitting neither side | first row expected 230, got 376 |

- **Per axis.** With the `above` and `slide` rules deleted from `menu.css` and the flush rule kept, the three bottom tests were red in WebKit with the same numbers (650 against 633, 376 against 230). The end-edge case stayed green, as did all of them in Chromium and Firefox. The file was restored after (compared byte for byte).
- **The flush axis.** With only the `flush` rule deleted, the end-edge mirror case was red in WebKit (`49.61,109.61,265,335`, against the mirror `150,210,265,335`), and every other test stayed green. The bottom-left corner test stayed green on its inline assertion, so only the end-edge case holds the flush axis in the suite (Found).

## 2. Findings 3 and 5: fixtures

- `scripts/check.mjs`, the validator's layer fixtures, two more:
  - a component's own fault inside a private component's part (`<ui-button variant="big">` in `block-x-handle`'s glyph): `enum-value`;
  - a stray attribute on a shell (`<shell-y colour="red">`): `unknown-attribute`.
- `scripts/check.mjs`, the catalog's banned keys: the walk is now a function, `banned()`, and `keymap` is banned with the others. A new line, "kit/catalog.json holds no keymap rows, and a component's and a block's whole a11y put in it are caught (2 fixtures)", puts the whole `a11y` of a component with a keymap and of a block with one into copies of the catalog, and must find each `keymap`.
- **Red first.** Each mutation was applied, the static check run, and the file restored from the string the mutation runner read (never git; the files' hashes were compared after):

  | Mutation (the reviewer's) | What fails |
  |---|---|
  | C2: no recursion into a private component | "schema: the validator catches each fault in its fixtures" |
  | P: a shell's attributes skipped | the same line |
  | U1: a block's or shell's `a11y` passed whole in `layerCatalog` | the new keymap line |
  | X1: a component's `a11y` passed whole in `catalogFrom` | the new keymap line |

  U1 and X1 also fail "is current" and the prose-leak line.

## 3. Findings 6 and 7: sentences

- `kit/blocks/nav-menu/nav-menu.manifest.ts` `use`: "For a site's top navigation, as plain links or with sections that open panels of links: the site's bar (links only) and the demo's header." The site's bar holds plain links in `block-nav-menu` (`site/pages.mjs`), as the reviewer said.
- `kit/patterns/badge/badge.manifest.ts`, its first note: "A short status word or a number beside a name; on a ruled page a mono name is `span.tag`, an item's status `span.status` and a count `span.count`." This is the reviewer's wording.

## 4. Records

- The `kit/core/popup.js` header: its opening line and `stepWidth`'s entry say the measure at the open is of the width, and that ui-menu under rtl reads its place then too. It also now says:
  - the WebKit gap holds for any popup that holds an anchored one;
  - `ui-menu` under rtl reaches its place by its own rule (L-049);
  - the nav menu's nested panel stays measured;
  - what is left in the gap.
- The `menu.manifest.ts` behaviour sentence: the WebKit clause now says the rtl place is read at the open and becomes the menu's own rule, and names what is left. The manifest's `states` declare `flush`, `above` and `slide` (no `drive`).
- `menu.js` header: one clause on the states.
- `menu.css`: one comment above the three rules.
- No guide names the gap: a grep of `kit`, `scripts`, `site`, `demo`, `tokens`, `.claude` and the root `CLAUDE.md` found it only in `popup.js`, the manifest, the test and `menu.css`.

## Check

- `npm run build`: done. `npm run check:static`: exit 0, "all checks passed". Two `stale` lines, expected after a build: the site (`30984bb311fcf533`) and the demo (`614b38d303ca5593`).
- `npm run check`, run again on the tree as left (after the manifest and `popup.js` corrections, every mutation restored, and a fresh build; the static check before it also exit 0): exit 0, "all checks passed", 7,005 passes, 0 FAIL, 0 skip.
  - Per engine: Chromium 2,208, Firefox 2,207, WebKit 2,207.
  - Three `stale` lines: the site and the demo (above), and the Runs board ("3 rows behind the records").

## Screenshots

Saved in `shots/` beside this file, at 1000 × 700 and 14px under `dir="rtl"`: the menu with its submenu open at the left edge and at the bottom-left corner, in Chromium, Firefox and WebKit (6 files, `menu-rtl-<place>-1000-<engine>.png`).

Read:
- **WebKit at the left edge:** the menu is flush at x = 0 under Edit, and the submenu sits against its right border, Mail level with Send to.
- **WebKit at the bottom-left:** the menu is above Edit, flush left, and the submenu is to its right, Mail level with Send to, all on screen.
- **Firefox at the left edge and at the bottom-left:** the same pictures as WebKit's.

The submenu's chevron points left (rtl) while the submenu, flipped, opens to the right: as before this layer (Found).

## Picks, not confirmed

- **States, not a channel.** The three states are public (`:state(flush)`, `:state(above)`, `:state(slide)`); a page could style them.
- **The place the browser's fallbacks chose, not a recomputation.** The measure reads where they put the menu, rather than computing the room from the trigger's rect and the menu's size, so it reproduces the six outcomes of the fallback list exactly and reads no offset token in script. The 0.5px tolerance on "its right edge is not the trigger's" is a comparison, not a rounding.
- **The place holds while the menu is open.** The fallback list stays under the states, but `left: 0` and `bottom: 0` always fit, so a flush or slid menu stays at its edge until it closes; only a menu marked `above` can still be moved by a fallback (and then WebKit's gap returns for a submenu opened after).
  - A probe moved the trigger while the menu was open (flush, then the trigger 400px right; slide and above, then the trigger near the top), with the states kept and with them taken off after the open. It read the same box both ways in each of the three engines, since the browsers keep a fallback's place while it still fits.
  - So no behaviour change was measured. The manifest sentence says this.

## Found

- **WebKit's gap, left in two places:**
  - Under ltr, a submenu of a menu flipped above by `flip-block` near the bottom is placed 17px low (630 against 613 at 1000 × 700): the brief kept ltr as it was.
  - In either direction, a third-level submenu of a submenu moved by its own `flip-inline` or slide fallback (`docs/STATE.md` already lists the third-level case).
  - The same measure would mend both (ltr's `position-area` would need the same states); not built.
- **The corner's inline assertion does not bite in the suite.** In the suite's page, WebKit placed the corner's submenu beside its menu even with the `flush` rule deleted. In the probe page (the demo's sheets, 1000 × 700, timers rather than `settled`) the same markup put it at x = 51.6. The cause was not found. The end-edge case holds the flush axis, and the corner test holds the block axis.
- A submenu flipped to the end side keeps its chevron pointing to the start (the chevron follows the direction, not the side it opened on); in the bottom-left screenshots the chevron points left and the submenu is on the right.

## What is now false in `docs/STATE.md`

- **Line 44 (RTL).** "and in WebKit except a submenu of a menu a fallback moved (flushed at the left edge or flipped above), which lands over its parent (the review of 2026-11-25 failed L-044 on it; a fix layer follows)": under rtl it is now right in WebKit too. Left: ltr's flip above, and a third level.
- **Line 94 (`kit/core/popup.js`).** "WebKit places a box anchored inside a popup that a fallback moved as if that popup were at its base place (a submenu of a flushed or flipped menu, …)": still true of the engine, but `ui-menu` under rtl no longer meets it.

## Not done

- Ltr's WebKit submenu under a flipped menu, and the third level (Found).
- Screen readers, touch and real Safari were not used.
