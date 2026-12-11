# L-199 result: the review of L-196 to L-198, the flush listbox under forced colours, a flush menu's own offset

Status: record.

## Built

1. `listbox.css`: the flush active row under forced colours now reads `forced-color-adjust: none; forced-color-adjust: preserve-parent-color; color: inherit` with the inset line in `currentcolor`. Probed first (Chromium and Firefox, system and page schemes opposite): with `color: inherit` alone Chromium's row text and line were the page's ink (oklch), not the list's forced colour; `preserve-parent-color` alone did nothing, the two together give the list's forced rgb (selected row too, over the author tint). Firefox does not parse the second value, so `none` stays first. New painted line in `scripts/check.mjs` (listbox block): a flush listbox, focused, the unselected then the selected row active, both system schemes with the page pinned to the other, text and inset-line colour equal to the list's, and the line's pixel at the row's edge off the ground. Red on the L-198 rule in Chromium; red in all three engines with `currentcolor` changed to `transparent`. Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette.
2. `table.css`: the probe showed the same fault (a mark's colour was the page's ink in Chromium) and a second one: the forced-colors block sat before `th[data-grab]::before`'s own background, so the grabber kept its role colour. The block now follows it with the same two-line construction, and the existing table line reads each mark's background against its heading's forced colour (red on the old block in Chromium).
3. `menu.css`: `ui-menu[flush]:state(end)` takes the border alone as its `--popup-x` fallback (ltr and rtl), so a flush menu with no parent stands 1px off its trigger at every size. Test in `flush.test.js` (plain and flush, ltr and rtl, 10, 14, 22px), red before in three engines.
4. Sentences: menu manifest (flush note, `--menu-padding`, a behaviour line for `--popup-x`), `menu.css` comment, `listbox.css` comment, L-198's `result.md`, the check's "in each of ${real.rows.length} cells", the calendar test's name; the flush forced-colours rule test reads the last value.
5. `site-check.mjs`: the Tier line visits `/components/tier` too.

## Picks, not confirmed

- A plain menu with side="end" and no parent keeps padding plus border (its own).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-199, 2026-12-07, the user's "Yes, build fixes").** A flush listbox's active row and the table's grabber under forced colours take `forced-color-adjust: none` then `preserve-parent-color` with `color: inherit` (Chromium kept the page's ink otherwise); the table's forced block now follows the grabber's background rule, which it lost to in every engine. A painted forced-colours line for the flush listbox (both system schemes, the page's scheme the other), red on L-198's rule in Chromium and on `transparent` in three engines; Playwright's WebKit matches the forced-colors query but forces no colour, so there the line holds the rule's order and `currentcolor`, not the forced palette. The table fix proven red in Chromium only. A flush menu with `side="end"` and no parent sits off its trigger by the border alone (a plain one keeps padding and border, a pick). The menu manifest's offset sentences, the strength line's count, a calendar test's name and the Tier line's `/components/tier` visit.

- **The review of L-199 and L-200 (2026-12-07, at 72ee10be)** passed L-200 and failed L-199: in Chromium under forced colours, with the page's scheme opposite the system's, a flush listbox's selected active row keeps the author's tint under the forced text colour (1.70 and 1.45 where 8.13 and 7.82 at the base); its painted line compares the row with the page's Canvas, never with the row's ground, so it cannot see it. And a flush `side="end"` menu opened at a point loses its place in ltr (the flush end rules outrank `:state(point)`; L-198's top rule already did on the other axis; under rtl a plain `side="end"` menu at a point is misplaced, old). The full check in a clone, 8,443 passes. L-200 holds under all seven themes and tiers, but under Square and Dense at 22px the gap grew, 17 to 22px, wider than the alert's padding. Notes: the forced-colours comments and L-198's `result.md` on WebKit and Firefox; a flush test's name; `--text-edge`'s `use` names no alert gap and still says a form control's empty end is H/2.
