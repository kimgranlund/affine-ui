# L-218 result

Status: record.

Built K3 (D126). `kit/core/modal.js` (new) exports `behindModal(el)`; `dismiss.js` imports it and its Escape handler takes the topmost `escape` layer that is not behind a modal, passing others over untold and unprevented. `kit/CLAUDE.md`'s core line lists `modal.js` (edited in place).

Proof: five new tests in `kit/test/dismiss.test.js`, real Escape presses. Red without the fix in Chromium, Firefox and WebKit: a layer outside a modal (focus and outside off); two modals in both DOM orders, a layer in the lower one; focus on the body. The two "layer in the top modal takes Escape" tests are green before and after (they guard against over-reach). The existing test at the one-modal case stays green.

Picks: with several open modals holding the focus, the innermost holder is the one no other holder sits inside; `dialog:modal` is the open-modal query.

Left: K4 (agent.js) imports `behindModal`; not built here.
