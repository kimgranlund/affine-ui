# core-live: the result

Lane L7 of `docs/loops/parity/plan.md`. Files: `kit/core/live.js` (new), `kit/test/live.test.js` (new), one name added at the end of `FILES` in `kit/test/suite.js`, one rule in `tokens/reset.css`. `npm run build` rewrote `demo/dist/demo.html`, which inlines reset.css.

## Surface (the header)
`announce(message, { politeness = 'polite' }) → Promise<void>`, imports nothing. Any other politeness rejects with a TypeError.
- One `<div data-kit-live aria-live aria-atomic="true">` per politeness per document, made on first use, never removed. reset.css hides it visually (a clipped 1px box; every value 1px or less).
- Place: the end of the innermost open modal `<dialog>` that holds focus (else the last modal in document order), else body. It is placed again at that dialog's `close`, so it moves out, or into the next modal still open. A move empties it first.
- Write: the region is emptied at the call, and the text is set one task later; then the promise resolves. A repeat is a new text node. A later call replaces an earlier message that has not been written yet.

## Proofs
- Suite, Chromium, Firefox and WebKit (`node scripts/check.mjs --only live`: 5 lines pass in each). Text, attributes and a box of 1px or less, in body. One region reused. A repeat empties the region and adds the same text again (MutationObserver). The assertive region and the TypeError. With a modal open, the region is inside it and holds the text, and goes back to body empty at close. With two nested modals, it goes into the inner one, then the outer, then body.
- Chromium accessibility tree (CDP `Accessibility.getFullAXTree`, a probe outside the repo): the text is in the polite node; the assertive node holds its own text; with a modal open, the moved region is in the tree. As a negative control, a region left in body and the assertive region (not moved) drop out of the tree.
- `tokens/reset.css loads alone` passes. `npm run check:static` is green after `npm run build`.
- Red once: never moving into the modal failed both modal lines; writing only on a change of text failed the repeat line. All three engines. Restored, 0 FAIL.

## Where I left the plan
- The AX tree is read by a probe, not by `check`: the suite page has no CDP, and `scripts/` is outside this lane. The probe script is not committed.
- Only the region being written moves into a modal; the other politeness moves at its next call, or at a close.

## Not covered
- A real screen reader: whether a repeat or a moved region is spoken. Firefox's and WebKit's trees. A page without reset.css shows the region.
