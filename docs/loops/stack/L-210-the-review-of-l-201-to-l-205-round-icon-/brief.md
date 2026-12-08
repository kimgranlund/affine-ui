# L-210: The review of L-201 to L-205: round icon buttons only, unheld composer lines, sentences

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/blocks/composer/composer.css`, `kit/blocks/composer/composer.manifest.ts`, `kit/test/block-composer.test.js`, `kit/test/preupgrade`, `scripts/check.mjs`, `docs/loops/stack/L-201-the-review-of-l-199-the-selected-row-und`, `docs/loops/stack/L-202-d117-the-composer-s-bar-takes-default-si`, `docs/loops/stack/L-203-d118-the-composer-s-contents-sit-1-5m-fr`, `docs/loops/stack/L-205-d120-the-composer-s-icon-buttons-are-rou`.

## What to build

The review of L-201 to L-205 (2026-12-08, at 6c41d43e; recorded in `docs/STATE.md`) failed L-205 on one fault and left notes. The user: "Yes, build fixes".

1. **Blocking.** `kit/blocks/composer/composer.css:45`, the round rule `> [data-part="bar"] > ui-button:state(icon-start):state(icon-end)`, also matches a button with a label between two icons (both states are set then). A model button with a leading icon (`<ui-icon name="star">Claude Opus 5.5<ui-icon name="caret-down">`) is squashed to an H circle (30×30 at 14px) with its name and caret clipped; a page's own labelled two-icon button in the bar to 30×30, its label painting over the next button. Make the rule reach an icon-only button alone: `kit/components/button/button.css` (~105) already tells one by `:has(> ui-icon:only-of-type)`, joined to the two states. Test first: a labelled two-icon button in the bar (the model button with a leading icon, and a page's own) keeps its width and the control radius at 10, 14 and 22px; red on today's rule in three engines.
2. **Before the script.** `:state()` cannot match an undefined element, so add, dictate and voice draw the control radius until `ui-button` is defined, then turn round (no box moves). If a stand-in can tell an icon-only button without matching a labelled one, add it; else name the case where the kit lists what still changes at define (`kit/test/preupgrade/`, `MOVES` or its like) with the reason. Your call; say which in `result.md`.
3. **Unheld lines** (each mutation stayed green in three engines; make each red):
   - the round rule's `aspect-ratio: 1` and `min-width: 0` (an md icon-only button is already square: find a case where they bite, e.g. a theme or end-cell share that makes it wider, or drop a line that truly does nothing and say so);
   - send's shape: the test never types, so the send button is never shown; type, then read send round;
   - the model button's `min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis` (composer.css:43): with overflow off, at 22F and 14px text the label runs 53px past its caret and into "Medium"; assert the label does not pass its caret and the button ends before the next part;
   - the text area's pre-script half (composer.css:39, `ui-textarea:not(:defined, …)::before`): a pre-upgrade case that needs it.
4. **Sentences.**
   - `scripts/check.mjs` ~5028: the materials forced-colours line is not run in WebKit (5057 skips it). Write: "Forced colours (Chromium and Firefox force the palette; not run in WebKit, which prints a note: Playwright's WebKit matches the forced-colors query and forces no colour)." The note at ~5058: "this line is not run in WebKit".
   - `composer.css` comments: line 1 "one row of nested controls" → "one row of default-size buttons"; line 2 drop "the surface radius" (the corner is the control radius plus 1.5M); line 41 "The row: nested controls" → "The row: default-size buttons"; "(an icon button is two borders wider than tall)" is true only of a small one; correct it or drop it.
   - L-202 `result.md`: the composer was 90px tall at 14px before it, not 80 (840×90, text area 60, bar 20).
   - L-203 and L-205 `result.md`: under the Glass theme file the corner at 10px is 11px (the control radius is the pill cap 8, since H is 16); before L-203 Glass was 8, 16, 32, not 7, 15, 31; at 10px Glass is already concentric with a round button (11 and 11).
   - L-205 `result.md`: "Red before (add not square…)" → "add's corner 4px where 50%"; "the button exposes no icon-alone state" is false (button.css ~105 tells one); "would match too" → what happens (item 1).
   - L-201 `result.md`: Firefox's paint changed too: under forced colours the flush selected active row loses its tint there as well (rgb(184,218,255) → the forced ground, 12 Firefox cells), so a selected row is told apart by weight 500 alone.
   Leave `kit/components/menu/menu.css:52` as it is (inert, not wrong).

Run `node scripts/check.mjs --only block-composer` in three engines, then `npm run check:static`, then `node scripts/stack.mjs done L-210 --only block-composer`. Write `result.md` with each mutation and its result.
