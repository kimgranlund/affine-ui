import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Down and Alt+Down open the calendar and move focus to the day it shows",
  "Alt+Up closes the calendar and returns focus to the text",
  "Escape closes the calendar and returns focus to the text",
  "Enter or Space on a day chooses it: its date becomes the text, the calendar closes and focus returns to the text",
  "Typing a date as yyyy-mm-dd shows it in the calendar",
];

const picker = (extra = '', value = ' value="2026-11-18"') => `<ui-date-picker aria-label="Departure"${value}${extra}></ui-date-picker>`;
const text = '[data-part="text"]';
const day = (iso: string) => `ui-calendar [data-part="day"][data-date="${iso}"]`;
const cal = '[data-part="calendar"]';

/** <ui-date-picker>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "date-picker",
  tag: "ui-date-picker",
  class: "UIDatePicker",
  base: "UITextElement",
  file: "date-picker.js",
  css: "date-picker.css",
  kinds: ["form-control", "control"],
  summary: "A text box that takes a date typed as yyyy-mm-dd, and a ui-calendar that opens under it to choose one. The value is the text.",
  use: "One calendar date, typed or chosen from a month: a departure, a due date, a birthday. The page registers ui-calendar too.",
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key the text is submitted under.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "Empty text is valueMissing.", purpose: "state" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the text. Choosing a day writes its ISO date here. Writing it fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the text until value is written, and what a form reset returns to.", purpose: "config" },
    { name: "readonly", type: "boolean", default: false, note: "Not editable, and the calendar never opens: no key, press or open = true opens it. Still focusable and submitted.", purpose: "state" },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, while the text is empty: write yyyy-mm-dd.", purpose: "content" },
    { name: "maxlength", type: "number", default: Infinity, note: "Typing and paste stop at it.", purpose: "config" },
    { name: "minlength", type: "number", default: 0, note: "Too short only after the user has edited the text.", purpose: "config" },
    { name: "min", type: "string", default: "", note: "The first date that may be chosen or typed, an ISO date; empty for none. Passed to the calendar.", purpose: "config" },
    { name: "max", type: "string", default: "", note: "The last date that may be chosen or typed, an ISO date; empty for none. Passed to the calendar.", purpose: "config" },
    { name: "weekStart", type: "number", default: 1, attribute: "week-start", note: "The weekday of the calendar's first column, 0 Sunday to 6 Saturday; anything else reads as 1, Monday.", purpose: "config" },
  ],
  children: [
    { part: "calendar", by: "element", what: "The ui-calendar in a manual popover under the box, role dialog named \"Choose date\". Created at the end; an author's own ui-calendar marked data-part=\"calendar\" is used instead. The element writes its value, min, max, week-start and disabled as attributes.", accepts: [] },
    { part: "text", by: "element", what: "The span that is typed into: contenteditable plaintext-only, role combobox with aria-haspopup=\"dialog\", aria-expanded and aria-controls, the name and every aria attribute. Created at the end.", accepts: [] },
  ],
  effects: [
    { on: "*", does: "Writes its value, min, max, week-start and disabled from the text and the props, so it shows the date typed; refuses its own change and proposes the same date as this element's text" },
  ],
  events: [
    { name: "beforechange", when: "Before each new text, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`; reason `input-change` (typing, paste, drop, composition), `item-press` (a click, Enter or Space on a day) or `imperative` (`setValue()`, `clear()`). Cancel it to refuse: the text stays; a refused choice leaves the calendar closed. Never for a property write, a form reset or the calendar opening or closing. The calendar's own beforechange is stopped at the calendar, and its input and change never fire.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "On each user edit, a choice, `setValue()` or `clear()`." },
    { name: "change", when: "A choice of a day changed the text; or the user commits (blur, Enter in the text) after editing, as in ui-input." },
  ],
  states: [
    { name: "disabled", means: "Takes no input, never opens and is dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The text is empty and required, or is no date (badInput), or is outside min and max, or a script set a custom message.", reach: "set by the element from its value, or by a script's setCustomValidity()" },
    { name: "user-invalid", means: "Invalid and the person has been told: its border takes the critical colour.", reach: "set by the element, after a commit that followed an edit, a failed submit or a script's checkValidity()" },
    { name: "empty", means: "The text is empty: the placeholder shows.", reach: "set by the element from its value" },
    { name: "open", means: "The calendar is showing under the box.", reach: "Down or Alt+Down, a press in the box, or the open property; closed by a choice, Escape, Alt+Up, a press outside, focus leaving, or open = false" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--inset", "--margin", "--relief-flush-ground", "--relief-flush-edge", "--relief-flush-shadow", "--relief-floating-ground", "--relief-floating-edge", "--relief-floating-shadow", "--relief-floating-filter"],
  colors: ["--color-critical", "--color-edge", "--color-edge-hover", "--color-ink", "--color-muted", "--color-mid", "--color-over-2", "--color-over-1"],
  properties: [
    { name: "--date-picker-height", default: "var(--control-height, 2.375em)" },
    { name: "--date-picker-padding-inline", default: "var(--inset, 0.375em)" },
    { name: "--date-picker-border-width", default: "var(--border, 1px)", note: "The box's border, and the calendar's." },
    { name: "--date-picker-border-color", default: "var(--relief-flush-edge, var(--color-edge, lightgray))", note: "The default state; user-invalid has --date-picker-user-invalid-border-color." },
    { name: "--date-picker-hover-border-color", default: "var(--color-edge-hover, darkgray)", note: "The border under the pointer, where a pointer can hover (`@media (hover: hover)`), the scale's hovered border step; not while disabled or invalid after a submit." },
    { name: "--date-picker-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--date-picker-bg", default: "var(--relief-flush-ground, var(--color-mid, whitesmoke))" },
    { name: "--date-picker-fg", default: "var(--color-ink, black)" },
    { name: "--date-picker-focus-ring", default: "var(--focus-ring, 2px solid steelblue)", note: "Drawn by the box while the text has focus; the text part draws none." },
    { name: "--date-picker-focus-offset", default: "0px" },
    { name: "--date-picker-text-padding-inline", default: "var(--margin, 0.4375em)", note: "Inside the box's padding, so the text sits two margins from the outer edge, as in ui-input." },
    { name: "--date-picker-placeholder-fg", default: "var(--color-muted, dimgray)" },
    { name: "--date-picker-user-invalid-border-color", default: "var(--color-critical, indianred)", note: "While the control is user-invalid: its border." },
    { name: "--date-picker-disabled-opacity", default: "0.45", note: "While disabled." },
    { name: "--date-picker-popup-offset", default: "var(--margin, 0.4375em)", note: "The space between the box and the calendar." },
    { name: "--date-picker-popup-padding", default: "var(--inset, 0.375em)", note: "Inside the calendar's border, so with the border one margin separates its edge from the days." },
    { name: "--date-picker-popup-border-color", default: "var(--relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--date-picker-popup-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--date-picker-popup-bg", default: "var(--relief-floating-ground, var(--color-over-2, white))" },
    { name: "--date-picker-popup-fg", default: "var(--color-ink, black)" },
    { name: "--date-picker-shadow", default: "var(--relief-flush-shadow, none)", note: "Its shadow: the flush relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--date-picker-popup-shadow", default: "var(--relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--date-picker-popup-filter", default: "var(--relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
  ],
  a11y: { role: "combobox (on the text part, with aria-haspopup=\"dialog\", aria-expanded and aria-controls); the calendar is a dialog named \"Choose date\" holding a grid", name: "A ui-field around it, a label element for its id, or aria-label on the element.", keys: KEYS,
    apgPattern: { name: "Date Picker Combobox", url: "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: picker(), start: "tab", keys: ["ArrowDown"], expect: { focus: day("2026-11-18"), states: { open: true }, attrs: { [text]: { "aria-expanded": "true" } }, changes: 0 } },
      { says: KEYS[0], markup: picker(), start: "tab", keys: ["Alt+ArrowDown"], expect: { focus: day("2026-11-18"), states: { open: true }, changes: 0 } },
      { says: KEYS[1], markup: picker(), start: "tab", before: ["ArrowDown"], keys: ["Alt+ArrowUp"], expect: { focus: text, states: { open: false }, attrs: { [text]: { "aria-expanded": "false" } }, changes: 0 } },
      { says: KEYS[2], markup: picker(), start: "tab", before: ["ArrowDown"], keys: ["Escape"], expect: { focus: text, states: { open: false }, changes: 0 } },
      { says: KEYS[2], markup: picker(), start: "tab", before: ["ArrowDown", "ArrowRight", "PageDown"], keys: ["Escape"], expect: { focus: text, states: { open: false }, attrs: { [cal]: { value: "2026-11-18" } }, changes: 0 } },
      { says: KEYS[0], markup: picker(), start: "tab", before: ["ArrowDown", "PageDown", "Escape"], keys: ["ArrowDown"], expect: { focus: day("2026-11-18"), states: { open: true }, changes: 0 } },
      { says: KEYS[3], markup: picker(), start: "tab", before: ["ArrowDown", "ArrowRight"], keys: ["Enter"], expect: { focus: text, states: { open: false }, attrs: { [cal]: { value: "2026-11-19" } }, changes: 1 } },
      { says: KEYS[3], markup: picker(), start: "tab", before: ["ArrowDown", "ArrowDown"], keys: ["Space"], expect: { focus: text, states: { open: false }, attrs: { [cal]: { value: "2026-11-25" } }, changes: 1 } },
      { says: KEYS[4], markup: picker('', ''), start: "tab", keys: ["2", "0", "2", "6", "-", "1", "2", "-", "2", "4"], expect: { focus: text, attrs: { [cal]: { value: "2026-12-24" } }, states: { empty: false }, changes: 0 } },
    ],
  },
  example: "<ui-date-picker name=\"departure\" aria-label=\"Departure\" placeholder=\"yyyy-mm-dd\" min=\"2026-01-01\" required></ui-date-picker>",
  examples: [
    { title: "Named by a ui-field, weeks starting on Sunday", markup: "<ui-field label=\"Due date\"><ui-date-picker name=\"due\" placeholder=\"yyyy-mm-dd\" week-start=\"0\"></ui-date-picker></ui-field>" },
  ],
  rules: [
    { id: "needs-name", text: "A date picker needs a name: put it in a ui-field with a label, give it a label element for its id, or aria-label on the element." },
  ],
  counterExamples: [
    { title: "A date picker with no name", markup: "<ui-date-picker name=\"due\"></ui-date-picker>", breaks: "needs-name", fix: "<ui-date-picker name=\"due\" aria-label=\"Due date\"></ui-date-picker>" },
  ],
  behaviour: [
    "The value is the text, as in ui-input: free text, submitted under `name`, required when empty. It is a valid date when it is a real ISO date (yyyy-mm-dd) inside min and max; other text is kept and is invalid: badInput when it is no date, rangeUnderflow or rangeOverflow outside the limits. Choosing a day writes its ISO date. Picked, not confirmed: no other format is read, and the text is not reformatted.",
    "The calendar always shows the text: a valid date is the chosen day and its month is the one shown; any other text chooses nothing. It is written as attributes of the calendar, and the picker never reads the calendar back, so the calendar may be defined after the picker. Typing while it is open moves it at once.",
    "Down and Alt+Down open the calendar and move focus to the day it shows (the text's date, else today, clamped to min and max); with the calendar already open they move focus into it. A press in the box opens it and leaves focus in the text. Alt+Up closes it, from the text or the calendar; Escape closes it, and with it open is taken before any layer outside, so an open modal dialog around the picker stays open; the next Escape reaches the dialog. Closed, Escape does nothing here (the combobox clears; picked, not confirmed). A press outside, or focus leaving the box and the calendar, closes it and moves nothing.",
    "A day chosen by Enter, Space or a click closes the calendar, puts focus on the text, and then fires beforechange (reason item-press), input and change from the picker. The calendar's own beforechange is refused where it fires and its input and change never fire. A refused choice leaves the text and the calendar closed. A held Enter chooses once: its repeats, which land on the text, are swallowed until the key is released, so they submit nothing; the next press submits as in ui-input. (A keymap row cannot hold a key down, so this sentence is here.)",
    "Disabled, it never opens and the calendar is disabled. Readonly, it never opens either (the user's word of 2026-11-24, D69: \"It does not open\"): no key, press or open = true opens it, and a calendar open when the picker becomes readonly closes. Enter in the text closes an open calendar and then commits and submits as in ui-input. Each time it opens, the calendar shows the text's date (else today), not the month the person last moved to. `open` is a property and a state, not a change key: writing it fires no event.",
    "Geometry: the box is ui-input's, one control tall, the text two margins from each edge. The calendar opens one margin below the box at its start edge (above it when it does not fit), with the control's corner and a border and no shadow under Flat, one margin between its border and the days. Placement is CSS anchor positioning: under dir=\"rtl\" the calendar is mirrored, from the box's right edge, flush with the viewport's left edge where it would run past it, by one anchor() inset per axis (core/popup.js), as the combobox's list.",
    "Tab: with the calendar open, Tab from the text goes into it: the previous and next month controls and the day are three Tab stops between the text and the next field (the calendar is a child of the picker; picked, not confirmed). Escape or Alt+Up closes it first. A held Space or Enter on a day chooses once; its repeats, which land on the text, are swallowed until the key is released.",
    "Not in this version: a button that opens the calendar (the kit has no calendar glyph yet), ranges, other formats, a time. The calendar part is created with createElement, not ensurePart, which makes plain elements only.",
  ],
});
