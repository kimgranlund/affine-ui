# displays-fix: the lane's result

The review of `displays` (F6) failed on two blocking findings. This lane fixes both and the six notes, with each new assertion red once (a break of the fixed code, or today's code), then green in three engines.

## Fixed
1. **Avatar, lazy image.** In the fallback state the image is unseen (`opacity: 0`) and keeps its box over the fallback (absolute, inset 0), so a `loading="lazy"` image is fetched. Tested in the viewport and after a scroll into view, with a CDN url that check routes locally (a query per test, so no cache answers it).
   A load now counts once `img.decode()` resolves for the src the image holds. A viewBox-only svg has no natural width in Chromium, so `naturalWidth > 0` cannot tell it from a broken image. `settled` holds that answer once the image has arrived.
2. **Splitter, text selection.** While a drag is held the document's `selectstart` is cancelled. WebKit selected across the panes before; now nothing is selected during or after the drag, and a drag inside a pane still selects.
3. **Untested guards.** Each now has a test: a second pointer's move, a move with the primary button up, a lost capture.
4. **touch-action.** A test reads it: pan-y side by side, pan-x stacked.
5. **Avatar guards.** The connect read is asserted in the same task. A synthetic `load` on a broken image must leave the fallback on. Each fails alone when broken.
6. **Progress dash.** A frame test compares the dash lengths at 16px with and without the token files.
7. **Splitter panes.** The element is a grid of three tracks sized on the element, so a pane's own font size, padding or border moves nothing. Tested with 32px panes, with and without the tokens.
8. **Splitter padding.** A drag reads the element's content box. Tested with `padding: 0 20px` and a 3px border.

Sentences: the avatar's connect sentence, the splitter's `ends` line ("to the last step at or under max"), and 18 beforechange rows in `docs/loops/displays/result.md`.

## Picks, not confirmed by the user
- The splitter's kind is `group`, where the plan's list says displays take `part`. A non-layout kind would make the validator refuse native controls in a pane.
- `imperative` is a third reason for the splitter's actions, beyond the plan's `drag` and `step-key`.
- Ink on track, the avatar's fallback text, is a colour pair the contrast list does not hold. APCA: Lc 74.4 in light, −81.0 in dark (WCAG 2: 11.42 and 7.86). Light is just under the body threshold of 75 and over the 60 for other text.
- The splitter is a grid (it was flex), and the unloaded avatar image is unseen rather than undrawn.

## What core or the gate got wrong
- `naturalWidth` is 0 in Chromium for a loaded svg with a viewBox and no size.
