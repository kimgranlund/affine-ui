import { defineBlock } from '../../manifest.ts';

const TOOL = (value: string, icon: string, label: string, note: string) => `<ui-menu-item value="${value}"><ui-icon name="${icon}"></ui-icon>${label}<span>${note}</span></ui-menu-item>`;
const MODEL = (value: string, label: string, note: string) => `<ui-menu-item type="radio" value="${value}" data-label="Claude ${label}">${label}<span>${note}</span></ui-menu-item>`;
/** A caret is written at the small size; the other icons take the button's. */
const ICON = (name: string) => `<ui-icon name="${name}"${name.startsWith("caret") ? " size=\"sm\"" : ""}></ui-icon>`;
const CHIP = (name: string, size: string) => `<span class="chip"><ui-icon data-part="media" name="file"></ui-icon><span data-part="name">${name}</span><span data-part="meta">${size}</span><button type="button" data-part="remove" aria-label="Remove ${name}"><ui-icon name="x"></ui-icon></button></span>`;
const COMPOSER = (attrs = ' model="opus" effort="1" efforts="Low,Medium,High"', attached = '') => `<block-composer${attrs}>`
  + attached
  + `<ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything" rows="1"></ui-textarea>`
  + `<div data-part="bar">`
  + `<ui-button data-part="add" variant="quiet" aria-label="Add">${ICON('plus')}</ui-button>`
  + `<ui-menu data-part="tools" aria-label="Tools">${TOOL('files', 'paperclip', 'Add files', 'Upload from your computer')}${TOOL('search', 'globe', 'Web search', 'Find current information')}${TOOL('image', 'image', 'Create image', 'Describe what you want')}${TOOL('sketch', 'pencil-simple', 'Sketch', 'Draw an idea')}</ui-menu>`
  + `<ui-button data-part="model" variant="text">Claude Opus 5.5${ICON('caret-down')}</ui-button>`
  + `<ui-menu data-part="models" aria-label="Model"><div role="group"><span data-part="label">Claude</span>${MODEL('opus', 'Opus 5.5', 'Most capable')}${MODEL('sonnet', 'Sonnet 5.5', 'Everyday work')}${MODEL('haiku', 'Haiku 5.5', 'Fastest')}${MODEL('fable', 'Fable 5.2', 'Long form')}</div></ui-menu>`
  + `<ui-button data-part="effort" variant="text">Medium</ui-button>`
  + `<ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" variant="quiet" size="sm">Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" value="1" aria-label="Effort"></ui-slider></div></ui-popover>`
  + `<ui-button data-part="dictate" variant="quiet" aria-label="Dictate" aria-pressed="false">${ICON('microphone')}</ui-button>`
  + `<ui-button data-part="voice" variant="primary" aria-label="Voice">${ICON('waveform')}</ui-button>`
  + `<ui-button data-part="send" variant="primary" aria-label="Send" hidden>${ICON('arrow-up')}</ui-button>`
  + `<ui-button data-part="stop" variant="primary" aria-label="Stop" hidden>${ICON('stop')}</ui-button>`
  + `</div></block-composer>`;
const BARE = `<block-composer><ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything" rows="1"></ui-textarea><div data-part="bar"><ui-button data-part="send" variant="primary" aria-label="Send" hidden>${ICON('arrow-up')}</ui-button></div></block-composer>`;

const ATTACHED = COMPOSER(' model="opus" effort="1" efforts="Low,Medium,High"', `<div data-part="attachments">${CHIP('report.pdf', '2 MB')}${CHIP('notes.txt', '4 KB')}</div>`);
const BUSY = COMPOSER(' model="opus" effort="1" efforts="Low,Medium,High" busy');
const KEYS = [
  "Enter in the text sends it when there is text: `submit` fires and, unless it was cancelled, the text is cleared and focus stays on the text; with no text it does nothing. Shift+Enter, like any Enter during a composition, is a line break or the composition's own, and a held Enter sends once",
  "Shift+Enter starts a new line in the text, and the box grows with it",
  "Enter or Space on the add button, the model button or the effort button opens its menu or panel, with focus on its first item or control; Escape closes it and focus goes back to the button",
  "Within an open menu the arrow keys, Home and End move between its items and Enter or Space picks one: a tool fires `tool`, a model becomes the chosen one (the menu's keys)",
  "In the effort panel the slider's own keys set the stop (arrows by one, Home and End to the first and the last); Reset returns to the stop the composer started at",
  "While `busy`, Enter in the text queues it instead of sending: the text stays, marked queued, and is sent once when `busy` ends; editing the text cancels the queue. Enter or Space on the stop button, shown while `busy`, fires `stop`",
];
const TEXT = "ui-textarea > [data-part=\"text\"]";
const ADD = "ui-button[data-part=\"add\"]";
const MODELB = "ui-button[data-part=\"model\"]";
const EFFORT = "ui-button[data-part=\"effort\"]";

export default defineBlock({
  id: "composer",
  tag: "block-composer",
  class: "BlockComposer",
  base: "UIElement",
  file: "composer.js",
  css: "composer.css",
  level: "region",
  summary: "A chat composer: a box holding a text area that grows with its text over one row of default-size buttons: an add button opening a menu of tools, the model button opening a list of models, the effort button opening a panel with a stepped slider, a dictate toggle, and a round primary button that is a voice button while the text is empty and a send button once there is text. The page hears `submit`, `tool`, `dictate`, `voice` and `stop`. While `busy` a stop button takes the place of send and voice, and Enter queues the text.",
  use: "For the box in which a person writes a prompt to an assistant and picks the tools, the model and the effort it works with.",
  avoid: [
    { when: "A short note or message in a form with a submit button", instead: "ui-textarea", why: "A text area is a form field; the composer is one box with its own send button and no name or value in a form." },
    { when: "A button opens a few actions to pick from", instead: "ui-menu", why: "A menu shows the actions and nothing else: the composer's add button already opens one." },
  ],
  status: "experimental",
  props: [
    { name: "model", type: "string", default: "", note: "The value of the chosen item of the models menu. Empty: the item written `checked`, else the first. Writing it checks that item and shows its label on the model button. The page's value, never written back to an attribute by the block, but the block writes it when a model is picked.", purpose: "value" },
    { name: "effort", type: "number", default: 0, note: "The index of the chosen stop, from 0, clamped to the stops `efforts` names. The effort button and the panel's name show the stop's name; the slider is set to it.", purpose: "value" },
    { name: "efforts", type: "string", default: "Low,Medium,High", note: "The names of the stops, in order, separated by commas. The slider's `max` is the last stop, written by the author (`max=\"2\"` for three).", purpose: "config" },
    { name: "busy", type: "boolean", default: false, note: "A reply is running: the stop button is shown in the place of send and voice (same box), and Enter in the text queues it (D159) instead of sending. Focus on send or voice moves to stop as it turns on; on stop as it turns off, it moves to the button then shown, else to the text.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "The text area and every button of the row are disabled (the ones the block disabled, not those the author did, are enabled again when it ends); no submit, tool, dictate, voice or stop event fires, and a queued text waits.", purpose: "state" },
  ],
  children: [
    { part: "attachments", by: "author", what: "Optional: a div, first, above the text, that the page fills with `span.chip`s (kit/patterns/chip) and empties; each chip's remove button is the page's to wire, and the page removes the chip itself (D160). Drawn only while it holds a chip: empty, it has no height and no gap. The chips wrap in rows with the box's gap, and start where the text starts. When the focused chip is removed the block moves focus to the next chip's remove button, else the previous chip's, else the text; it reads the part when the block connects. A page that adds files from the tools menu answers `tool` (value `files`) with the `pick()` of a hidden `ui-upload` and writes a chip for each file of its `change`." },
    { part: "input", by: "author", what: "The ui-textarea the text is typed in, with an aria-label and a placeholder. It grows with its text and has no border, ground or ring of its own: the box draws them. Required." },
    { part: "bar", by: "author", what: "A div, after the text, holding the row's buttons and their popups in this order: add, tools, model, models, effort, effort-panel, dictate, voice, send, stop." },
    { part: "add", by: "author", what: "Optional: an icon-only quiet ui-button with an aria-label that opens the tools menu, drawn round (D120)." },
    { part: "tools", by: "author", what: "Optional: a ui-menu with an aria-label of ui-menu-item rows (value, an icon, a label and, after it, a plain span of one quiet description). A click on an item fires `tool`." },
    { part: "model", by: "author", what: "Optional: a text-variant ui-button (D165) that opens the models menu, at ink at rest. The block writes its first text, the chosen model's label (the item's data-label when it has one, else its text); write an icon after it (a ui-icon caret-down, size sm). When the row has no room the label is dropped (and a leading icon with it); a button whose row is then its caret alone is round, one H wide; it is named by an aria-label the block writes unless the author wrote one (D124). A button with no caret keeps its label." },
    { part: "models", by: "author", what: "Optional: a ui-menu with an aria-label holding one div[role=group] of ui-menu-item type=\"radio\" rows, each with a value, its label, an optional data-label (the full name the model button shows, \"Claude Opus 5.5\" over the row \"Opus 5.5\") and a plain span of one description. The group starts with a span data-part=\"label\" (\"Claude\"), the menu's kicker that names it (D166)." },
    { part: "effort", by: "author", what: "Optional: a text-variant ui-button (D165) that opens the effort panel. The block writes its first text, the name of the chosen stop, in the muted text colour (--block-composer-effort-fg), quieter than the model's." },
    { part: "effort-panel", by: "author", what: "Optional: a ui-popover with an aria-label and an empty for (for=\"\", which the block fills with the button's id), holding one plain div that holds, in order, the effort-name span, the effort-reset button and the effort-slider." },
    { part: "effort-name", by: "author", what: "In the panel: an empty span; the block writes the chosen stop's name." },
    { part: "effort-reset", by: "author", what: "In the panel: a ui-button, quiet and small, that returns to the stop the composer started at." },
    { part: "effort-slider", by: "author", what: "In the panel: a ui-slider with an aria-label, min 0, max the last stop, step 1." },
    { part: "dictate", by: "author", what: "Optional: an icon-only quiet ui-button, drawn round, with an aria-label and aria-pressed=\"false\"; a press toggles aria-pressed and fires `dictate`." },
    { part: "voice", by: "author", what: "Optional: an icon-only primary ui-button with an aria-label, drawn round, shown while the text is empty; a press fires `voice`." },
    { part: "send", by: "author", what: "An icon-only primary ui-button with an aria-label, drawn round, written `hidden`: the block shows it, and hides the voice button, while there is text; A press sends." },
    { part: "stop", by: "author", what: "Optional: an icon-only primary ui-button with an aria-label, drawn round, after send and written `hidden`: the block shows it, and hides send and voice, while `busy`, in the box send has; a press fires `stop`." },
  ],
  regions: [
    { part: "attachments", required: false, what: "The chips of the files added, above the text." },
    { part: "input", required: true, what: "The ui-textarea of the text, first after the attachments." },
    { part: "bar", required: false, what: "The row of buttons under it; its parts are the ones below." },
    { part: "add", required: false, what: "The button of the tools menu." },
    { part: "tools", required: false, what: "The tools menu." },
    { part: "model", required: false, what: "The model button." },
    { part: "models", required: false, what: "The models menu." },
    { part: "effort", required: false, what: "The effort button." },
    { part: "effort-panel", required: false, what: "The popover of the effort." },
    { part: "effort-name", required: false, what: "The panel's name of the stop." },
    { part: "effort-reset", required: false, what: "The panel's reset button." },
    { part: "effort-slider", required: false, what: "The panel's stepped slider." },
    { part: "dictate", required: false, what: "The dictation toggle." },
    { part: "voice", required: false, what: "The voice button." },
    { part: "send", required: true, what: "The send button." },
    { part: "stop", required: false, what: "The stop button, shown while busy." },
  ],
  uses: { components: ["textarea", "button", "icon", "menu", "menu-item", "popover", "slider"], patterns: ["chip"] },
  private: [],
  events: [
    { name: "submit", when: "Enter in the text, or the send button, with text typed. Does not bubble (a form around the block hears no submit), cancelable: cancelled, the text stays. `detail: { text, model, effort }`: the text, the chosen model's value and the chosen stop's name. Unless cancelled the text is then cleared and focus is on the text." },
    { name: "tool", when: "An enabled item of the tools menu was chosen. Bubbles, is not cancelable. `detail: { value }`: the item's value." },
    { name: "dictate", when: "The dictate button was pressed; aria-pressed has already been toggled. Bubbles, composed, cancelable (this.emit). `detail: { active }`." },
    { name: "voice", when: "The voice button was pressed. Bubbles, composed, cancelable (this.emit); no detail." },
    { name: "stop", when: "The stop button was pressed, while `busy` and not disabled. Bubbles, is not cancelable; no detail. The page ends the reply and clears `busy`." },
  ],
  states: [
    { name: "empty", means: "There is no text (or only white space): the voice button is shown and the send button hidden.", reach: "typing, then deleting the text" },
    { name: "multiline", means: "The text holds a line break.", reach: "Shift+Enter in the text", drive: { keys: ["h", "Shift+Enter", "i"], start: "ui-textarea > [data-part=\"text\"]" } },
    { name: "dictating", means: "The dictate button is pressed (aria-pressed=\"true\").", reach: "a press on the dictate button", drive: { keys: ["Enter"], start: "ui-button[data-part=\"dictate\"]" } },
    { name: "compact", means: "The row has no room for the model button's label (it would be cut to less than one control height): the label is dropped and the button is its caret alone, named by an aria-label holding the model's label, unless the author wrote one. It is back, and the state gone, when room returns. Refitted at once when the page rewrites the label, and in the next frame when the row, any of its buttons or the model button changes size; `settled` covers that frame. A page class on the model button that changes no size is not seen.", reach: "a composer narrower than its row needs, such as 22 times the text size at 22px" },
    { name: "busy", means: "A reply is running: the stop button is shown and send and voice are hidden.", reach: "the busy attribute", drive: { attrs: { busy: "" } } },
    { name: "disabled", means: "The text area and the row's buttons are disabled and nothing fires.", reach: "the disabled attribute", drive: { attrs: { disabled: "" } } },
    { name: "queued", means: "Enter was pressed in the text while busy: the text stays, in italic, and is sent when busy ends; editing the text ends it.", reach: "Enter in the text while busy, with text typed" },
    { name: "open", means: "The tools menu, the models menu or the effort panel is open.", reach: "Enter on the add, model or effort button", drive: { keys: ["Enter"], start: "ui-button[data-part=\"add\"]" } },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  tokens: ["--control-border", "--radius-control", "--control-inset", "--control-margin", "--materials-relief-flush-edge", "--materials-relief-flush-ground", "--materials-relief-flush-shadow"],
  phrases: [
    { key: "queued", default: "Message queued" },
  ],
  colors: ["--color-ink", "--color-muted", "--color-field", "--color-disabled"],
  properties: [
    { name: "--block-composer-radius", default: "calc(var(--radius-control, 0.625em) + 1.5 * var(--control-margin, 0.4375em))", note: "The box's corner, the control radius plus 1.5M: the buttons' corner is concentric inside it (a pick, D118)." },
    { name: "--block-composer-padding", default: "calc(1.5 * var(--control-margin, 0.4375em) - var(--control-border, 1px))", note: "The box's padding inside its border: 1.5M less the border, so the row's buttons sit 1.5M from the outer edge (D118); the text sits 2.5M in (--block-composer-text-inset)." },
    { name: "--block-composer-text-inset", default: "var(--control-margin, 0.4375em)", note: "The text's padding at its start, end and top: M, which with the box's 1.5M puts the text 2.5M from the outer edge (D121, past D112's 2M); the buttons stay 1.5M in." },
    { name: "--block-composer-text-end", default: "var(--control-inset, 0.375em)", note: "The text's padding below its last line, between it and the row: one inset." },
    { name: "--block-composer-border-width", default: "var(--control-border, 1px)" },
    { name: "--block-composer-border-color", default: "var(--materials-relief-flush-edge, transparent)", note: "The edge, as a text control's." },
    { name: "--block-composer-bg", default: "var(--materials-relief-flush-ground, var(--color-field, gainsboro))", note: "The ground, as a text control's." },
    { name: "--block-composer-fg", default: "var(--color-ink, black)" },
    { name: "--block-composer-disabled-fg", default: "var(--color-disabled, lightgray)", note: "The box's text colour while disabled: the role for what cannot be used." },
    { name: "--block-composer-shadow", default: "var(--materials-relief-flush-shadow, none)" },
    { name: "--block-composer-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn around the whole box while the text has focus." },
    { name: "--block-composer-focus-offset", default: "0px", note: "The ring's distance from the box: none, as every ring of the kit." },
    { name: "--block-composer-round-radius", default: "50%", note: "The corner of every icon-only button in the bar (add, dictate, send, voice, a page's own; D120): half, so the square button is a circle." },
    { name: "--block-composer-bar-gap", default: "var(--control-margin, 0.4375em)", note: "Between the row's buttons." },
    { name: "--block-composer-model-fg", default: "var(--color-ink, black)", note: "The model button's text at rest: ink; under the pointer every text button is at ink (D165)." },
    { name: "--block-composer-effort-fg", default: "var(--color-muted, dimgray)", note: "The effort button's text at rest: muted, quieter than the model's; ink under the pointer (D165)." },
    { name: "--block-composer-description-gap", default: "var(--control-margin, 0.4375em)", note: "Between a menu item's label and its description." },
    { name: "--block-composer-description-fg", default: "var(--color-muted, dimgray)", note: "A menu item's description: quiet beside the label." },
    { name: "--block-composer-panel-gap", default: "var(--control-margin, 0.4375em)", note: "Between the effort panel's name, reset button and slider." },
    { name: "--block-composer-attachments-gap", default: "var(--control-margin, 0.4375em)", note: "Between the attachments' chips, in a row and between rows, and between the last row and the text. The part's inline padding is the text's own (--block-composer-text-inset), so a chip's edge lines up with the text's first character." },
  ],
  a11y: {
    role: null,
    name: "None of its own: the text area is named by its aria-label, each button by its own (the model and effort buttons by their text; the model button, with its label dropped, by an aria-label holding it unless the author wrote one), the menus and the panel by their aria-label.",
    keys: KEYS,
    keymap: [
      { says: KEYS[0], start: TEXT, before: ["h", "i"], keys: ["Enter"], expect: { focus: TEXT, states: { empty: true } } },
      { says: KEYS[1], start: TEXT, before: ["h"], keys: ["Shift+Enter"], expect: { focus: TEXT, states: { multiline: true } } },
      { says: KEYS[2], start: ADD, keys: ["Enter"], expect: { states: { "ui-menu[data-part=\"tools\"]:popover-open": true, open: true } } },
      { says: KEYS[2], start: ADD, before: ["Enter"], keys: ["Escape"], expect: { focus: ADD, states: { "ui-menu[data-part=\"tools\"]:popover-open": false, open: false } } },
      { says: KEYS[2], start: MODELB, keys: ["Enter"], expect: { states: { "ui-menu[data-part=\"models\"]:popover-open": true } } },
      { says: KEYS[2], start: MODELB, before: ["Enter"], keys: ["Escape"], expect: { focus: MODELB, states: { "ui-menu[data-part=\"models\"]:popover-open": false } } },
      { says: KEYS[2], start: EFFORT, keys: ["Enter"], expect: { states: { "ui-popover[data-part=\"effort-panel\"]:popover-open": true } } },
      { says: KEYS[2], start: EFFORT, before: ["Enter"], keys: ["Escape"], expect: { focus: EFFORT, states: { "ui-popover[data-part=\"effort-panel\"]:popover-open": false } } },
      { says: KEYS[5], markup: BUSY, start: TEXT, before: ["h", "i"], keys: ["Enter"], expect: { focus: TEXT, states: { queued: true } } },
      { says: KEYS[3], start: MODELB, before: ["Enter", "ArrowDown"], keys: ["Enter"], expect: { states: { "ui-menu[data-part=\"models\"]:popover-open": false, "ui-menu-item[value=\"sonnet\"]:state(checked)": true } } },
    ],
  },
  example: COMPOSER(),
  examples: [
    { title: "A composer with every part: the text, the add menu of tools, the model list, the effort panel, the dictate toggle and the voice button, which the send button replaces once there is text", markup: COMPOSER() },
    { title: "With attachments: two chips above the text, each with its remove button, which the page wires; with none the part takes no space", markup: ATTACHED },
    { title: "A reply running (busy): the stop button takes the place of send and voice, and Enter queues the text", markup: BUSY },
    { title: "Disabled: the text area and every button of the row are disabled", markup: COMPOSER(' model="opus" effort="1" efforts="Low,Medium,High" disabled') },
    { title: "The least it takes: the text and the send button, shown once there is text", markup: BARE },
  ],
  counterExamples: [],
  notes: [
    "Attachments (D160): the page writes `span.chip`s in the attachments part and removes them from its own handlers; link `kit/patterns/chip/chip.css`. The part is drawn by CSS only while it holds a chip (`:has`), so no script decides it. Add files is the page's: `composer.addEventListener('tool', (e) => { if (e.detail.value === 'files') upload.pick(); })` on a `ui-upload` the page keeps `hidden` (call `pick()` in the handler: the click is the user activation), and `upload.addEventListener('change', …)` writes a chip per file. The block moves focus after a removal with a MutationObserver on the part, the only way to see a removal the page makes, since no event says it.",
    "The author writes every part and the block writes no element of its own: it wires them, gives each part button an id and each menu or panel with no `for` its button's, shows the send button in place of the voice button while there is text, and keeps the model and effort labels. A page without a model, tools or effort part leaves those buttons out; with no voice part nothing is shown while the text is empty; the send button is required, since a press is the other way to send.",
    "The box is a text control's (the flush ground and edge) with a padding of 1.5M less the border and a corner of the control radius plus 1.5M (D118), so its buttons sit 1.5M from the outer edge and nest in its corners; the text sits 2.5M in at its start, end and top (D121). The text area is the kit's ui-textarea with its border, ground, ring and resize handle taken off; it grows with its content, so the box does, and takes no cap (a capped text area takes two Tab stops in Firefox). Focus in the text draws the ring around the whole box.",
    "Enter sends and Shift+Enter breaks the line, as in the chat boxes this follows; Enter with Ctrl, Alt or Meta held does neither. Enter is ignored during a composition (an input method's confirm) and sends once when held. `submit` does not bubble, so a composer inside a form does not trigger the form's own submit listeners, and it is cancelable: a page that sends the text asynchronously and wants it kept calls preventDefault().",
    "The model menu's items are radio items (the menu's single choice, drawn with a dot, not a tick). Picking one writes `model`, so the page reads `model` or the next `submit`'s detail. The model and the effort are two buttons side by side, since a popover is anchored to the one button its `for` names and a second popup on the model button would open with the menu; the effort button shows the stop's name in the muted role, beside the model's.",
    "The panel's slider has a `value` the block sets from `effort`; a press on a slider stop, or its keys, writes `effort` as the nearest whole stop. The author writes the slider's `max` as the last stop's index: the block does not write the slider's attributes.",
    "A menu item's description is a plain span after its label (a data-part on it would be refused by ui-menu-item's manifest); it sits on the label's line, muted, and the item's row, one line tall, cuts what does not fit with an ellipsis.",
    "Dictation and voice are the page's: the block toggles aria-pressed on the dictate button and fires `dictate` with the new state, and fires `voice` on the voice button; it records and plays nothing. While `busy`, Enter queues the text (D159): `:state(queued)`, the text stays in italic, \"Message queued\" is announced, and `submit` fires once with it when `busy` ends; editing cancels, a press of stop keeps it, and a disabled block holds it until enabled. The stop button is not watched by the model button's fit: it takes the box send has, so the row does not change.",
  ],
});
