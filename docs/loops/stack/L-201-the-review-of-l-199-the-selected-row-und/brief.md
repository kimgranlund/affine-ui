# L-201: The review of L-199: the selected row under forced colours, a flush menu at a point

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/listbox`, `kit/components/menu`, `kit/test/flush.test.js`, `scripts/check.mjs`, `tokens/control/control.manifest.ts`, `docs/loops/stack`.

## What to build (the review of L-199 and L-200, recorded in docs/STATE.md; D66, D115)

1. `kit/components/listbox/listbox.css:43`: in Chromium under forced colours, with the page's scheme opposite the system's, a flush listbox's *selected* active row keeps the author's tint under the forced text colour (1.70 and 1.45; 8.13 and 7.82 at 86c0a3d5). Make text and inset line readable against the row's own ground in both pinned cells (for example let the selected row's ground be forced too, or keep the forced text colour's partner as its ground), without undoing L-199's fix for the unselected row (contrast 21) and without changing Firefox or plain listboxes.
   The painted line at `scripts/check.mjs:4905-4944` compares the line with the page's Canvas at (2,2): make it read the row's own ground (the `ground` sample at 4937 is computed and unused) and hold text and line against it, unselected and selected, both pinned cells. It must be red on the current rule in Chromium, and red with the inset line at zero width for row b too.
2. `kit/components/menu/menu.css:58-60`: a flush `side="end"` menu opened by `openAt()` loses its point (the flush end rules, and L-198's `top` rule, outrank `ui-menu:state(point)`). Exclude `:state(point)` from them, so a point menu sits at its point on both axes, flush or not. A test opening flush and plain `side="end"` menus at a point, 10, 14, 22px, ltr; red before. Under rtl a plain `side="end"` menu at a point is misplaced too (old): fix it if the same change reaches it, else say so.
3. Sentences: the forced-colours comments in `scripts/check.mjs` (~4862, 4902, 4903, 4907-4908, 4943) to what is true: "Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette"; L-199's `result.md:7` likewise; L-198's `result.md:8` to "the forced text colour in Firefox and Chromium; in Playwright's WebKit the rule applies and no colour is forced"; `kit/test/flush.test.js:158` and its message at 166 to name `none` then `preserve-parent-color`; `tokens/control/control.manifest.ts:93-95`, `--text-edge`'s `use`: add the alert's icon gap (D116) and delete the stale "A form control's empty end is H/2 since D86" sentence (D112 made it 2M − B).
Gate: `node scripts/stack.mjs done L-201 --only listbox,menu,flush,tokens,pattern-table`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
