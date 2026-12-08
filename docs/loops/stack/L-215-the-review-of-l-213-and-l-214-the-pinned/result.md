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

- Old viewport-rect box test: late-shown test red in chromium, firefox, webkit (with the late observer also gone); the scale/zoom test red in chromium and webkit with the fit's old rect (Firefox: see below).
- Pinned test cut to `return icon.offsetWidth > 1`: red in all three.
- Old sm `:only-of-type` selectors put back: red in all three.
- `flex-shrink: 0` deleted, the leading-icon rule deleted: red in all three. `siblings` cut to the bar: red in all three. `#show` removed from `#syncModel`: red in all three. No-caret guard, empty-name rule, rewrite observer, no-menu branch each removed: red in all three.
- The pinned test with the late-shown button test: the button-only revert (old box test) is red in the late test in all three.

## Picks

The leading icon is hidden when compact; a caret-less button keeps its label; the cut `late` observer; `room` from the end icon's width. Not confirmed.

## Found, left

- Firefox at `zoom: .75`: a zoomed `ui-button` lays out 16px tall where a control is 22.5, so the label never drops there (the room is more than the height). The fit is right in Firefox's own space, so the zoom equality is held in Chromium and WebKit only (the scale cases in all three).
- An old probe script `mut.py` in the scratchpad (the reviewer's L-210 mutations) was run by mistake once and overwrote `composer.css` in the main checkout with an older copy; rebuilt from HEAD plus this layer's rule, diff checked.
