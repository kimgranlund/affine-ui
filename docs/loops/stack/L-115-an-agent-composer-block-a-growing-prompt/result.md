# L-115 result: an agent composer block

Status: record.

## Built

`block-composer` (`kit/blocks/composer/`): a chat composer made of kit parts. A box (the flush ground and edge of a text control, the surface radius, one inset of padding, so the nested buttons are concentric) holds a `ui-textarea` that grows with its text, with its border, ground, ring and handle taken off, over one row of small buttons: add (a menu of tools, each with an icon, a label and a quiet description), the model button (a radio menu of models, the chosen one marked), the effort button (a `ui-popover` with the stop's name, a Reset button and a stepped `ui-slider`), a dictate toggle, and a round primary button that is the voice button while the text is empty and the send button once there is text. The ring is drawn around the whole box while the text has focus.

Events: `submit` (`{ text, model, effort }`, Enter or send; Shift+Enter breaks the line; cancelable, does not bubble), `tool` (`{ value }`), `dictate` (`{ active }`, toggles `aria-pressed`), `voice`. Props `model`, `effort` (the stop's index), `efforts` (the stops' names). States `empty`, `multiline`, `dictating`, `open`. Nine keymap rows. Thirteen public properties, every length a token line or an em fallback.

Also: `kit/blocks/registry.ts`, `kit/test/block-composer.test.js` (listed in `kit/test/suite.js`), a "Composer" section on `demo/index.html` (CSS link, nav link; `demo/demo.js` gained the define import and a line that prints each event), and seven Phosphor icons in all three weights in `demo/icons.js` (microphone, waveform, arrow-up, caret-down, paperclip, image, pencil-simple; paths fetched from the same @phosphor-icons/core 2.1.1 files the others came from). The demo's models are the user's: Claude Opus 5.5 (chosen), Sonnet 5.5, Haiku 5.5, Fable 5.2; carets are `<ui-icon name="caret-down" size="sm">`.

Seen in headless Chromium at 14px, light and dark, on the demo: the box at rest, with text (ring around the box), the tools menu open (icon, label, muted description), the models menu open (dot on the chosen model) and the effort panel open (name, Reset, slider). Screenshots: `shots/`.

## Picks, not confirmed

- Model and effort are two adjacent quiet buttons, not one: a `ui-popover` anchors to one `for` button, and a second popup on the model button would open with the menu. The effort name is in the muted role.
- The model menu's items are radio items, drawn with a dot, not a tick.
- A description is a plain `span` after the label (menu-item's manifest refuses a `data-part` there, and it is out of this layer's scope), on the row's one line.
- `submit` does not bubble (a form around hears no `submit`), is cancelable, and clears the text and refocuses it unless cancelled.
- The voice button fires `voice`, no detail; the brief named no event.
- The block gives each part button an id and each popup a `for` when missing; it owns the model and effort buttons' first text node.
- Bottom-row buttons are `size="sm"` (nested controls); the send and voice buttons are circles by a 50% corner.
- No `disabled` prop; no cap on the text height (a capped text area takes two Tab stops in Firefox).
- `kit/choices.ts` is untouched: it has no option for a layer. `kit/test/index.html` is untouched: it links components only and blocks' tests load their own CSS.

## Left

- `demo/demo.js` (outside the listed scope) was edited for the define import, the one line a demo element needs.
- Not driven: touch, a real IME, a screen reader, rtl, Firefox and WebKit screenshots, 10px and 22px screenshots (the geometry test measures them).

## Found

- An icon-only small button is two borders wider than tall (22 by 20 at 14px; 14 by 12 at 10px, where the glyph is wider than the nested height). The composer's round buttons are made square by `aspect-ratio: 1` with `min-width: 0`; the add and dictate buttons keep the button's own width. `ui-button`'s CSS is L-100's and is untouched.
- A `ui-popover` requires `for` and refuses `data-part` children, so the effort panel is written `for=""` (the block fills it) around one plain `div` holding the three parts.

## Check

`npm run check:static`: all checks passed, no FAIL, no skip. `node scripts/check.mjs --only block-composer`: every block-composer line passes in Chromium, Firefox and WebKit (geometry, nine more tests, nine keymap rows, props, headless, reach); the only FAILs of its last run were `kit/catalog.json reads` (kbd and tag patterns, another layer's) and two site lines, none from these files. The full `npm run check` was not run.
