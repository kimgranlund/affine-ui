# core-dismiss: the result

Lane L6 of `docs/loops/parity/plan.md`. Files: `kit/core/dismiss.js` (new), `kit/test/dismiss.test.js` (new), one name added at the end of `FILES` in `kit/test/suite.js`.
## Surface (the header)
`dismissable(layer, { anchor?, onDismiss(reason, event), escape = true, outside = true, focus = true }) → cleanup`, imports nothing.
- One stack per document. The parent is the topmost layer already on it that contains `anchor` (else the layer). A layer's subtree is the layer, its anchor and its children's subtrees, wherever they sit in the DOM.
- A dismissed layer leaves the stack at once, its children first, topmost first, each told with the same reason; its cleanup then does nothing. The file hides nothing: `onDismiss` closes.
- Escape: capture on the window, so it runs before a modal dialog's close; goes to the topmost layer with `escape` on; `preventDefault()` only. Ignored while composing.
- Outside (pointerdown, capture) and focus (focusin, capture): each layer whose subtree does not hold the press or the new focus is dismissed.
- A layer out of the document is dropped untold. The listeners go when the stack is empty.
## Proofs (Chromium, Firefox, WebKit; `node scripts/check.mjs --only dismiss`: 8 lines pass in each)
- Escape dismisses only the topmost of two stacked layers and is prevented, then the other; with no layer it is left alone.
- A > B > C: a press in C dismisses nothing; one in A outside B dismisses C then B, not A; one outside all dismisses A. On B's anchor B stays. `outside: false` keeps B while C goes.
- Focus: into the anchor or a child keeps a layer; leaving all of it dismisses it.
- A child layer outside its parent in the DOM counts as inside the parent, for a press and for focus.
- In an open modal dialog (`openDialog`), the layer takes Escape and the dialog stays open and modal; the next Escape closes it and `openDialog` resolves `''`.
- Cleanup and removal from the document take a layer off the stack.
- Red once: no `preventDefault` failed the Escape and modal lines; a subtree without its children failed the out-of-DOM child line. All three engines. Restored, 0 FAIL. `npm run check:static` green.
## Where I left the plan
- Layers with `escape: false` are passed over by Escape. The plan does not say. A child dismissed with its parent is told with the parent's reason.
## Not covered
- A layer outside an open modal dialog (inert behind it) still takes Escape first. `showModal` closes auto popovers, so this needs a manual popover or a non-popover layer. Not handled and not tested.
- Touch and pen presses (pointerdown is the same code path, but only a mouse was driven). Layers in a shadow root or in another frame.
