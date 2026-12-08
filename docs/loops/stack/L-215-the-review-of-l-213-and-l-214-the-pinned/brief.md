# L-215: The review of L-213 and L-214: the pinned end icon in one coordinate space, a composer shown late, a dropped model button with a leading icon

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/button`, `kit/test/button.test.js`, `kit/blocks/composer`, `kit/test/block-composer.test.js`.

## What to build

From the review of L-213 and L-214 (`docs/STATE.md`, "The review of L-213 and L-214"). Each fix proven by a test red before it, in the engines where it can be.

1. **Blocking (L-213), `kit/components/button/button.js` ~94.** The pinned end icon's test compares `getBoundingClientRect()` (viewport pixels, zero with no box) with `clientHeight` (layout pixels). Under an ancestor `transform: scale(.8|1.25)` or `zoom`, in a container entering with a scale animation, and on the first frames after a show from no box (closed `dialog`, `[popover]`, `hidden` parent), a labelled button with an end icon loses `icon-end` and grows (86 where 80 at 14px md). Compare in one coordinate space (`offset*` against `client*`) and give no verdict while the button has no box (keep the last state, or decide again once it has one). Tests: under an ancestor transform and zoom, and in a container shown later (and one entering with a scale animation), the label + caret button keeps its width and `icon-end`, three engines. Also hold the height and inside-the-box clauses: a mutation of line 94 to `return r.width > 1` must go red.
2. **Blocking (L-214), `kit/blocks/composer/composer.js`.** A composer first shown at a narrow width (in a closed dialog, under `hidden`, `display: none`) never drops its label (22px, 22em: 3.8px of room against 62; WebKit paints "C…" over the caret), since the first fit read the button with finding 1 active and nothing refits: the model button is not observed. Fix 1 may clear it; still observe the model button (or refit when it changes size) so a late correction refits. Test: a composer shown late at 22px/22em and 14px/18em drops, three engines.
3. **Blocking (narrow, L-214), `composer.css` ~45.** A model button with a leading icon (`ui-icon` + label + caret, accepted by the validator), dropped, is two cells (58px at 14px) and `flex-shrink: 0` holds it, so the row overflows from 18.5em and the voice button ends 20px outside at 17em. Make a dropped button with a leading icon not push the row out (e.g. drop to one cell, or let the rule apply only where the button is caret-alone, or hide the leading icon when compact: pick and say). Test it, and hold `flex-shrink: 0` itself (deleting it must go red).
4. **Unheld lines, a test each that bites:** `button.css` ~141-142, the sm icon-alone rules (the old `:only-of-type` selectors put back must go red: mount sm buttons); `composer.js` ~233's sibling observes (cut to the bar alone must go red); `#show` in `#syncModel` (~112).
5. **The fit's rect (`composer.js` ~150-153)** mixes a viewport rect with layout paddings and `offsetHeight`: put it in one space as in 1 (under `scale(.8)` the label drops at 20em where 19em plain; Firefox at `zoom: .75` never drops).
6. **Edges:** a model button with no `models` menu never drops (`#node` set only in `#syncModel`): it should drop too; an author's `aria-label=""` leaves a dropped button with no name (treat empty as not written); a model button with no caret drops to an empty button (keep its label then, a pick: say so); a page that rewrites the button's children while compact keeps `compact` and the old `aria-label` until a resize (refit on a child change).
7. **Sentences:** `composer.manifest.ts` ~59 to: "When the row has no room the label is dropped; a button whose row is then its caret alone is round, one H wide; it is named by an aria-label the block writes unless the author wrote one (D124)." The `compact` state's `means` and `a11y.name` get the same "unless the author wrote one".

Not in scope: an icon hidden by a rule in a layer below `kit` (old, recorded). Build, run `node scripts/stack.mjs test L-215 --only button,block-composer` and `--static`, and write `result.md` beside this brief (picks, what was red before and in which engines, what is left).
