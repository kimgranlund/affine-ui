# index-fix: result

The review of `block-index` and the `preview` recipe (lane L8): four blocking findings and six more, each fixed or answered below.

## What changed

- **1. Covering its row.** `preview.css` now has four `@position-try` fallbacks after beside. Below and above are each narrowed to the room from the row's start edge (`max-width: 100%`). The same two then come capped in height at `calc(100% - gap)`. A bare `100%` never fits once the gap is added, in all three engines (measured).
  - The preview never covers its row while the viewport has room above or below it for its border and padding. This is tested at 360px with F 14 and 22, with the table indented 100px.
  - A press cancels a pending hover open.
  - A second click on Preview closes the preview, folded or beside.
- **2. Hover only beside: the orchestrator's pick from the user's words, not confirmed.**
  - Hover opens the preview only where it sits beside the row. The block shows it, measures it, and closes it in the same task if it folded.
  - Folded, the preview opens only by focus or by the Preview button.
  - Entering the preview clears both the pending open and the pending close.
- **3. Escape and inner layers.** While `:popover-open` or `dialog[open]` matches inside the preview, Escape belongs to that layer. Tested with a `ui-popover` and with a modal `dialog.dialog` opened by `openDialog`.
- **4. The tab stop inside a closed dialog.** A roving item is now a row with no `hidden` on or above it that is not `display: none` itself. A closed dialog no longer counts as hiding it, so the tab stop is written before `showModal()`.
- **5. Scrolling under a resting pointer.** A `pointerover` at the point of the last `pointermove` is ignored.
- **6. Revealing the row.** Focus that is not from a press calls `row.scrollIntoView({ block: 'nearest' })`.
- **7. A row scrolled out of view.** A capture `scroll` listener on the document closes the preview when its row leaves the viewport, or leaves any box that clips it.
  - Not an IntersectionObserver: in WebKit it reported nothing for a `tr` or its cell.
  - WebKit also undoes a `scrollTop` set within about 100 ms of `focus()`, so the test waits first.
- **8.** The sentence is now the coordinator's, about the touch tap in Chromium.
- **9. Unneeded `[hidden]` rules.**
  - `block-index > [hidden]`, `tr[hidden]` and `div.preview[hidden]` are removed. Nothing sets `display` on those parts, so the browser's own rule hides them, and no test could fail without the kit's.
  - `block-index[hidden]` stays and is tested. The test is retitled to what it reads.
- **10. A new number.** `--block-index-focus-offset: -2px` is a pick of lane L8: the ring's width, negated, not a derived length.
- **New tests.** One for a press outside closing the preview, and one for the quiet row after Escape.

## Not done, or not proven

- **Hover-only-beside (finding 2) stands until the user confirms it.** It is the orchestrator's reading of "a live preview beside the row you point at".
- **A real touch tap.** `drive` has no touch step, so the Preview button is driven by a mouse with the button forced visible.
- **Running out of room.** When the viewport has no room above or below for the border and padding, the engines still slide the preview over its row.
- **Two waits in the tests.** One waits 50 ms after a press before a script `focus()`, because focus inside the press's task counts as the press's. The scroll-out test waits 100 ms after `focus()` for WebKit.
- **Red first.** Every new assertion went red once with its guard removed, and the four that did not were re-fixtured until they did. The touch case of finding 8 is a sentence, not a test.
