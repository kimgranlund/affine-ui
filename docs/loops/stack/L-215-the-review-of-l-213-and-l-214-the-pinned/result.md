# L-215: result

Status: record.

Built, uncommitted. `node scripts/stack.mjs test L-215 --only button,block-composer`: 689 passes, green. `--static`: 497 passes, green. Screen unlocked.

## Built, per item

1. `button.js` (the pinned end icon): judged in the layout's space, `offsetWidth`/`offsetHeight`/`offsetLeft` of the icon against the button's `clientWidth`/`clientHeight`; with no box (`offsetWidth` and `offsetHeight` both 0) it keeps the state it had (`icon-end` is still set). Tests (button.test.js): label + end icon under scale .8, 1.25, zoom .75, 1.5 and rotate, at 10, 14, 22px, state and width equal to plain (zoom: state and the icon inside the button); shown from a hidden parent and a closed dialog, and in a container entering with a scale animation, frame by frame; an end icon pinned then made 3px tall, off the button or 1px wide loses `icon-end`.
2. Composer shown late (a hidden parent, `display: none`, a closed dialog) at 22px/22em and 14px/18em drops. The bar's resize observer refits when the row gets its box; a separate observer on the model button's own box was built and cut: nothing held it (green with it gone). The model button's children are observed (item 6).
3. A dropped model button with a leading icon: `composer.css` hides the leading icon in `:state(compact)` (`ui-icon:not(:last-of-type)`), so it is one cell, round, one H wide. Pick: the icon goes with the label (rather than dropping to a two-cell button). Test at 10, 14, 22px: one H wide down to a box of 8 times the size (this holds `flex-shrink: 0`), label and icon back when wide.
4. Sm icon-alone rules: a test mounts sm buttons (icon alone, a hidden second icon either side, label + end icon). Another button growing (a long effort name) drops the label (siblings observe). `#show` in `#syncModel`: the state is read before the next frame's fit.
5. The fit reads layout pixels: `offsetHeight`, `clientWidth`, and the room is `clientWidth` less the end icon's `offsetWidth` (a computed padding is unzoomed). Test: scale .8, 1.25, zoom .75 and 1.5 drop within one text size of plain.
6. Edges: no models menu (the button's own first text is the label); empty `aria-label` counts as none; no caret keeps its label (pick); children rewritten while compact are read again (MutationObserver on the model button's childList, `#syncModel`).
7. Sentences: manifest `model` part, `compact` state and `a11y.name`; composer.js header.

## Red before (each mutation in the engines named; `stack.mjs test ... --only` per run)

- Old viewport-rect box test: the composer's late-shown test is red in three engines; the scale/zoom test red in chromium and webkit with the fit's old rect (Firefox: see below).
- Pinned test cut to `return icon.offsetWidth > 1`: red in all three.
- Old sm `:only-of-type` selectors put back: red in all three.
- `flex-shrink: 0` deleted, the leading-icon rule deleted: red in all three. `siblings` cut to the bar: red in all three. `#show` removed from `#syncModel`: red in all three. No-caret guard, empty-name rule, rewrite observer, no-menu branch each removed: red in all three.
- The pinned test with the late-shown button test: the button-only revert (old box test) is red in the late test in all three.

## Picks

The leading icon is hidden when compact; a caret-less button keeps its label; the cut `late` observer; `room` from the end icon's width. Not confirmed.

## Found, left

- Firefox at `zoom: .75`: a zoomed `ui-button` lays out 16px tall where a control is 22.5, so the label never drops there (the room is more than the height). The fit is right in Firefox's own space, so the zoom equality is held in Chromium and WebKit only (the scale cases in all three).
- An old probe script `mut.py` in the scratchpad (the reviewer's L-210 mutations) was run by mistake once and overwrote `composer.css` in the main checkout with an older copy; rebuilt from HEAD plus this layer's rule, diff checked.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-215, 2026-12-08, the user's "Yes, build fixes").** The pinned end icon's test compares layout pixels (`offset*` against `client*`) and keeps the state while the button has no box, so a label and end icon keep their width under an ancestor scale or rotate, and under zoom in Chromium, in a container shown late or entering with a scale animation (red on the old test in three engines; in WebKit some sizes still lose the end icon under zoom below 1, see its review; the composer's fit under zoom is held in Chromium and WebKit only: Firefox lays a zoomed button out 16px tall at `zoom: .75`, and the composer never drops there). The composer's fit reads layout pixels; a composer shown late (hidden, `display: none`, a closed dialog) drops at 22px/22em and 14px/18em; a dropped model button hides its leading icon, so it is one round cell (a pick); a model button with no models menu drops; an empty `aria-label` counts as none; a button with no caret keeps its label (a pick); a page's rewrite of the button's children refits (a MutationObserver). Each new test red under its mutation, most in three engines; the sm icon-alone rules, `flex-shrink: 0`, the sibling observes and `#show` now held. No observer on the model button's own box (one stayed green when removed). Sentences corrected. In `green-95`; not reviewed.

- **The review of L-215 (2026-12-08, at b4aa7df6)** failed it. Blocking: in WebKit `offset*` under zoom are off by up to 2, so the pinned test's 1px tolerance fails: 8 of 528 buttons lose `icon-end` (sm at zoom .75, md at 10px and zoom .8), and once a mutation lands the state flips every frame (22px sm, root zoom .75: 104 ↔ 124 wide); Chromium 0 of 1,584, Firefox 2 of 528 (zoom .5, sm at 10 and 11px), 73ca15af~1 0 in WebKit; the zoom test mounts md at 10, 14, 22px only. A regression in three engines: with no models menu the block keeps a stale label (`#label` read only in `#syncModel`, the new observer `childList` only), so a page writing the label's text node in place gets the old `aria-label` when narrowed and the old label written back when widened; written while compact, the row overflows by 61px until a resize. A full check in a clone, 8,543 passes. Holds: 26 button shapes × 91 configurations equal the base in three engines; late shows (18 cases an engine); the composer sweep under scale; six page rewrites settle; mutations red. Notes: at 10px and 13em the label no longer drops (whole-pixel reads, 14 against 14); Firefox under zoom (old, the kit's geometry); unheld: `offsetLeft >= -1`, the fit's coordinate space under scale (the 1em tolerance is the fault's size), `room0 > 0`, `flex-shrink: 0`'s behaviour; old: a leading-icon model button is cut to one letter before it drops; sentences in `composer.js` ~162 and L-215's `result.md`. Its learning, for `kit/CLAUDE.md`: when a component compares `offset*` and `client*` to decide a state, sweep sizes and zooms in WebKit and allow its zoom rounding, because a failed test flips the state every frame.
