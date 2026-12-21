# L-141: result

Status: record.

## Built

1. **A square rim blends.** Each rim's blend length is the relief's blend times its radius R. R is now `calc(X + var(--control-height, 2.375em) / 2 * (1 - sign(X)))`, X the surface's radius: X when it is above 0 (computed gradients byte-identical to before: 390 surfaces x 3 engines, 0 differences, 10/14/22px, five materials, light and dark), H / 2 when it is 0, so a square rim blends over H / 6 either side (2.3, 4, 6.3px at 10, 14, 22px). Edited in css and manifest of card, tooltip, hover-card, menu, date-picker, dialog, alert, toast, empty, item, preview, trigger and nav-menu panels, and the four button rims (the floor sits inside the `--radius-start`/`--radius-end` fallbacks, so a joined button, whose radius a join sets to 0, is not floored).
2. **No tick at a joint.** `ui-button:not([size="sm"])` sets `background-size` and `background-position` from `sign(--radius-start)` and `sign(--radius-end)`: a side a join squares off lets the rim layer run past it by an overrun of 12%, a literal in the rule (L-145 note: it was a property `--button-rim-overrun` until the orchestrator removed it at the gate, a listed property no case could reach), the other side's corner fixed, so the diagonal leaves the box there. Outside a join (properties unset) the layer is the box.

Tests (`kit/test/materials.test.js`, two new): radius 0 blend and radius above 0 blend, at 3 sizes and 3 materials; the diagonal's crossing of the top and bottom strips and the outer pivot, ltr and rtl, 3 sizes. Red without the fix (overrun 0%, floor x 0), green with it, Chromium and WebKit; Firefox draws no border-area, so both tests return there.

## Picks (not confirmed)

- Stand-in radius H / 2 (the card's own default corner), a derived line in F, not a new token: written inline, `/ 2`.
- Overrun 12%: enough while H / border >= 9 (sm excluded). The outer corner's pivot is fixed; the diagonal's angle there turns 2 to 3 degrees on the first and last button, under half a pixel.
- Small buttons in a join keep their diagonal (they keep their own radius there).

## Left

- `popover.css`, `combobox.css` and `select.css` also declare rims and are outside this scope: their popups stay hard at radius 0. Done in L-145. The drawer's and sidebar's (R = 0px, one border) are not touched.
- A joined button's own square corners under a theme with radius 0 (the join radius is 0) have no floor; only the joint ticks are fixed there.
- Needed in `scripts/check.mjs` (L-142 owns it): fixture "a blend only in a comment" (line ~1423) no longer matches card.css, so it reads "nothing". Replace its regex with
  `/(--_card-dialog-rim: [^;]*?)calc\(50% - (var\(--relief-floating-blend\) \* calc\(var\(--_card-dialog-radius\) \+ var\(--control-height, 2\.375em\) \/ 2 \* \(1 - sign\(var\(--_card-dialog-radius\)\)\)\))\)/`
  (tested to match; replacement unchanged).
- Screenshots in `shots/` (Chromium, WebKit, Firefox; Square and Dense theme with Physical, Frosted, Liquid; join zooms before and after in Chromium). Read: Chromium and WebKit, the tick gone in the Chromium zoom.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **After it (L-141 to L-146, 2026-12-02).** A painted rim blends at radius 0 over a stand-in radius of H / 2, on every rim of the kit, the popover's and the two lists' included (L-141, L-145; identical gradients above radius 0, 390 surfaces in three engines); the tree grid's caret sits on its line's middle (it was up to 1.4px low) and the calendar's and carousel's carets are the small icon (L-143; the tree's was already level); a md button in a join runs its rim 12% past a squared side, so no tick at a joint (L-141; a literal, no property). The site's check lines take a quarter of their time, 38 to 45 s an engine where they took 132 to 195 s, with the same 604 pass lines (L-142: parallel walks on their own pages, the wiring lines in three shards; `SITE_PARALLEL`, `SITE_PROFILE=1`). Firefox draws no `border-area`, so the rim tests return early there. Picks in each `result.md`.
