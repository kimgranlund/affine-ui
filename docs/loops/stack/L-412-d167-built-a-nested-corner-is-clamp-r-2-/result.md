# L-412: D167 built, a nested corner is clamp(R / 2, max(R - inset, inset), R)

The rule (the user, D167): r = 0 where the inset is 0 (the container's clip draws the corner), else clamp(R / 2, max(R - inset, inset), R). No new input.

## What changed

| Site | Before | After |
|---|---|---|
| `--radius-nested` (tokens/radius) | max(0, r - M): 3, 3, 3px at F 10, 14, 22 | the rule with R = control radius, inset = M: 3, 5, 13px (`max(3, F - 9)` at the defaults). Written `min(clamp(...), M * 99999)` for the 0 step, the dialog block's idiom: `site/pages.mjs`'s `tokenValues` (outside this layer) cannot read `sign()` |
| `--row-radius` of menu, select, listbox, combobox | max(0, list radius - padding - border) | the rule over the list's radius and its padding plus border, `sign(inset) * clamp(...)` |
| nav-menu panel link (`--block-nav-menu-panel-link-radius`) | the same R less inset | the same rule, manifest default and note |
| tree-item's ground | row radius less 2px | the rule over the row radius and `--tree-item-ground-inset`; equal at 10, 14, 22 (2, 6, 14), differs only where r - 2 < r / 2 |
| em fallbacks of every `--radius-nested` reader | `0.1875em`, `calc(3em / 14)`, `calc(0.1875em / 0.875)` | `0.4375em` (7px at F 16), `calc(7em / 14)` (em is the label's 14px there: 7px), `calc(0.4375em / 0.875)`, in 12 stylesheets and manifests |
| jig label, radius manifest, `docs/model.md` | "radius - margin", "r - M, 3px" | the rule; model.md's nesting text and its fallback table row (7, `0.4375em`) |

At the defaults a list's padding plus border is one M, so a row's corner equals the nested token: menu rows are 3, 5, 13px at 10, 14, 22 (they were 3 at every size).

## The marks (checkbox, radio, switch)

Their *host* element reads `--radius-nested` (the box the focus ring and hover ground follow); the drawn mark reads `--small-mark-radius-*` (a radio's and a switch's track are round), so no drawn mark changed. Host corner, before / after: 10px 3 / 3, 14px 3 / 5, 22px 3 / 13. The same for a small button (`--button-sm-radius`), a kbd in an input, an upload's two buttons, a combobox chip, inline code in prose. At 22px the focus ring around a check box with its label is visibly rounder (shots).

## Left alone, as not nested

- input's end button (`r - B`) and the code pattern's bottom corners (`r - B`): the inner curve of the container's own border, flush with it; a different value leaves a gap or a bite.
- every `--radius-control` reader, rims, `--radius-surface`, `--radius-dialog`, a pill (`/ 2`) and the dialog block's sheet corners.
- Flush lists (padding 0, border B): the inset is B, so the rule gives about R - B as before.

## Tests

`kit/test/nested-corner.test.js` (in `suite.js`): at 10, 14 and 22px, for menu, listbox, select, combobox and nav-menu rows, with and without padding and border (inset 0: 0), it reads each row's computed corner, its container's computed radius and inset and asserts the rule; the token at 10/14/22 (3, 5, 13) and at margin 0; the tree ground; the small button and the three marks' hosts. Red on the old sources: 31 FAIL lines in each of Chromium, Firefox and WebKit; green on the new ones (800 passes, `--only nested-corner`, three engines). 
Existing tests that pinned the old value, changed: `menu.test.js` (a row's corner at 14 and 22px was radius - inset - border, now the rule; the page-set radius 20px row is 15; the 2px-radius menu's rows were 0, now 2, the menu's own corner, because the rule never exceeds R), `block-nav-menu.test.js` (the panel link, same rule), `select.test.js` (rows `3px` at 14px, now `5px`), `block-jig.test.js` (the panel golden: the formula label and the nested read-out `3 px` is now `5 px`). `menu-item.test.js` compares the row to `--radius-nested` and still holds. The em-fallback lines (button, upload "without the tokens at 16px") caught `calc(5em / 14)` and made me write `calc(7em / 14)`.

Shots (Chromium, light, 14 and 22px, before and after): `shots/` menu, select, checkbox group, small button.
