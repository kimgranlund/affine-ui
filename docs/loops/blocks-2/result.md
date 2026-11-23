# blocks-2: result

Lanes L10 `block-command` and L11 `block-nav-menu` of `docs/loops/parity/plan.md`. Built in `kit/blocks/command/` and `kit/blocks/nav-menu/`, each a class, a define file, a stylesheet and a manifest, both in `kit/blocks/registry.ts`, with `kit/test/block-command.test.js` and `kit/test/block-nav-menu.test.js` in `kit/test/suite.js`. No component, recipe or shared record was edited.

## What was built

**`<block-command>`.** A modal `dialog.dialog` (opened with `openDialog`) holding the author's `ui-combobox`, whose list part holds the commands as `ui-option`, alone or in `div[role=group][aria-label]`. The combobox keeps the filter and every list key. The block adds:
- `open()`, `close()` and `opened`, and an optional `[data-part="trigger"]` child whose click opens it.
- A plain `command` event on the block (bubbles, not cancelable), `detail { value, label, option }`, fired after the dialog has closed and focus is back.
- The Escape order: list, then dialog.
- Group headings drawn from `aria-label`, and a group with nothing shown marked `data-empty` and hidden.
- Focus back to what had it, or to the clicked trigger.

**`<block-nav-menu>`.** Role `navigation`, over the author's `ui-disclosure` items with native button summaries and `ul` panels of links. The block adds:
- One panel open at a time.
- Escape closing the panel and putting focus on its button.
- Focus or a press outside the open item closing it.
- A held Enter cancelled on a button summary.
- Styling of `aria-current="page"`.

## Picks (beyond the plan's words, not confirmed)

1. **The block hears a command itself.** (First built on the combobox's `beforechange`, which fires nothing when the value equals the text; the fix lane `blocks-2-fix` replaced it.) A click on a `ui-option` and the Enter on the option named by the text's `aria-activedescendant` are heard in capture on the block and stop there, so the combobox never makes its choice: the text is not rewritten and nothing is submitted under its name. The block closes, then fires `command`. It is a plain event, not cancelable, as the plan does not ask for the change-path style.
2. **Enter with no command active does nothing.** The combobox has no public way to set the active option, so the block does not make the first command active. Down, then Enter, runs the first. Enter with none active is cancelled so it never submits a form around the block.
3. **Escape.** With the list closed the block closes the dialog itself (`preventDefault`, then `close()`), so the combobox's "Escape clears the text" step is not reached. Typed text is kept until the next `open()`, which empties it by a property write (no event).
4. **A held Enter that ran a command** cancels every Enter keydown in the document until its keyup, so a button focus went back to is not pressed again. Held Enter repeats inside the dialog are cancelled.
5. **Trigger.** A direct child marked `data-part="trigger"`; its click is cancelled in the capture phase (so a native button with no type submits nothing). It gets `aria-haspopup="dialog"` unless the author wrote one.
6. **Focus return** goes to the clicked trigger, else the element focused at `open()`, when focus is in the dialog, on the body, or on an ancestor of the opener (WebKit puts it on an outer modal dialog).
7. **Widths and heights.** The dialog is `--shell-measure` (44F) wide, the recipe capping it one inset from the viewport edges; a group heading is a `::before` of the label size with one margin above the group. These are inputs of this lane, named in the manifest.
8. **`uses.recipes` is `["dialog", "drawer"]`**, because `check` names every recipe whose script (`kit/core/dialog.js`) is bundled and the drawer shares it.
9. **Nav menu: no arrow keys** (the APG makes them optional); Tab and the buttons' own keys only.
10. **Nav menu: the layer is the open item**, not the whole nav. Focus moving to another link or button of the nav also closes the open panel, a superset of "focus leaving the nav". A panel is an absolutely positioned box under its item, not a popover, so it stays inside a modal dialog but can be clipped by an ancestor with overflow.
11. **Nav menu: a disclosure that is not drawn is never the open one** (`hidden` above it, no box, or `visibility: hidden`: a class and a style count) and has no layer, so it can never take the Escape focus. The command palette reads only the author's `hidden`, as the combobox does.
12. **Counter-examples: none (NOT DONE as the brief asked).** The validator does not look inside a block (`layer-tag`), so a counter-example could not fail; `counterExamples` is `[]` in both manifests. `a11y.keymap` is not written (no check runs a layer's keymap); the keys are driven in the two test files.
13. **Two weights, 500 and 600, written in the stylesheets** (both are properties in the manifests, so a page can change them). `--block-command-group-font-weight` is 500: a group heading is a label, and 500 is the kit's label weight (the field's label, the button, the index heading, the kicker). `--block-nav-menu-current-font-weight` is 600: the current page is an emphasis, and 600 is the kit's emphasis weight (card, dialog, drawer and item headings, the type roles). No token holds either: `tokens/type/` sets them on the type roles, not as values, so a block that wants one repeats the literal as the components do.
14. **`z-index: 1` on a nav-menu panel.** The panel is an absolutely positioned box under its item, not in the top layer, and the items after it are positioned boxes too (`li` is `position: relative`) that paint later in tree order; without a layer value the panel would sit under the next items' links. 1 is the least that does it. It is a stacking order, not a length, so no token; nothing else in `kit/` sets a `z-index`, and a page that needs the panel over something else sets it on the panel.

## Found

- **Combobox filter is a prefix match** (text or value starts with the text). A palette command whose words are not at the start is not found by a later word; give it a `value` that starts with the keyword. A substring filter needs the combobox changed. Not done: "do not edit a component's files".
- **Combobox draws no group labels**; the block does, from `aria-label`.
- **A stale `close` event reopens trouble.** `dialog.close()` fires `close` in a later task. If the palette is opened again before it arrives, the block's handler would close the new session's list; it now returns when the dialog is open again. Found by a red test, not a probe.
- **Tab in WebKit.** Playwright's WebKit is Safari at its default setting, where plain Tab skips native links and buttons and Option+Tab reaches them (the cause is Safari's "Press Tab to highlight each item" setting, not the test build). The first nav-menu run gave each fixture element `tabindex="0"` to get round it; the fix lane (`docs/loops/blocks-2-fix/result.md`) removed those and presses Option+Tab in WebKit, so the fixtures are real markup.
- **Scratchpad.** Backups, logs and a mutation script were written to the session scratchpad, outside the worktree. Another session had overwritten a first `mut.py` there, so a unique subfolder was used.
- **An opener of the page's own that opens the palette from an Enter keydown** moves focus into the text during that keydown. The page should cancel that keydown; the trigger part does not need it (a native button's click comes from the keypress, a `ui-button`'s from its own `press`).
- The nav menu's reach lines needed two examples (hover, focus-visible) to reach `--block-nav-menu-hover-bg` and the focus properties.

## Red, then green

Each mutation was one edit, run with `node scripts/check.mjs --only <block>`, red in Chromium, Firefox and WebKit unless said, then reverted. The test names are shortened.

`block-command`:
- Drop the `!active` Enter guard (fixture with a real submit button): "Enter with no command active" red. `event.repeat` alone was redundant (green when dropped) and was removed.
- Opening with `combobox.open = true` at once, with no wait for `settled`: green in three engines once the stale-`close` guard was in, so the wait and its polls were removed.
- Drop the Escape branch that closes the dialog: "Escape closes the list, then the palette" red.
- Drop the `dialog.open` return in the `close` listener: "held Enter" red in Chromium, "open() and a click" red in Firefox and WebKit.
- Drop the group `data-empty` write: the filter, hidden-group and added-after-connect tests red.
- Drop the click `preventDefault`: "open() and a click on the trigger" red (a native button submits the form).
- Drop the document-level Enter swallow: "a held Enter that ran a command does not press the button" red; drop the keyup release: that test and "held Enter" red.
- (Superseded by the fix lane: there is no `beforechange` listener now.)

`block-nav-menu`:
- Drop the `input` capture `closeOthers`: "one at a time" red (a click that does not move focus).
- Drop the held-Enter guard: "a held Enter on a button presses it once" red.
- Drop the hidden filter in `openOnes` (the `hidden` attribute), the box test, or the `visibility` test of `drawn`: "a hidden item is never the open one" and "an open item hidden by a class, a style or visibility" red.
- Drop `a[href]` from the `[hidden]` rule of the stylesheet: the hidden-link test red.
- Drop the `addedNodes` branch: "one at a time" red (markup that arrives open).
- Drop the Escape summary focus: "Escape closes the open panel" and the modal dialog test red.
- Set the layer's anchor to the panel: "Enter and Space on a button open its panel" red.

## Not done, not verified

- No mutation was run for the opener focus restore, the RTL tests, or the geometry tests' individual assertions; they hold many assertions and none was mutated alone.
- No counter-example in either manifest (the validator does not look inside a block, so none could fail).
- The reach and headless lines see the palette closed (the example) or the dialog `open` (not modal); nothing measures the list under the box in them.
- Real touch, a screen reader and a real Safari were not used. WebKit is Playwright's, where a click on a button does focus it differently from Safari; the block remembers the clicked trigger for that.
- The full `npm run check` was not run (other lanes share the machine). Run: `npm run build`, `npm run check:static` (exit 0), and `node scripts/check.mjs --only block-command,block-nav-menu,combobox,listbox,disclosure,conformance,site` (exit 0, 133 passes in each engine in the final run, 3 `stale` lines for the published pages).
