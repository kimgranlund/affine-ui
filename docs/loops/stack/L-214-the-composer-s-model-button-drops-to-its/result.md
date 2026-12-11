# L-214 result: the model button drops to its caret (D124)

Status: record.

## Built

- `composer.js`: the block measures the model button in the frame after a resize (a ResizeObserver on the bar and its other buttons, not on the model button, whose own size the drop changes) and after a model pick. It drops the label when the button is clipped (`scrollWidth > clientWidth`) and the room its label has (the button's box less borders and paddings, the end cell included in the padding) is under one control height (the button's own height). A dropped label is put back first and read again after the button's own mark has run (its observer is a microtask), so the read is always of the button with its label; there is no hysteresis, since the restored width does not depend on whether the label was dropped.
- Dropped: the label's text node is emptied (kept as a reference, so a pick writes into it), the button gets `aria-label` = the model's label and the block's new state `compact` is on. The accessible name is an `aria-label` the block writes, only where the author wrote none (an author's is never replaced or removed). Picked over keeping the text in the tree unpainted: `ui-button` reads text to tell an icon alone, so the emptied row is what makes it `:state(icon-only)`.
- `composer.css`: under `:state(compact)` the model button does not shrink further (`flex-shrink: 0`). Its shape is the button's own `:state(icon-only)`, so the composer's round rule applies: **round** (pick; no new rule).
- Manifest: state `compact`, the `model` part's sentence and the name sentence.
- `site/news.mjs`: not changed; its newest entry is 0.39.0, which the check holds there.

## Picks (not confirmed)

- Drop when clipped and under one H of room (D124's reading); a label that fits whole is never dropped.
- Caret-only is round; `compact` is a state of the block (not the part); the name is an `aria-label`.
- The fit runs in the next frame, so a resize shows one frame of the old state at most; the state follows `settled` only for the second half (the restore read), not the frame.

## Tests (`kit/test/block-composer.test.js`), red without the drop (`#drop` made a no-op), chromium, firefox and webkit

- At 22em, at 10, 14 and 22px: dropped to its caret and named, or the label has a control's room, ends before the caret and the row does not overflow. Red in all three engines at 22px (room 3.7px against 62, the WebKit squeeze reproduced in Chromium and Firefox too at this width).
- Narrowing from 28em to 12em: the label drops at some width, the button is one H wide and tall, round, the caret inside, name = label, ends before the effort button, row inside the box. Red in three engines.
- Widening restores label and removes the name; a pick while dropped renames it; a smaller text size in the same width restores it. Red in three engines.
- An author's `aria-label` stays through drop and restore. Red in three engines (never dropped).
- At 14px in a wide box: whole, not compact (unchanged; green before and after).
- The old model-name test skips a width at which the block is compact.

Run: `node scripts/stack.mjs test L-214 --only block-composer` green (596 passes), `--static` green (497). The screen was not locked; WebKit ran.

## Left

- A row too narrow even for the caret alone still overflows: measured, with the long-name fixture, from 11.5em at 10px, 16.5em at 14px and 21.5em at 22px (three engines), so 22em at 22px is just inside.
- Not looked at on screen (no screenshot). The compact button's pre-script look is unchanged (the label is drawn until the script runs).
- Q42 can be closed (D124 answers it).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The model button at narrow widths (L-214, D124, 2026-12-08, the user's "Drop to the caret").** When the model button's label, cut with an ellipsis, would have less than one H of room, the block empties it and the button is its caret alone, round (`ui-button`'s `:state(icon-only)`), named by an `aria-label` of the model's label (an author's own kept); the block takes `:state(compact)`; a resize, a model pick or a smaller text size brings the label back (a ResizeObserver; one frame of the old state may show). Five tests, four red without the drop in three engines (the squeeze was in Chromium and Firefox too at a 22em composer, 22px text). Picks, not confirmed: the one-H threshold, round, the state on the block, `aria-label`. Left: a row too narrow for the caret alone still overflows (with the long-name fixture below 11.5em, 16.5em and 21.5em at 10, 14 and 22px); before the script the label draws as before; not looked at on screen. In `green-94`; not reviewed.
