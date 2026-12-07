# L-198: The review of L-195: grouped rows in a flush menu, the active mark under forced colours

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/menu`, `kit/components/listbox`, `kit/components/select`, `kit/components/combobox`, `kit/test/flush.test.js`.

## What to build (the review of L-195, recorded in docs/STATE.md; D115)

1. `kit/components/menu/menu.css:79-80`: `ui-menu[flush] > :is(ui-menu-item, [role="group"] > ui-menu-item)` reaches only direct children, so a row inside a `role="group"` gets the square corner but not the padding (text 6px from the edge where 10 at 14px). Fix it; add grouped rows to the flush test (10, 14, 22px, ltr and rtl), red before.
2. Under forced colours a flush listbox's active option has no mark (`outline: none`, the inset `box-shadow` computes to none). Give it a mark forced colours draw (for example an inset outline or border in `Highlight`/`CanvasText` within a `@media (forced-colors: active)` rule) while keeping D66's no-offset rule; a test under forced-colours emulation in Chromium (and where the engine allows), red before. If no route keeps D66, stop and say so.
3. Make the flush tests bite where the review found ten rules unheld: at least the end padding on listbox, select and menu; the end-part padding; the `:not(:state(icon-start))` arm; `scroll-padding-block`; the select's and combobox's flush max-height; the submenu offsets. List which rules each new assertion holds and which stay unheld and why.
4. A flush menu with a plain submenu leaves a 4px gap at 14px, and a plain menu with a flush submenu overlaps by 4px: make the submenu's offset follow the parent menu's own padding (each list knows its own), with a test, ltr and rtl.
5. L-195's `result.md`: "Rows in a role="group" are reached" and the sentence on the example's 2px move (it moved as a default listbox with a chosen value does: 1.5, 2.1, 3.6px at 10, 14, 22px, the chosen row's weight).
Gate: `node scripts/stack.mjs done L-198 --only listbox,menu,select,combobox,flush`. Two other builders work at once (L-196 on tokens, calendar, sheet, scripts/check.mjs, lib.mjs and a few kit tests; L-197 on site): do not touch those. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
