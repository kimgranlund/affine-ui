# L2 dialog-recipe: result

**Built** (only L2's files): `kit/core/dialog.js` (`openDialog`, its header is the surface), `kit/recipes/dialog/dialog.css`, `kit/recipes/dialog/dialog.manifest.ts`, the recipe in `kit/recipes/registry.ts`, `kit/test/recipe-dialog.test.js` (12 tests, it links `dialog.css` itself).

**Manifest surface:** element `dialog`, selector `dialog.dialog`, script `kit/core/dialog.js`, export `openDialog(dialog, { modal = true } = {}) → Promise<string>`. Children, all by author: heading (h2, named by the dialog's aria-labelledby), description, the body, actions (`form method="dialog"` of `ui-button type="submit"`). Tokens `--border --dialog-padding --dialog-radius --line-title --page-margin --row-gap --surface-padding --text-title`; colours bench, edge, ink, muted. Thirteen properties `--recipe-dialog-{padding, radius, gap, border-width, border-color, bg, fg, heading-font-size, heading-line-height, heading-font-weight, description-fg, actions-gap, inset}`, each fallback the card's (`inset` is stack's `--page-margin` fallback, 2.375em). a11y: role dialog, Escape and Tab the browser's.

**Escape with a ui-select open in a modal** (measured, Chromium, Firefox and WebKit, asserted in the test): the first Escape closes the list only: the select cancels its keydown, so no engine sends the dialog a close request. The second closes the dialog and resolves `''`. The list is a `popover="manual"` shown after the dialog, so it sits above it in the top layer (`elementFromPoint` hits the option) and a click picks. No select change needed; written in the manifest's notes.

**Also measured:** a dialog removed while open fires no `close` and stays `open` in all three; put back it is open and not modal, and the promise resolves at its next close (`close` is a task of its own, which Chromium ran after two timers). All three engines restore focus after a modal dialog even when focus had gone to body; they do not for a dialog opened with `show()`, so the helper's focus return is proved on that path.

**Proofs, final:** `npm run check:static` and `node scripts/check.mjs --only recipe-dialog,button,select,card`, both exit 0: static 135 pass, only the two `stale` publish lines; the partial run 285 pass, 0 FAIL, 0 skip, 50 lines in each of chromium, firefox and webkit. New lines: `kit/recipes/dialog: the manifest matches dialog.css and kit/core/dialog.js`, `<engine>: recipe-dialog without the tokens lays out as with them at 16px`, and the 12 tests per engine.
**Red runs** (each then restored from a copy, diffed clean):
- A: padding without `- border`, max width `100% - inset`, actions-gap fallback 1em, no type guard, no returnValue reset, no open guard. Red in all three: the three F tests (10, 14, 22), the viewport test, Escape, second call, the TypeError test (an object shaped like a dialog), the headless line, and the static manifest line.
- A2: focus return off. Red in all three: the not-modal focus test only (the modal one stays green: the browser restores it).
- B: resolve `''` always, `modal` default false. Red in all three: the click, Escape, both focus tests, second call, modal false, the select test, the removal test.
- A first B run hung the suite (an unbounded `await done`): every await of the helper is now bounded at 2 s.

**Where I left the plan, and why:**
- The "focus on the opener" proof has two tests: the modal one (the plan's) cannot fail with the helper's focus code removed, because engines restore it themselves; the second, not modal with the focused button removed, is what proves the helper.
- Added beyond the plan: colours (bench, edge, ink, muted), border width, the viewport inset and overflow, `returnValue` cleared on open, InvalidStateError for a dialog out of the document.
- `dialog.dialog > * { margin-block: 0 }`: the gap spaces the children, a body `p`'s UA margins would add to it. `display: flex` is on `[open]` only, so the UA's closed `display: none` holds.
- The select test is red only through the helper (modal off); its z-order and Escape halves were not broken alone, since `select.js` is not in my files.

**For the orchestrator to fold:**
- demo/index.html: a card in Recent builds, "Dialog recipe": "A native `<dialog class=\"dialog\">` with the card's dialog look. `await openDialog(el)` opens it and resolves to the button pressed, or '' on Escape; focus goes back." Link `../kit/recipes/dialog/dialog.css` after button.css (the page-links line requires it once the markup is there). demo/demo.js: `import { openDialog } from '../kit/core/dialog.js'` and a ui-button that opens the dialog and prints the answer.
- kit/CLAUDE.md, the core tree: `core/dialog.js      openDialog: the dialog recipe's script (kit/recipes/dialog)`.
- docs/decisions.md D28 as planned. docs/STATE.md Known gaps: the "Not covered" line below.

**Not covered:** screen readers; real touch; a nested dialog or a dialog over a dialog; `closedby` and backdrop clicks (none by choice); the `::backdrop` look (the browser's); older engines; the full `npm run check` (the gate's).

## Fix after review

- `openDialog`: each call keeps a waiter; a reopen of a closed dialog hands the dialog's `returnValue` to the earlier waiters before it resets it, and a `close` event that arrives while the dialog is open again is ignored by the newer call. `d.close('first'); openDialog(d)` gives 'first' and a pending second; a page's reopening `close` listener no longer turns 'one' into ''.
- `dialog.dialog[hidden]` hides the root when open. Sentences corrected (InvalidStateError is for modal only; inset note); the card's "In the form" link dropped.
- Tests, each red on the old code and green on the new in Chromium, Firefox and WebKit: close then reopen; an iframe's dialog (brand check, red with `instanceof`); a failed open leaves no `close` listener (red without `stop()`; seen by counting add and remove calls); `hidden` on an open root.
- `node scripts/check.mjs --only recipe-dialog,button,select,pages` exit 0 with no FAIL or skip; `npm run check:static` exit 0.
