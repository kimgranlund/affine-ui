import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Right and Left move focus to the next and the previous button, wrapping; Home and End to the first and the last; disabled buttons are skipped",
  "With orientation vertical, Down and Up move focus in place of Right and Left, wrapping",
  "Space or Enter presses the focused button: in single mode it alone is pressed, and pressing it again releases it; in multiple mode it toggles",
];

const btn = (v: string, t: string, extra = '') => `<ui-button value="${v}"${extra}>${t}</ui-button>`;
const group = (attrs = '', off = '') => `<ui-toggle-group aria-label="Align"${attrs}>${[['l', 'Left'], ['c', 'Center'], ['r', 'Right'], ['j', 'Justify']].map(([v, t]) => btn(v, t, v === off ? ' disabled' : '')).join('')}</ui-toggle-group>`;
const at = (v: string) => `ui-button[value="${v}"]`;
const pressed = (v: string, on: boolean) => ({ [at(v)]: { "aria-pressed": on ? "true" : "false" } });

/** <ui-toggle-group>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "toggle-group",
  tag: "ui-toggle-group",
  class: "UIToggleGroup",
  base: "UIElement",
  file: "toggle-group.js",
  css: "toggle-group.css",
  kinds: ["group"],
  summary: "A set of toggle buttons: the ui-button elements the author writes inside it are pressed by value, one or many, and it is one tab stop with the arrow keys moving among them.",
  use: "A choice of one or many among seven options or fewer that act at once, shown as buttons in a row, or a column beside what they act on: text alignment, a view mode, formatting.",
  avoid: [
    { when: "The pick is one answer, held as a value of a form", instead: "ui-radio-group", why: "A toggle group holds no form value: its buttons act at once and are read as pressed or not, not as one answer to a question." },
    { when: "Three or more commands or settings for one thing, such as an editor's formatting or a table's actions", instead: "ui-toolbar", why: "A toggle group holds toggles alone: a select or a plain button beside it is another Tab stop, where a toolbar makes the whole row one." },
  ],
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the first pressed value in button order, or '' when none is pressed. In multiple mode read `values`, the array of every pressed value. Writing it presses the buttons with that value alone and fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the one value pressed until the first write, and again whenever the attribute changes. Without it nothing is pressed.", purpose: "config" },
    { name: "multiple", type: "boolean", default: false, note: "Many buttons may be pressed: a press toggles one, and the change key is `values`.", purpose: "config" },
    { name: "disabled", type: "boolean", default: false, note: "Every button in it is disabled: the group writes disabled on each that has none and takes off only its own.", purpose: "state" },
    { name: "orientation", type: "enum", default: "horizontal", values: ["horizontal", "vertical"], note: "Which way the buttons run and which arrow keys move among them. Inside a ui-toolbar it is the layout alone: the keys are the toolbar's.", purpose: "config", valueNotes: {
      horizontal: "A row that wraps: Right and Left move. In a bar over a text, or among a page's controls.",
      vertical: "A column, each button as wide as the widest: Down and Up move. A tool column beside a canvas.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "ui-button elements, at any depth, each with a value attribute (else its text is its value) and text or an aria-label. The group writes aria-pressed on each; nothing is moved or copied.", accepts: ["action"], count: "many" },
  ],
  effects: [
    { on: "action", does: "Writes aria-pressed on every ui-button inside, writes their tabindex (one tab stop), and writes disabled on them while the group is disabled" },
  ],
  events: [
    { name: "beforechange", when: "Before each new selection from a press or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`: key `value` (a string) in single mode, `values` (a frozen array, in button order) in multiple mode; reason `press` (a click, Enter or Space on a button) or `imperative` (`setValue()`, `setValues()`). Cancel it to refuse: the selection and aria-pressed stay. Never for a property write, the value attribute or buttons coming and going.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "A press or an action changed the selection." },
    { name: "change", when: "A press or an action changed the selection." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-row-gap"],
  colors: [],
  properties: [
    { name: "--toggle-group-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the buttons: the gap between controls side by side." },
  ],
  a11y: { role: "group (on the element); each ui-button keeps role button and gets aria-pressed", name: "aria-label or aria-labelledby on the element. A ui-field does not name it: a field names a form control.", keys: KEYS,
    apgPattern: { name: "Button", url: "https://www.w3.org/WAI/ARIA/apg/patterns/button/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: group(), start: "tab", keys: ["ArrowRight"], expect: { focus: at('c'), changes: 0 } },
      { says: KEYS[0], markup: group(), start: "tab", keys: ["ArrowLeft"], expect: { focus: at('j'), changes: 0 } },
      { says: KEYS[0], markup: group(), start: "tab", before: ["ArrowLeft"], keys: ["ArrowRight"], expect: { focus: at('l'), changes: 0 } },
      { says: KEYS[0], markup: group(), start: "tab", keys: ["End"], expect: { focus: at('j'), changes: 0 } },
      { says: KEYS[0], markup: group(), start: "tab", before: ["End"], keys: ["Home"], expect: { focus: at('l'), changes: 0 } },
      { says: KEYS[0], markup: group('', 'c'), start: "tab", keys: ["ArrowRight"], expect: { focus: at('r'), changes: 0 } },
      { says: KEYS[1], markup: group(' orientation="vertical"'), start: "tab", keys: ["ArrowDown"], expect: { focus: at('c'), changes: 0 } },
      { says: KEYS[1], markup: group(' orientation="vertical"'), start: "tab", keys: ["ArrowUp"], expect: { focus: at('j'), changes: 0 } },
      { says: KEYS[1], markup: group(' orientation="vertical"'), start: "tab", before: ["ArrowUp"], keys: ["ArrowDown"], expect: { focus: at('l'), changes: 0 } },
      { says: KEYS[2], markup: group(), start: "tab", keys: ["Space"], expect: { focus: at('l'), attrs: { ...pressed('l', true), ...pressed('c', false) }, changes: 1 } },
      { says: KEYS[2], markup: group(' value="l"'), start: "tab", keys: ["ArrowRight", "Enter"], expect: { attrs: { ...pressed('c', true), ...pressed('l', false) }, changes: 1 } },
      { says: KEYS[2], markup: group(' value="l"'), start: "tab", keys: ["Space"], expect: { attrs: { ...pressed('l', false) }, changes: 1 } },
      { says: KEYS[2], markup: group(' multiple value="l"'), start: "tab", keys: ["ArrowRight", "Space"], expect: { attrs: { ...pressed('l', true), ...pressed('c', true), ...pressed('r', false) }, changes: 1 } },
      { says: KEYS[2], markup: group(' multiple value="l"'), start: "tab", keys: ["Space"], expect: { attrs: { ...pressed('l', false) }, changes: 1 } },
    ],
  },
  example: "<ui-toggle-group aria-label=\"Align\" value=\"l\"><ui-button value=\"l\">Left</ui-button><ui-button value=\"c\">Center</ui-button><ui-button value=\"r\">Right</ui-button></ui-toggle-group>",
  examples: [
    { title: "Many pressed, with icon buttons and a disabled one", markup: "<ui-toggle-group aria-label=\"Text style\" multiple value=\"b\"><ui-button value=\"b\" aria-label=\"Bold\"><ui-icon name=\"text-b\"></ui-icon></ui-button><ui-button value=\"i\" aria-label=\"Italic\"><ui-icon name=\"text-italic\"></ui-icon></ui-button><ui-button value=\"u\" aria-label=\"Underline\" disabled><ui-icon name=\"text-underline\"></ui-icon></ui-button></ui-toggle-group>" },
    { title: "A column beside what it acts on", markup: "<ui-toggle-group aria-label=\"Align\" value=\"l\" orientation=\"vertical\"><ui-button value=\"l\">Left</ui-button><ui-button value=\"c\">Center</ui-button><ui-button value=\"r\">Right</ui-button></ui-toggle-group>" },
  ],
  rules: [
    { id: "needs-name", text: "A toggle group has no name of its own: give it aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A toggle group with no name", markup: "<ui-toggle-group><ui-button value=\"l\">Left</ui-button></ui-toggle-group>", breaks: "needs-name", fix: "<ui-toggle-group aria-label=\"Align\"><ui-button value=\"l\">Left</ui-button></ui-toggle-group>" },
  ],
  behaviour: [
    "Selection is by value, as in ui-listbox: `values` is the pressed values in button order, each once, a frozen array; `value` is its first, or ''. A button's value is its value attribute, else its trimmed text. A value no button has is kept and not read: a button that arrives later with it is pressed. Two buttons with one value press together. The value attribute names one value in both modes; to start with many pressed, write `values`.",
    "Single mode: a press on a button that is not pressed presses it alone; a press on the pressed one releases it, so none may be pressed (unlike a radio group). Multiple mode: a press toggles the button and keeps the kept values whose button is hidden or absent (a script's `values` or `setValues` writes the whole selection). Reason `press`, with the click; Enter and Space on a ui-button are its click. A refused change leaves aria-pressed as it was.",
    "The group writes aria-pressed (\"true\" or \"false\") on every ui-button inside it that is drawn: not hidden, in no hidden element and not inside a nested ui-toggle-group. A button added later is followed; one hidden after it was drawn keeps the aria-pressed it had, and the group's disabled skips a nested group's buttons.",
    "One tab stop: the button last focused, else the first enabled one. Right and Left move the focus, wrapping (swapped under direction: rtl); Home and End go to the ends; a disabled button is skipped. Up, Down and the Page keys are left alone. With orientation vertical it is Down and Up that move, Right and Left that are left alone; a change of orientation starts the tab stop again at the first enabled button. aria-orientation is not written, since ARIA has none on role group. The group writes the buttons' tabindex (roving); a button disabled and enabled again leaves one tab stop. Inside a ui-toolbar the group leaves this to the toolbar: the whole row is one tab stop, and the arrows go on past the group's ends.",
    "Actions for a script or an agent: `setValue(valueOrLabel)` presses that one button alone (a value first, then a label ignoring case: its text, else its aria-label); `setValues(list)` presses the buttons a list names, leaving out disabled and unknown ones (in single mode the first in button order). Both use reason `imperative` and return true only if the selection changed. `items()` returns `[{ value, label, disabled? }]`.",
    "disabled makes every button disabled: the group writes the disabled attribute on each ui-button that has none (and on buttons added while it is disabled), and removes only its own when enabled again. A disabled fieldset disables the buttons itself, the group does not read it. It is not a form control: it submits nothing; a hidden input or a ui-field's own control carries the value to a form.",
    "Geometry: the buttons sit in a row one row gap apart (2M) and wrap, or, vertical, in a column the same gap apart, as wide as the widest; each is a ui-button of its own size and look, pressed with the button's pressed ground (--button-pressed-bg).",
  ],
});
