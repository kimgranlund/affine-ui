# L-315: flat filled field controls by default (D145), result

Status: built and committed (68924eba) under D146 (alpha grounds). Read the section "D146" first: "What was built", "The measured grounds" and "Plan defects" below it describe the D145 first build (`--fill-down`, `--color-hover`) that D146 replaced; they stay as the record of what the user was shown. Reviewed (fail) and fixed in L-320.

## D146 (the user's answer to the plan defect): alpha grounds, built
- Flat ground is the new role `--color-field` (`var(--neutral-a2)`), hover `--color-field-hover` (`var(--neutral-a3)`), in `tokens/color` (color.css, manifest roles, a guidance entry each, family ground, `on` the five rungs). A role was needed: a component may not read a scale step, and the role-pairing line asked for pairs. No field reads `--fill-down` now. Every flush control and the composer read `var(--relief-flush-ground, var(--color-field, gainsboro))`, hover `var(--relief-flush-ground-hover, var(--color-field-hover, gainsboro))`. Other materials are unchanged.
- Pairs: ink, muted and faint on each field ground are listed (the text roles' `on` and `pairs`, `contrast`, the field roles). Pick, plainly: they are `kind: "large"`, because the strength line (`scripts/lib.mjs` `strengthMeasure`) reads kind body and text only and resolves steps of the source, not alpha (kind text gave "a colour does not resolve to a step of the source"). So the contrast of ink, muted and faint over a field is NOT measured. Measuring alpha over each rung needs a change in `scripts/lib.mjs`, outside the scope.
- No tie, by pixels (a screenshot, the field's centre against the surface beside it; largest 8-bit channel difference; Chromium, Firefox, WebKit within 1 of each other): light: page 11, card 11, card at dialog level 11, dialog 11, drawer 11; dark: page 9 to 10, card 9, card at dialog level 8 to 9, dialog 8 to 9, drawer 8 to 9. Popover: its ground is over-2 as the dialog's, by the same rule: 11 in light and 8 to 9 in dark (measured by the review of L-315, an open popover, three engines).
- Subtle: about 4 to 5 per cent of the neutral; on the dark page a faint tint (`shots/after-field-dark-*`).
- Boxes before and after: 0 moved in all 12 sets (retaken). The after-* screenshots are retaken, forced colours too: Chromium and Firefox still force a CanvasText border (black or white); WebKit forces nothing (the border stays transparent).
- `kit/test/hover-press.test.js`: the field rows read `--color-field-hover`.
- `node scripts/stack.mjs test L-315 --only input,number,textarea,select,combobox,otp,listbox,date-picker,block-composer,hover-press,pages`: 1,885 passes (442 per engine in the browser lines, WebKit ran). The only FAIL is `docs/STATE.md`: decisions.md refers to Q52, which the register does not hold (the coordinator's record, not this layer's), so `stack.mjs test` printed "refused: L-315 alone is red".

## What was built (the D145 first build, superseded by D146 above: no field reads `--fill-down` or `--color-hover` now)
- Under Flat (no `data-material`, `data-material="flat"`), input, number, textarea, select, combo box, date picker, one-time code, listbox and composer take `var(--fill-down)` as ground and a transparent border of the same width. Boxes before and after: 12 sets (the demo, 1,746 elements, and the field page, 617; light and dark; Chromium, Firefox, WebKit): 0 moved.
- Mechanism differs from the brief: `--relief-flush-ground: var(--fill-down)` in `materials.css` would resolve at the region, so every field would take the page's rung. Each control reads it itself: `--_x-bg: var(--x-bg, var(--relief-flush-ground, var(--fill-down, var(--color-under-1, gainsboro))))` and `--_x-border-color: ... var(--relief-flush-edge, transparent)`. Physical, Frosted and Liquid Glass now set the old values explicitly (`--relief-flush-ground: var(--color-mid)`, `--relief-flush-edge: var(--color-edge)`), Outline its own. Per-material computed check: 288 rows (8 controls, 6 material settings, 2 schemes, 3 engines), 0 off.
- Hover: two new relief roles, `--relief-flush-ground-hover` and `--relief-flush-edge-hover`. Flat: ground `--color-hover` (neutral 4), edge transparent. Other materials: the rest ground and `--color-edge-hover`, as before. Pick, and why: `--color-hover` is the scale's own hover step, differs from every rest fill-down (n3, n2, n1 in light; n1, n1, n2 in dark), and already has strong, ink and muted pairs; one rung further down does not exist in dark. `--<id>-hover-bg` is a new public property on the six controls with a hover; a page's own `--<id>-bg` no longer holds under hover (it shows the hover step) unless it also sets `--<id>-hover-bg`. The select's hover ground is off while pressed, so the press step wins.
- Composer: its text area keeps no ground under hover (a rule inside the hover media query).
- Colour manifest: `--color-faint on --color-hover` added (a placeholder on a hovered field); the strength line measures 72 cells, no new accepted miss.
- Tests: `kit/test/hover-press.test.js`: the six hover rows read the ground; each control has a "border stays clear under Flat" row and a "border under Physical" row. Red on the old code: input hover ground removed (red in three engines); Physical's edge-hover set transparent (red for six controls, three engines).

## The measured grounds of the D145 build (superseded; field against its surface, oklch lightness; Chromium, Firefox and WebKit alike)
| surface | light | dark |
|---|---|---|
| page | 0.8775 against body 0.9113, differs | 0.2325 against body 0.2325, TIE |
| card | 0.9113 against 0.9399, differs | 0.2325 against 0.2707, differs |
| card level dialog | 0.9399 against 0.9399, TIE | 0.2707 against 0.3260, differs |
| dialog | TIE | differs |
| drawer | TIE | differs |
| popover | TIE | differs |

## Plan defects of the D145 build (answered by D146: the alpha grounds)
- Light, every over-2 surface (dialog, drawer, popover, hover card, tooltip, menu, card at level dialog): over-2 equals over-1 (D83), so `--fill-down` (over-1) is the surface's own ground and the field vanishes. The fix is in each surface's own file (set its `--fill-down` to `--color-mid`), outside the scope, or another rule for the ties.
- Dark, on the page: under-1 equals mid and no rung is lower. `shots/after-field-dark-*` show the input gone. Not picked; candidates are for the user.

## Forced colours (computed border, Playwright `forcedColors: active`)
Chromium and Firefox: the browser replaces the transparent border with CanvasText (before and after alike), so the edge is still seen. WebKit: the query matches but WebKit forces no colour, so the border stays transparent and the edge is not seen there. Not drawn in a real Safari.

## Outside the scope, to change
1. `scripts/token-schema.mjs:602` `RELIEF_ASPECTS`: add `'ground-hover'` and `'edge-hover'` (the static check's one FAIL, the relief-role name rule). With it patched in a snapshot the static check had no FAIL.
2. `kit/test/input.test.js` lines 11 and 17 and `kit/test/select.test.js` line 39: `=== color('var(--color-edge)')` on the box's border becomes `=== 'rgba(0, 0, 0, 0)'` (select.test.js line 153 is the open list and stays). Red in three engines without it.
3. The queue's scope lacks `kit/components/date-picker/date-picker.manifest.ts` (edited; `snapshot` leaves it out).
4. Surfaces' `--fill-down` (above).

## Did not run
The whole check; the site pages beyond `pages`; the Materials table in `site/copy.mjs` and relief-role counts (the static check passes in the patched snapshot). A real Safari, touch, a monitor. The demo's form below the fold was not photographed (the shots are the demo's top and the field page, 14px, light and dark, three engines, plus forced colours). The tests ran as `check --only ...` in a patched snapshot (1,885 passes, 0 FAIL after the fixes), not `stack.mjs test`, which copies the tree without the patch.
