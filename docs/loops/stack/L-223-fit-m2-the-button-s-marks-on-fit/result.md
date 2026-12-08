# L-223 result: Fit M2, the button's marks on core/fit.js, and the review of L-216's flip

Status: record.

Built: `button.js` marks `icon-start`, `icon-end` and `icon-only` through `this.use(fit, { box: false, inline: true, observe: element children but the submit part, read, write })`; its ResizeObserver, IntersectionObserver, MutationObserver and `requestAnimationFrame` are gone. The header and the manifest's behaviour sentence say: at once on a change of the children, in the next frame on a resize or a crossing, `settled` covers that frame. Tests in `kit/test/button.test.js`: the hidden label read after two frames and `await settled`; six flip cases against an untouched twin; the label written in place under root zoom .75 and 1.5.

The flip: `read` no longer tests the pinned icon by its lengths. It turns `icon-end` off for the length of the read (style only, no layout; restored in a `finally`), so the stylesheet's pin is not there, and any absolute or fixed child is the page's and out of the row. Nothing the state sets is read, so a page's transition, padding or icon width cannot make the verdict depend on the state. The `zero(top)`, `zero(bottom)` and width/height clauses are gone with the pin test (no clause left to hold; the "pinned at another height" test still passes: those boxes are absolute, so out of the row).

Reds (stack test, `--only button`), against bd765796's `button.js`: the hidden-label test and all six flip cases, red in Chromium, Firefox and WebKit (the old code's twin already rests in the wrong state, 000 where 010: e.g. 14px `padding-inline: 12px` 75.9 against 109.9px). Mutations of the new code: `box: true` red in the late-show test (three engines); no turn-off of `icon-end` (`pinned = false`) red in the icon-only test (three engines), not in the flip cases: fit's second read puts the earlier verdict back, so that mutation is stable and only wrong where a hidden icon needs the pin off. The root-zoom label test is green on the old code too (L-216 held it); it is a guard, not a red.
Last runs: `--only button,button-theme-inputs,join,geometry,block-composer` 821 passes, `--static` 497, each green.

Picks, not confirmed: the turn-off lives in `read`, not in fit's `neutral`; a page's own absolute icon shaped like the pin is now out of the row (it was counted).

Found: with `neutral`, `fit.js`'s `decide` returns before `write` when the verdict equals the last (line 149), so a neutral that clears a state leaves it cleared, against the header ("write follows every read"). Not used here for that reason; `fit.js` is outside this layer. A page transition on the button's padding runs once more at each re-mark's turn-off in principle; the twin comparison saw no width difference in any frame.
