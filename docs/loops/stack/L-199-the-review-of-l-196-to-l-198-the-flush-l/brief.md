# L-199: The review of L-196 to L-198: the flush listbox under forced colours, a flush menu's own offset

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/listbox`, `kit/components/menu`, `kit/patterns/table`, `kit/test/flush.test.js`, `kit/test/calendar.test.js`, `scripts/check.mjs`, `scripts/site-check.mjs`, `docs/loops/stack`.

## What to build (the review of L-196 to L-198, recorded in docs/STATE.md; D66, D115)

1. `kit/components/listbox/listbox.css:42`: under forced colours in Chromium a flush listbox's active, unselected row takes the page's ink for its text and inset line (`forced-color-adjust: none; color: inherit`), nearly unreadable when the page's scheme is opposite the system's. The reviewer found a route: `forced-color-adjust: none` followed by `forced-color-adjust: preserve-parent-color` (Firefox does not parse the second, so `none` must stay first); Chromium then computes the forced colour for text and line. Read the selected active row too (author tint under forced text). Add a painted forced-colours line in `scripts/check.mjs` (model: the spinner's, ~4852): a flush listbox, focused, active row unselected and selected, with the page's scheme pinned opposite the forced one, in Chromium and Firefox (WebKit has no emulation); it must be red on the current rule and with `currentcolor` changed to `transparent`. Probe `kit/patterns/table/table.css:51`, which uses the same construction; fix it the same way only if it shows the fault, with its own red line.
2. `kit/components/menu/menu.css:54-55`: a flush menu with `side="end"` and no parent item stands 5px (14px) and 13px (22px) from its trigger, where 1px at the base: the `--popup-x` fallback reads `--_menu-padding`, which flush does not zero. A menu with no parent is its own: its offset is the border alone. A test at 10, 14, 22px, ltr and rtl, red before.
3. Sentences: `kit/components/menu/menu.manifest.ts:39` and `menu.css:63` to "A submenu steps off its item by its parent menu's padding and border, and up by its own border, its first row level with its item."; `menu.manifest.ts:67` to "…and with the border how far this menu's submenus sit from their items."; say in the manifest's behaviour that menu.js writes `--popup-x` on a submenu; `listbox.css:41` and L-198's `result.md` item 2 to what is true after item 1; `scripts/check.mjs:512` prints "in each of  cells": restore the count (`${real.rows.length}`); `kit/test/calendar.test.js:348`'s name claims faint other-months days it does not read.
4. `scripts/site-check.mjs`: the Tier line visits `/components/tier` too (its specimens hold a `ui-tier` and stay untiered).
Gate: `node scripts/stack.mjs done L-199 --only listbox,menu,flush,calendar,site`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
