import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Typing filters the options to those whose text starts with the text, opens the list on them and leaves no option active",
  "Down and Up open the list on the first or the last shown option, then move the active option, wrapping; disabled options are skipped",
  "Alt+Down opens the list with no option active; Alt+Up closes it",
  "Enter chooses the active option: its value becomes the text and the list closes",
  "Escape closes an open list and keeps the text; on a closed list it clears the text",
  "Left, Right, Home and End move the caret and leave no option active",
];

const CITIES = ['Amsterdam', 'Berlin', 'Bern', 'Brussels', 'Copenhagen'];
const cities = (extra = '', off = '') => `<ui-combobox aria-label="City"${extra}><div data-part="list">${CITIES.map((c) => `<ui-option value="${c}"${c === off ? ' disabled' : ''}>${c}</ui-option>`).join('')}</div></ui-combobox>`;
const five = cities();
const at = (c: string) => `ui-option[value="${c}"]`;
const text = '[data-part="text"]';

/** <ui-combobox>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "combobox",
  tag: "ui-combobox",
  class: "UICombobox",
  base: "UITextElement",
  file: "combobox.js",
  css: "combobox.css",
  kinds: ["form-control", "control"],
  summary: "A text box with a list of suggestions: typing filters the ui-option rows the author wrote, which open under the box, and choosing one writes its value into the text. The value is the text, as in ui-input.",
  use: "Free text with suggestions: a value the person may type or choose from a list that is too long to scan, filtered as they type.",
  avoid: [
    { when: "The person may pick only one of the listed options, and never type a value of their own", instead: "ui-select", why: "A combobox takes any text typed, so a value outside the list can be submitted." },
  ],
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key the text is submitted under.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "Empty text is valueMissing.", purpose: "state" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the text. Choosing an option writes the option's value here. Writing it fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the text until value is written, and what a form reset returns to.", purpose: "config" },
    { name: "readonly", type: "boolean", default: false, note: "Not editable: the list still opens and the keys move in it, and a choice only closes it. Still focusable and submitted.", purpose: "state" },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, while the text is empty.", purpose: "content" },
    { name: "maxlength", type: "number", default: Infinity, note: "Typing and paste stop at it.", purpose: "config" },
    { name: "minlength", type: "number", default: 0, note: "Too short only after the user has edited the text.", purpose: "config" },
  ],
  children: [
    { part: "list", by: "author", what: "A div marked data-part=\"list\" holding the ui-option elements, directly or in a div with role group. The element gives it role listbox, an id, the element's own name and popover=\"manual\", and shows it under the box while open. It writes `hidden` on the options the filter leaves out and takes off only its own. Nothing is moved or copied.", accepts: ["option", "div"], count: "many" },
    { part: "text", by: "element", what: "The span that is typed into: contenteditable plaintext-only, role combobox with aria-autocomplete=\"list\", aria-expanded, aria-controls and aria-activedescendant, the name and every aria attribute. Created at the end.", accepts: [] },
  ],
  effects: [
    { on: "option", does: "Hides the options the filter leaves out, marks as selected the options whose value is the text, and names the active option with aria-activedescendant and :state(active) while the list is open" },
  ],
  events: [
    { name: "beforechange", when: "Before each new text, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`; reason `input-change` (typing, paste, drop, composition, Escape clearing a closed list), `item-press` (a click on an option, Enter on the active option) or `imperative` (`setValue()`, `clear()`). Cancel it to refuse: the text stays; a refused choice leaves the list closed. A composition step cannot be cancelled. Never for a property write, a form reset or the list opening or closing.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "On each user edit, a choice, an Escape that clears, `setValue()` or `clear()`." },
    { name: "change", when: "A choice of an option changed the text; or the user commits (blur, Enter on a closed list) after editing, as in ui-input." },
  ],
  states: [
    { name: "disabled", means: "Takes no input, never opens and is dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The text breaks a constraint (required, minlength, maxlength), or a script set a custom message.", reach: "set by the element from its value, or by a script's setCustomValidity()" },
    { name: "user-invalid", means: "Invalid and the person has been told: its border takes the critical colour.", reach: "set by the element, after a commit that followed an edit, a failed submit or a script's checkValidity()" },
    { name: "empty", means: "The text is empty: the placeholder shows.", reach: "set by the element from its value" },
    { name: "open", means: "The list is showing under the box.", reach: "typing that leaves an option shown, Down, Up or Alt+Down, a press in the box, or the open property; closed by a choice, Escape, Alt+Up, a press outside, focus leaving, typing that leaves no option shown, or open = false" },
  ],
  provides: ["SelectContext"],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--inset", "--margin"],
  colors: ["--color-critical", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  properties: [
    { name: "--combobox-height", default: "var(--control-height, 2.375em)" },
    { name: "--combobox-padding-inline", default: "var(--inset, 0.375em)" },
    { name: "--combobox-border-width", default: "var(--border, 1px)", note: "The box's border, and the list's." },
    { name: "--combobox-border-color", default: "var(--color-edge, lightgray)", note: "The default state; user-invalid has --combobox-user-invalid-border-color." },
    { name: "--combobox-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--combobox-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--combobox-fg", default: "var(--color-ink, black)" },
    { name: "--combobox-focus-ring", default: "var(--focus-ring, 2px solid deepskyblue)", note: "Drawn by the box while the text has focus; the text part draws none." },
    { name: "--combobox-focus-offset", default: "0px" },
    { name: "--combobox-text-padding-inline", default: "var(--margin, 0.4375em)", note: "Inside the box's padding, so the text sits two margins from the outer edge, as in ui-input." },
    { name: "--combobox-placeholder-fg", default: "var(--color-muted, dimgray)" },
    { name: "--combobox-user-invalid-border-color", default: "var(--color-critical, crimson)", note: "While the control is user-invalid: its border." },
    { name: "--combobox-disabled-opacity", default: "0.45", note: "While disabled." },
    { name: "--combobox-list-offset", default: "var(--margin, 0.4375em)", note: "The space between the box and the list." },
    { name: "--combobox-list-padding", default: "var(--inset, 0.375em)" },
    { name: "--combobox-list-max-height", default: "calc(8 * var(--control-height, 2.375em) + 2 * var(--margin, 0.4375em))", note: "Eight rows, the select's cap: past it the list scrolls." },
    { name: "--combobox-list-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--combobox-list-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--combobox-list-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--combobox-list-fg", default: "var(--color-ink, black)" },
  ],
  a11y: { role: "combobox (on the text part, with aria-autocomplete=\"list\", aria-expanded, aria-controls and aria-activedescendant); the list is a listbox named from the element's own name", name: "A ui-field around it, a label element for its id, or aria-label on the element.", keys: KEYS,
    apgPattern: { name: "Combobox", url: "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: five, start: "tab", keys: ["b"], expect: { focus: text, states: { open: true, [`${at('Amsterdam')}[hidden]`]: true, [`${at('Copenhagen')}[hidden]`]: true, [`${at('Bern')}:not([hidden])`]: true, 'ui-option:state(active)': false }, attrs: { [text]: { "aria-expanded": "true" } }, changes: 0 } },
      { says: KEYS[1], markup: five, start: "tab", keys: ["ArrowDown"], expect: { focus: text, states: { open: true }, active: at('Amsterdam'), changes: 0 } },
      { says: KEYS[1], markup: five, start: "tab", keys: ["ArrowUp"], expect: { states: { open: true }, active: at('Copenhagen'), changes: 0 } },
      { says: KEYS[1], markup: five, start: "tab", before: ["ArrowDown"], keys: ["ArrowDown"], expect: { states: { open: true }, active: at('Berlin'), changes: 0 } },
      { says: KEYS[1], markup: five, start: "tab", before: ["ArrowUp"], keys: ["ArrowDown"], expect: { states: { open: true }, active: at('Amsterdam'), changes: 0 } },
      { says: KEYS[1], markup: five, start: "tab", before: ["ArrowDown"], keys: ["ArrowUp"], expect: { states: { open: true }, active: at('Copenhagen'), changes: 0 } },
      { says: KEYS[1], markup: cities('', 'Berlin'), start: "tab", before: ["ArrowDown"], keys: ["ArrowDown"], expect: { states: { open: true }, active: at('Bern'), changes: 0 } },
      { says: KEYS[2], markup: five, start: "tab", keys: ["Alt+ArrowDown"], expect: { states: { open: true, 'ui-option:state(active)': false }, attrs: { [text]: { "aria-expanded": "true" } }, changes: 0 } },
      { says: KEYS[2], markup: five, start: "tab", before: ["ArrowDown"], keys: ["Alt+ArrowUp"], expect: { states: { open: false }, attrs: { [text]: { "aria-expanded": "false" } }, changes: 0 } },
      { says: KEYS[3], markup: five, start: "tab", before: ["ArrowDown", "ArrowDown"], keys: ["Enter"], expect: { focus: text, states: { open: false, [`${at('Berlin')}:state(selected)`]: true }, attrs: { [text]: { "aria-expanded": "false" } }, changes: 1 } },
      { says: KEYS[4], markup: five, start: "tab", before: ["b", "ArrowDown"], keys: ["Escape"], expect: { focus: text, states: { open: false, empty: false }, changes: 0 } },
      { says: KEYS[4], markup: cities(' value="Bern"'), start: "tab", keys: ["Escape"], expect: { focus: text, states: { open: false, empty: true }, changes: 0 } },
      { says: KEYS[5], markup: five, start: "tab", before: ["ArrowDown"], keys: ["Home"], expect: { states: { open: true, 'ui-option:state(active)': false }, changes: 0 } },
      { says: KEYS[5], markup: five, start: "tab", before: ["ArrowDown"], keys: ["ArrowLeft"], expect: { states: { open: true, 'ui-option:state(active)': false }, changes: 0 } },
    ],
  },
  example: "<ui-combobox name=\"city\" aria-label=\"City\" placeholder=\"Type a city\" required><div data-part=\"list\"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option><ui-option>Bern</ui-option><ui-option>Copenhagen</ui-option></div></ui-combobox>",
  examples: [
    { title: "Named by a ui-field, with a disabled option and options in groups", markup: "<ui-field label=\"Airport\"><ui-combobox name=\"airport\"><div data-part=\"list\"><div role=\"group\" aria-label=\"Netherlands\"><ui-option>Amsterdam</ui-option><ui-option disabled>Eindhoven</ui-option></div><div role=\"group\" aria-label=\"Germany\"><ui-option>Berlin</ui-option></div></div></ui-combobox></ui-field>" },
  ],
  rules: [
    { id: "needs-name", text: "A combobox needs a name: put it in a ui-field with a label, give it a label element for its id, or aria-label on the element." },
  ],
  counterExamples: [
    { title: "A combobox with no name", markup: "<ui-combobox name=\"city\"><div data-part=\"list\"><ui-option>Amsterdam</ui-option></div></ui-combobox>", breaks: "needs-name", fix: "<ui-combobox name=\"city\" aria-label=\"City\"><div data-part=\"list\"><ui-option>Amsterdam</ui-option></div></ui-combobox>" },
  ],
  behaviour: [
    "The value is the text, as in ui-input: free text, submitted under `name`, required when empty. Choosing an option writes the option's value into the text, which is its text unless it has a value attribute, as a native datalist does; an option whose value is '' clears the text. An option reads :state(selected) while its value is the text. Picked, not confirmed: the option's value, not its label, so an option with value=\"eu\" writes eu.",
    "The filter is the text: an option is shown when its text or its value starts with the text, ignoring case and the spaces around it; with empty text every option is shown. So after a choice the list opens on the options that start with the chosen text, as in the APG's list autocomplete. The element writes `hidden` on the options the filter leaves out and takes off only what it wrote; an option the author hid, or one in a hidden element inside the list, stays hidden. An option that is not shown is never active, chosen by a key or listed by items(). While a composition runs (an IME), the filter keeps the text it had at compositionstart, and the list neither opens nor closes; at compositionend it filters by what was composed.",
    "Typing (a key, a paste, a drop, a composition ending) leaves no option active and opens the list exactly when an option is shown; with none shown it closes. A press in the box opens it. setValue(), clear() and a property write filter but do not open it. A disabled combobox never opens. A readonly one opens and its keys move the active option, but a choice only closes the list and Escape clears nothing (picked, not confirmed).",
    "Focus stays in the text part; the active option is named by aria-activedescendant on it and shown with :state(active) (the option's tint) only while the list is open. Down and Up wrap; each move scrolls the list, never the page, to show the active option. A pointer moving over a row moves nothing; a click on an enabled option chooses it, and the press keeps the focus in the text. An active option that leaves, is hidden by the filter or becomes disabled is dropped.",
    "Enter on an open list with an active option chooses it and is prevented, so no form is submitted; on an open list with none it closes the list and then commits and submits as in ui-input; on a closed list it is ui-input's Enter. A held Enter chooses once: its repeats are swallowed until the key is released, so they submit nothing; the next press on the closed list submits. (A keymap row cannot hold a key down, so this sentence is here.)",
    "A click on a ui-field's label focuses the box and opens the list.",
    "Escape: an open list takes it first, before any layer outside (the document's stack of layers, ../../core/dismiss.js), and closes, keeping the text; the next Escape clears the text (reason input-change, then input; change at the commit). On a closed list with empty text it is left alone, so a popover or dialog around the combobox takes it.",
    "A choice closes the list, then fires beforechange (reason item-press), input and change, so a listener may open it again. A refused choice leaves the text and the list closed.",
    "`open` is a property and a state, not a change key: writing true opens the list when an option is shown, false closes it; neither fires an event. It follows the browser: a list hidden by the page (hidePopover(), removing the list part), a combobox that leaves the document, a press outside and focus leaving close it.",
    "Options may be added, removed, relabelled, disabled or hidden at any time: the filter, the keys and items() follow. items() returns the shown options, `[{ value, label, disabled? }]`. setValue(text) and clear() are ui-input's: they write the text, with reason imperative.",
    "Geometry: the box is ui-input's, one control tall, the text two margins from each edge. The list opens one margin below the box at its start edge, at least as wide as the box (above it when it does not fit), its rows one control tall inside one margin of padding (the border counted), capped at eight rows (8H + 2M) where it scrolls. It has the control's corner, a border and no shadow. Placement is CSS anchor positioning with physical sides: under direction: rtl the list still starts at the box's left edge in Chromium and WebKit, and in Firefox it is drawn to the left of the box, not under it. Right to left is not supported.",
    "Not in this version: a multi-select combobox, inline autocomplete (aria-autocomplete=\"both\"), a button that opens the list, and grouping labels drawn in the list.",
  ],
});
