# L-224 result: Fit M3, the composer's fit on core/fit.js, and the review of L-216's composer notes

Status: built.

Built (`kit/blocks/composer/composer.js`, its manifest, `kit/test/block-composer.test.js`):
- The model button's drop is `this.use(fit, { mutations: null, observe: the bar and its direct buttons (the model button included), when: a signal #syncModel bumps, neutral: #show then the model button's settled, read, write })`. `read` is L-216's room against the height from `lengths()`; it gives true (drop), false, or undefined (no box, or a button not yet defined). `write` drops on true; `neutral` has already put the label back, and fit writes every verdict (L-248), so there is no band. The block's own `requestAnimationFrame`, `ResizeObserver`, `#fitRun` and `#fit()` are gone; its `MutationObserver` stays only to adopt the page's label.
- The manifest's `compact` sentence names the refit and `settled`.
- Review notes: the code comment that said whole pixels "dropped" a label short of a control now says they kept it; the 10px test's title ends "and dropped at 13em". No-menu button: a text node the page prepends while dropped is the label (any non-blank text found while dropped is the page's); the old label is no longer written back beside it.

Reds (stack test, `--only block-composer`, against the old composer.js; three engines each): the letter-spacing test (a one letter label, a row with 4px of slack, a class of `letter-spacing: 1em` on the model button: dropped only once fit watches the button), `settled` after two frames reads `compact` (and whole after widening), and the prepended text. The drop-point test is a hold, green on the old code; mutations of the threshold (`room < height * 1.3`, `* 0.97`) are each red in Chromium, Firefox and WebKit (`* 1.3` at "the room follows the box one for one", `* 0.97` at "dropped a quarter pixel below it", and in the 10px test at 13em).
Last runs: `--only block-composer,button` 766 passes, `--static` 505, each green.

Picks, not confirmed: the guard for an undefined model button is "no verdict" (it refits when the button's size changes at define); no caret gives verdict false rather than none; the drop-point test finds the exact point from the measured room (the model button shrinks one for one) and tests a quarter pixel either side, and "whole again above it" holds there is no hysteresis.
Left: a class or style on the model button that changes no size (taking `letter-spacing` off a dropped button, which stays H wide) is not seen until something resizes, since the block watches sizes and not attributes (`mutations: null`, as the plan has it); the letter-spacing test holds only the adding. The old case of a page's text node prepended while whole (not dropped) was not touched.
