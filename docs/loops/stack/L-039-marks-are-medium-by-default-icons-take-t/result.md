# L-039: Marks are medium by default; icons take their weight from their size; an avatar may be large

Status: record.

The user's words, 2026-11-24 (picks review, rows `mark-default-largest`, `small-controls-in-input`, `icons-bold`, `avatar-circle`, `row-follows-mark-small-text`): "medium is default (same height as icon-md in a button)"; "Medium (default is respected)"; "icon-sm: bold; icon-md: regular; icon-lg: light"; "circles, and can also be large".

## Contract, as built

- `ui-checkbox`, `ui-radio`, `ui-radio-group`, `ui-switch` and `ui-slider`: `size` defaults to `md` (it was `lg`) in each manifest and class. The base properties (`--checkbox-mark-size`, `--switch-track-*`, `--radio-mark-size`, `--slider-thumb-height`, `--slider-track-height`, ...) are now the md values; the `--<id>-md-*` properties are gone and `--<id>-lg-*` replace them, each with an `[size="lg"]` rule. A radio in `ui-radio-group[size="lg"]` with no size of its own is lg; one written `size="md"` there keeps md.
- `tokens/small/`: every size token names its size (see below).
- `ui-input`: a nested `ui-switch` or `ui-checkbox` keeps its default, md. `--input-switch-margin` is now the md switch's margin, `(S − mark-md) / 2`; the new `--input-switch-sm-margin` is the sm one, `(S − F) / 2`; lg takes none. The rule `nests-small-controls` (validator) now refuses a nested control that is the largest of its sizes or larger than its default: a button must be sm (as before); a switch or checkbox may be md, unset or sm, never lg. The input's counter-example is now a switch at `size="lg"`; its example nests an unsized switch.
- `ui-icon`: its weight follows its `size` attribute: sm bold, md regular, lg light (`WEIGHTS`, exported from `icon.js`). `registerIcons(paths, weight)` registers per weight; `registerIcons(paths)` with no weight draws at every size, and a weight's own path wins. `PHOSPHOR(name, weight = 'bold')` gives `assets/bold/<name>-bold.svg`, `assets/regular/<name>.svg` (no suffix) or `assets/light/<name>-light.svg`; a function source is called with `(name, weight)`; a base URL source serves one file for every weight and is asked once. No new attribute or property.
- `ui-avatar`: `size="lg"`, `calc(var(--control-height) + var(--slot))`, H + S, the line 6F − 34, a circle; its fallback text in `--text-heading`. Properties `--avatar-lg-size`, `--avatar-lg-font-size`; a third example.
- Pages: `demo/icons.js`, `site/site.js` and the jig (`kit/blocks/jig/jig.js`) register every icon they draw in all three weights (path data fetched from jsDelivr at 2.1.1 with `load()`'s regex; the re-fetched bold equals all 45 paths that were there, so the extraction is the kit's). The demo's "Mark sizes" card is replaced, first in Recent builds, by "Sizes and weights" (marks at the default beside lg, three icon buttons, a text box with a nested checkbox and switch); its Displays avatar row is md, lg, sm. The jig's mark rows show sm, the default md and lg, and its nested switch is unsized.

## The token naming rule kept

Every size token in `tokens/small/` names its size: `--mark-sm`, `--mark-md`, `--mark-lg`, and so `--mark-radius-*`, `--switch-width-*`, `--switch-thumb-*`, `--range-thumb-*`, `--range-track-*`. No unsized name remains: `--mark`, `--mark-radius`, `--switch-width`, `--switch-thumb`, `--range-thumb`, `--range-track` became `-lg`. Which size is the default is each component's, in its manifest. Reason: `ui-spinner` and `ui-progress` read the large mark and track and are not in this goal; with the unsuffixed name following the new default they would have shrunk silently, and with names that say their size they read `-lg` and measure as before. Component properties keep D25's rule: the unsuffixed property is the component's default, a size other than the default has its suffix (as `ui-icon` already did). A pick, not confirmed.

## What moved (px, before / after, at 10, 14 and 22px text)

| Length, default size | Line before / after | 10 | 14 | 22 |
|---|---|---|---|---|
| Check box, radio mark; switch track height | 2F − 8 / 1.5F − 4 | 12 / 11 | 20 / 17 | 36 / 29 |
| Check box corner | 0.5F − 2 / 0.375F − 1 | 3 / 2.75 | 5 / 4.25 | 9 / 7.25 |
| Radio dot (mark / 2 − border) | | 5 / 4.5 | 9 / 7.5 | 17 / 13.5 |
| Switch track width | 4F − 20 / 3F − 12 | 20 / 18 | 36 / 30 | 68 / 54 |
| Switch thumb | 2F − 12 / 1.5F − 8 | 8 / 7 | 16 / 13 | 32 / 25 |
| Range handle height | F − 4 / 0.75F − 2 | 6 / 5.5 | 10 / 8.5 | 18 / 14.5 |
| Range track | (2F − 16) / 3 / 0.5F − 4, at least 1 | 1.33 / 1 | 4 / 3 | 9.33 / 7 |
| Row of a mark (the slot) | 2F − 8, unchanged | 12 | 20 | 36 |
| Nested switch in `ui-input`, no size: track | slot / md | 12 / 11 | 20 / 17 | 36 / 29 |
| Its end margin | 0 / 0.25F − 2 | 0 / 0.5 | 0 / 1.5 | 0 / 3.5 |
| Avatar lg (new) | H + S, 6F − 34 | 26 | 50 | 98 |

Unchanged: the spinner (still lg by default) and the progress bar (the lg track).

Measured in `ui-input` at 10, 14 and 22px, in three engines (`kit/test/input.test.js`): an unsized, md, sm and lg switch and an unsized, sm and lg checkbox each sit one margin plus half of what they leave of the slot from the top, bottom and end; the input stays H. The medium mark fits at every size (1.5F − 4 ≤ 2F − 8 from F = 8 up), so nothing about the fit changed.

## Picks, not confirmed

- The token naming rule above, and the public renames `--<id>-md-*` to `--<id>-lg-*` (checkbox, switch, radio, slider), `--input-switch-margin` now meaning the md switch and the new `--input-switch-sm-margin`.
- `size="lg"` on a switch or checkbox inside `ui-input` is refused by the validator (it fills the slot edge to edge); it renders and fits.
- The rule `nests-small-controls` keeps its id although marks may now be md there.
- The kit's own glyphs in `icon/marks.js` (the check box's tick, the select's chevron, the menu item's and the carousel's carets) stay Phosphor bold at every size: they are a control's state drawn by the control, not a `ui-icon`, and a regular tick in the sm box (F, 4 px of tick at 8px text) would be under a pixel's stroke. "Weight" applies to `ui-icon` only.
- The weight is read from the `size` attribute, not from the drawn size: an icon of size md inside a small `ui-button` (which draws every icon at the label size) is regular; write `size="sm"` for bold there.
- No `weight` attribute on `ui-icon`: none existed and none was needed; a page draws a weight by size or registers its own paths with no weight.
- New public surface of `icon.js`: the export `WEIGHTS`, a second parameter `weight` on `registerIcons` and on `PHOSPHOR` (default bold), and a source function called with `(name, weight)`. Its names and shapes are the builder's.
- The avatar's lg is H + S (26, 50, 98px); 2H − S (16, 40, 88) was the other candidate. Its fallback text is the heading size.
- The demo's card replaced "Mark sizes" rather than removing the oldest card (Dialog pattern), because it covers the same controls and the dialog card holds the page's one modal the agent test reads; the card's date and version, 24 Nov 2026 · 0.33.0, are this layer's.
- Every icon the demo, site and jig register is registered in all three weights, whatever sizes they use today, so a size change on a page needs no new path.

## Small text, measured (item 5; nothing changed for it)

Height in px of the mark and of the row (the element), in Chromium, Firefox and WebKit, which agreed to the 1/1000 px in every cell; the mark was centred in its row (offset 0) everywhere. Probe: the demo page with its body replaced by one scope per size.

| Text | Size | Slot S | Check box mark / row | Radio mark / row | Switch track / row |
|---|---|---|---|---|---|
| 8px | md (default) | 8 | 8 / 9 | 8 / 9 | 8 / 9 |
| 8px | lg | 8 | 8 / 9 | 8 / 9 | 8 / 9 |
| 9px | md (default) | 10 | 9.5 / 10 | 9.5 / 10 | 9.5 / 10 |
| 9px | lg | 10 | 10 / 10 | 10 / 10 | 10 / 10 |
| 10px | md (default) | 12 | 11 / 12 | 11 / 12 | 11 / 12 |
| 10px | lg | 12 | 12 / 12 | 12 / 12 | 12 / 12 |
| 14px | md (default) | 20 | 17 / 20 | 17 / 20 | 17 / 20 |
| 14px | lg | 20 | 20 / 20 | 20 / 20 | 20 / 20 |

The pick said that below 10px text the mark outgrows its slot and the row grows to it. Measured, it does not: md and lg are never larger than the slot from 8px up (they are equal at 8px). At 8px the row is 9, one more than the slot and the mark: the label's line sets it. Measured in the three engines with a probe: a block of `height: var(--slot)` is 8, 10, 12 and 20px at 8, 9, 10 and 14px (so the Slot column is measured, not only computed); a check box with only `aria-label` is a row of 8 at 8px; one with a label is 9, its computed line height 9px on 8px text. Screenshots: `shots/small-text-8px-chromium.png`, `-firefox.png`, `-webkit.png` (both rows identical, the tick 4px across).

## Tests, and their red proofs

Changed or added (every one ran green in Chromium, Firefox and WebKit through `node scripts/check.mjs --only …`, then in the full check). The full check ran twice: the first was red on two lines (Chromium and Firefox, `kit/test/geometry.test.js`, fixed while it ran, so WebKit already ran the fix); the second, on the settled tree, exited 0: 6,796 passes (Chromium 2,143, Firefox 2,142, WebKit 2,142), no FAIL, no skip, three `stale` lines for the site, the demo and the jig, which this layer changes and which are republished from a green batch:

- FROZEN geometry tests changed only where the default is the change: `kit/test/checkbox.test.js` (sizes: none is md), `kit/test/switch.test.js` (sizes: none is md; the derived-properties test at 14px: travel 43 for a 60px track, 18 for an 8px thumb, the md/lg property loop), `kit/test/radio-group.test.js` (none is md; a fourth group of size lg, with a radio written md that keeps md; the property-write test now in an lg group, md written as the default with no attribute), `kit/test/slider.test.js` ("geometry: ui-slider at 14px and 22px": thumb 8.5 and 14.5, track 3 and 7, placements; "radii": track corner 1.5 and 3.5; sizes: none is md), `kit/test/input.test.js` (the nested test now covers unsized, md, sm and lg switches and unsized, sm and lg checkboxes), `kit/test/geometry.test.js` ("at 14px a control is 30 tall…": the default checkbox mark is 17, centred in a 20px box, where it was 20; the first full check caught it, as no partial run had included the file).
- `kit/test/avatar.test.js`: the geometry test measures lg (H + S, a circle, the heading size, centred).
- `kit/test/icon.test.js`: the PHOSPHOR test asks for three weights' files; new: the weight follows the size and redraws on a size change; a weight-only registration leaves another size blank with the source off; a base URL is asked once for three sizes.
- `kit/test/spinner.test.js`, `kit/test/progress.test.js`: the renamed tokens.
- `kit/test/cases.js`: the input's switch case is unsized (reads `--input-switch-margin`), a second has a small switch (`--input-switch-sm-margin`); the switch's extra checked case is lg.
- `scripts/check.mjs`: five validator fixtures (an unsized, md and sm checkbox in an input pass; lg fails; a button written md fails), the fixture checkbox has a `size`; the blank-icon line names the size.

Mutations, each run in all three engines and restored (the static ones once). Batch A held seven at once, each aimed at a different test; the input's margin was then run alone:

| Mutation | Went red |
|---|---|
| `checkbox.css` base mark back to `--mark-lg` | the checkbox size test (and the input nested test, which three mutations of this batch reach) |
| `switch.css` base track height back to `--mark-lg` | the switch size test (and the input nested test, as above) |
| `slider.css` base handle back to `--range-thumb-lg` | the slider geometry test and the size test |
| `input.css` md margin only on `[size="md"]` (not unsized), alone | the input nested test: "10px, ui-switch with no size: … expected [14,11,18,1.5,1.5,1.5], got [14,11,18,1.5,1.5,1]" |
| `avatar.css` lg rule removed | the avatar geometry test |
| `icon.js` WEIGHTS all bold | the weight test, the PHOSPHOR test, the blank-at-another-weight test |
| `icon.js` the no-weight path looked up first | the weight test |
| `icon.js` PHOSPHOR with `-regular` suffix | the PHOSPHOR test |
| `radio.css` `:not(:state(sized))` dropped from the lg group's mark rule | both radio size tests |
| `radio.css` the lg group selector dropped from the mark rule | both radio size tests |
| `validate.mjs` back to "must be sm" | the validator fixtures, the input's examples, the kit pages and examples line, the site's specimens line (static) |
| `demo/icons.js` regular `plus` removed | the demo's icon line: "drawn blank: plus at md" |
| the jig's light `download` removed, built | the jig's "asks the network for no icon": `assets/light/download-light.svg` |

`site/site.js`'s three-weight registration has no mutation of its own; the site's "every ui-icon drawn" line holds it as it holds the demo's.

A first radio mutation (the lg group selector dropped from the min-height rule only) stayed green: lg's min-height equals the slot, so that line cannot be seen; the mark rule's mutation above is the proof.

## Screenshots (`shots/`, read)

Read: the sizes card light in Chromium and WebKit and dark in Firefox, the nested shot in WebKit and Firefox, the avatars dark in Firefox, and the 8px shot in Chromium. The other eleven files were taken and not read.

- `demo-sizes-card-1280-{light,dark}-{chromium,firefox,webkit}.png`: the three icon buttons read bold, regular and light; the default check box, switch, radio and range are visibly lighter than lg; each label stays on its row; the nested checkbox and switch sit inside the text box at its end. The card is in the page's two-column grid, so the check boxes wrap onto a second line beside the icon buttons. Seen, not changed: the default check box and radio sit (S − md) / 2 inside their row's start (1.5px at 14px text), as an icon in its box does, while the switch's track sits on it (it has a block margin only); at lg all three were flush, so a default check box or radio below a switch now starts 1.5px further in.
- `nested-and-weights-10-14-22-{engine}.png`: text boxes with a nested default and sm checkbox and switch at 10, 14 and 22px, and plus and gear at sm, md and lg: all inside the box and centred on its middle line; at 10px the sm and md marks are hard to tell apart (10 and 11px).
- `demo-avatars-1280-{light,dark}-{engine}.png`: md, lg and sm avatars, all circles, the lg initials centred.
- `small-text-8px-{engine}.png`: as above.

Not looked at: the site's pages on screen (its check lines ran), the jig on screen.

## Left

- `ui-spinner` keeps lg as its default; the user's "medium is default" named the marks and the range. Whether the spinner follows is the user's.
- The progress bar is the lg track, no longer the slider's default track; its note says so.
- Firefox and WebKit's accessibility trees and every unverified item of `docs/STATE.md` stand.
- Outside this layer's scope, to edit: `scripts/CLAUDE.md` line 49, "loads each icon once by name from Phosphor's bold source (`assets/bold/<name>-bold.svg`, pinned)", should read "draws every icon from the page's own registrations in the weight of its size (sm bold, md regular, lg light) and asks the network for none". D35 in `docs/decisions.md` ("Every icon the kit draws, its own glyphs and a name loaded by `ui-icon` (D21), is Phosphor's bold weight") and `docs/STATE.md`'s pick "below 10px text the row ... grows to fit the mark" are now out of date (the table above answers the latter).
