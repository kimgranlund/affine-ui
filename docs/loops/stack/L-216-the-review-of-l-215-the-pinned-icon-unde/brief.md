# L-216: The review of L-215: the pinned icon under WebKit's zoom, a label the page writes in place, the fit's whole pixels

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/button`, `kit/test/button.test.js`, `kit/blocks/composer`, `kit/test/block-composer.test.js`, `docs/loops/stack/L-215-the-review-of-l-213-and-l-214-the-pinned/result.md`.

## What to build

From the review of L-215 (`docs/STATE.md`, "The review of L-215"). Each fix proven by a test red before it, naming the engines.

1. **Blocking, `kit/components/button/button.js` ~97.** In WebKit `offset*` under zoom can be 2 off, so the pinned end icon's 1px tolerance fails: 8 of 528 buttons lose `icon-end` (sm at zoom .75: label + caret at 10, 12, 22, 24px; icon + label + caret at 14, 18px; md at 10px zoom .8), and once a mutation lands the state flips every frame (22px sm, root zoom .75, after `append(' ')` or a class toggle: 104 ↔ 124 wide). Firefox loses 2 at zoom .5 (sm, 10 and 11px). Before L-213 none was lost. Make the decision robust to zoom rounding and never oscillate (a decision that does not depend on the state it sets, or a tolerance the reads justify; consider telling the pinned icon by what makes it pinned rather than by its box: your call, say why). Test: sweep text sizes 10 to 24, sm and md, zoom .5 to 1.5 on an ancestor and on the root, both shapes, no `icon-end` lost and no flip over frames after a mutation; red before in WebKit. Hold `icon.offsetLeft >= -1` (or whatever replaces it) with a fixture that bites.
2. **Blocking (regression), `kit/blocks/composer/composer.js` ~106-112, 140, 253.** With no models menu the block keeps `#label` from `#syncModel` only, and the observer is `childList` only, so a page that writes the label's text node in place (`node.data = …`) is not seen: narrowed, the `aria-label` is the old label; widened, the old label is written back over the page's; written while compact, the row overflows by 61px until a resize. Read the page's label from the button whenever the block has not just written it itself (observe `characterData` with `subtree` too, and refit), and never write back a label the page has replaced. Test in three engines: in place while whole then narrow and widen; in place while compact.
3. **Note, `composer.js` ~167.** At 10px and 13em the label no longer drops (whole-pixel `clientWidth` and `offsetWidth`, 26 − 12 = 14 not under 14), where the base dropped it. Measure in fractional layout pixels where possible (e.g. computed width less paddings, or a range on the label), keeping one coordinate space; or state the threshold's rounding as a pick. Test at 10px across 12em to 14em.
4. **Unheld lines:** the fit's coordinate space under scale (the 1em tolerance at `kit/test/block-composer.test.js` ~542 is the fault's own size: tighten it so the old viewport rect goes red under scale), `room0 > 0` (~580) that cannot fail, `flex-shrink: 0` (~558) read by its computed value only: read the behaviour.
5. **Old, optional if cheap:** a model button with a leading icon is cut to one letter before it drops (the fit does not subtract the leading cell). Subtract it, or state it in the manifest; say which.
6. **Sentences:** `composer.js` ~162 to "One coordinate space, the layout's: offset* and client* are layout pixels, where a viewport rect is scaled by an ancestor's transform or zoom."; L-215's `result.md` line 19 "(with the late observer also gone)" to "Old viewport-rect box test: the composer's late-shown test is red in three engines."

The review's probes: /private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/r215/probe/ (q1.mjs to q5.mjs, q3b to q3e); read for setups, do not run anything that writes into the checkout. Build, `node scripts/stack.mjs test L-216 --only button,block-composer` and `--static`, and `result.md` beside this brief.
