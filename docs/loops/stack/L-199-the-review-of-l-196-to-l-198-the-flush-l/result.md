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
