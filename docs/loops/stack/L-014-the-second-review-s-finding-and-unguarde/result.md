# L-014 result: the second review's finding and unguarded lines in L-012

Status: record.

The user's words, as for L-006 and L-012: "no negative margins kit-wide". A reviewer read L-012 (4b6a4f0) and found one blocking fault and unguarded lines. Each fix and each new guard was proven red first in Chromium, Firefox and WebKit (`node scripts/check.mjs --only pattern-dialog,button,menu`, with the fixes not yet made and the two guarded lines deleted), then green.

## 1. A description after an earlier heading (blocking)

- **Fault.** In `ui-card`, `dialog.dialog`, `dialog.drawer` and `div.empty`, a description right under its heading took the gap (20px at 14px text) when an earlier heading sibling existed: the exclusion started from any heading, not the nearest drawn one. `H P H D`, `[H hidden] H D` and `[H hidden] P H D`.
- **Fix** (`kit/components/card/card.css`, `kit/patterns/dialog/dialog.css`, `drawer/drawer.css`, `empty/empty.css`). The description's exclusion is now a drawn child that is not a heading and has no drawn heading followed by a description after it: `[data-part="description"]:not(<sel> > :not(<undrawn>, [data-part="heading"]):not(:has(~ [data-part="heading"]:not([hidden]) ~ [data-part="description"])) ~ *)`. A surface holds one description (each manifest's part has no `count`), so the description in the `:has()` is the one styled, and the rule is exact: the description takes none when the nearest drawn child before it is a drawn heading. The four comments say so.
- **Proof.** New test in `kit/test/pattern-dialog.test.js`, "a description right under its heading takes no gap, also after an earlier heading; one after a body takes it": the reviewer's three cases, `H D`, and two that must keep the gap (`H P D`, `H P [H hidden] D`), in the four surfaces. Red before the fix, in all three engines: `expected ["ui-card. H P H D: 0px", …], got ["ui-card. H P H D: 20px", …]`.

## 2. The button's own resize

- **Guard.** `resize.observe(this)` in `kit/components/button/button.js` could be deleted with every test green.
- **Test** (`kit/test/button.test.js`), "a hug-width button whose label an ancestor's class places out of flow marks the icon at both edges, by its own resize": no set width, a bare `position: absolute` by an ancestor's class, after the first delivery. It asserts that the button shrank and the label kept its width, then the mark.
- **Red** with the line deleted, in all three engines: "the label absolute by an ancestor's class: the icon is at both edges (marked a frame after the button's resize): expected [true,true], got [true,false]".
- **The limit sentence** in `button.js` and `button.manifest.ts` ("one that places a child out of flow at its own size, in a button whose width is set, resizes nothing") is still precise and was left as it is: in a button that hugs its content the button's own resize is seen.

## 3. The submenu's bare flip

- **Guard.** The bare `flip-inline` in the submenu's fallbacks (`kit/components/menu/menu.css`) could be deleted with tests green.
- **Test.** A fourth case in the submenu test of `kit/test/menu.test.js`: the trigger 100px from the right edge, 100px from the top. The submenu opens on the start side, its first row level with its item, every row on screen.
- **Red** with `flip-inline` deleted, in all three engines: "mid-page at the right edge: its first row level with its item, not slid to the bottom: expected 0, got 365".

## 4. The empty pattern's hidden parts

- `div.empty` lacked `> [hidden] { display: none !important }`, so a hidden heading (`display: block`) or actions row (`display: flex`) was drawn. Added; the comment's "what is not drawn … takes no margin" is now true of a hidden heading.
- **Proof.** New test, "a hidden heading or actions row is not displayed", in the four surfaces. Red before, in all three engines: `div.empty heading: block`, `div.empty actions: flex`.

## 5. `datalist`

- Added to the undrawn set in the four surfaces' spacing rules (the sibling rule, the description rule and the empty pattern's heading rule). `noscript` is left out, as L-012 picked.
- **Proof.** A `<datalist>` added to the undrawn elements of L-012's surfaces test. Red before, in all three engines (every surface's drawn children lower, e.g. Chromium `["div.empty",232,50,…]` against `["div.empty",192,30,…]`).

## 6. A rename touch the counter cannot count

- **Fault.** In `scripts/token-schema.mjs`, a touch with an unknown query, or a pattern that is not the query's, in use or done, came out of `renameDrift`, which `check` prints as one `stale` line saying a rename's totals moved.
- **Fix.** `renameProblems` returns those two faults and `check` prints a FAIL line, "every rename touch, in use or done, names a query scripts/rename-counts.mjs has, with that query's pattern", with the fault and what to write. `renameDrift` now returns only moved figures of a rename in use.
- **Fixtures** (`scripts/check.mjs`, the vocabulary block). The unknown-query and wrong-pattern cases, in use and done, must come from `renameProblems` and print no drift; a new one for a done rename with a wrong pattern, and one for a rename with the tree's figures that has no problem. Red with the old routing restored in place: "a rename query the counter does not have: printed as stale, not a FAIL (1 drift lines) | a rename pattern that is not the query's: … | a done rename whose pattern is not the query's: … | a done rename whose query the counter does not have: …".
- `scripts/CLAUDE.md`: "the rename counts `check` recounts for a rename in use (none since L-009)".

## 7. `kit/CLAUDE.md`

Added to the "Observers in tests" line, as the file is at 60 non-blank lines: "When a fix replaces a test's fixture, rerun the mutation of each line the old fixture guarded, because the new fixture can pass with an old guard deleted." The line is 68 words.

## 8. A sentence of L-012's result, corrected

L-012's "Found, not changed" says a submenu taller than the viewport fits no fallback, so the base place stands. The reviewer measured otherwise. The true sentence: "A submenu taller than the viewport is capped by `--menu-max-height`, so it takes the slide: it ends at the viewport's bottom and scrolls inside." L-012's file is left as it was.

## Found, not changed (older than the range, by the brief)

- A trailing `style`, `ui-menu` or `ui-tooltip` in a `ui-join` counts as a drawn child after the last control, so that control has no end border and square end corners (the reviewer's `q-join`, the same on its base tree).
- The join's corners under `dir="rtl"`.
- WebKit places a third-level submenu under a flipped second level on the wrong side (the reviewer's "third true corner": WebKit puts the third level at 873.9..934.8, over the first menu, where Chromium and Firefox put it at 840..901).

## Picks, not confirmed by the user

1. The description rule relies on a surface holding one description. With two, a heading and a description after a later body could zero an earlier one's gap; no manifest allows two.
2. A FAIL, not a stale line, for a done rename whose query or pattern is wrong, as for one in use.

## Seen

No screenshots: the change moves a description in markup the examples do not hold. The tests measure each case in three engines.

## Check

Counted from the run's own log, after the last source edit (this file was written during and after the run):

- `npm run build`: exit 0.
- `npm run check`: exit 0, "all checks passed".
  - 6,629 `pass` lines, 0 FAIL, 0 skip: Chromium 2,080, Firefox 2,079, WebKit 2,079.
  - 3 `stale`: the site, the demo and the jig against their published hashes.
- After these figures were written, `node scripts/check.mjs --static` was run again.

## Not verified

- Nothing was looked at on screen.
- The engine floor for `:has()` inside `:not()` (Chrome 129, Firefox 147, Safari 26 by D32): only the current engines ran.
