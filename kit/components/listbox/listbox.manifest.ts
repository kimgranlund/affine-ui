import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Down and Up move the active option one, Page Down and Page Up ten, Home and End to the ends; none wrap. In single mode the option moved to is selected",
  "Space selects the active option in single mode and toggles it in multiple mode",
  "A typed character moves to the first option whose text starts with it; in single mode it is selected",
  "Multiple: the moving keys move the active option and select nothing; Shift with a moving key selects every enabled option from the active one to where it lands",
  "Multiple: Ctrl+A selects every enabled option",
  "Disabled options are skipped",
];

const one = (value: string) => `<ui-listbox aria-label="Region"${value ? ` value="${value}"` : ''}><ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option><ui-option value="ca">Canada</ui-option></ui-listbox>`;
// Five options, starting from the middle one, so that Down is not End and Up is not Home.
const five = '<ui-listbox aria-label="Region" value="ca"><ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option><ui-option value="ca">Canada</ui-option><ui-option value="cl">Chile</ui-option><ui-option value="mx">Mexico</ui-option></ui-listbox>';
const many = '<ui-listbox aria-label="Toppings" multiple><ui-option value="a">Anchovies</ui-option><ui-option value="b">Basil</ui-option><ui-option value="c">Capers</ui-option><ui-option value="d">Dill</ui-option></ui-listbox>';
const twelve = `<ui-listbox aria-label="Letter">${'abcdefghijkl'.split('').map((c) => `<ui-option value="${c}">${c.toUpperCase()}</ui-option>`).join('')}</ui-listbox>`;
const sel = (v: string) => `ui-option[value="${v}"]:state(selected)`;

/** <ui-listbox>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "listbox",
  tag: "ui-listbox",
  class: "UIListbox",
  base: "UIFormElement",
  file: "listbox.js",
  css: "listbox.css",
  kinds: ["form-control", "control"],
  summary: "A listbox that is always shown: the element is the control, the ui-option rows the author writes inside it are its choices, one or many selected. It takes part in a form itself and is one tab stop.",
  use: "A choice of one or many among a list that stays in view, at most eight rows tall before it scrolls.",
  avoid: [
    { when: "Space is short, or only the chosen option needs to show until the person opens the list", instead: "ui-select", why: "A listbox stays open on the page, up to eight rows tall." },
  ],
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under; in multiple mode each selected value is one entry under it.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "An empty value is valueMissing: in single mode nothing selected or the option whose value is '', in multiple mode nothing selected.", purpose: "state" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the first selected value in option order, or '' when none is selected. In multiple mode read `values`, the array of every selected value. Writing it selects the options with that value alone and fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the one value selected until the first write, again at a form reset and whenever the attribute changes. Without it nothing is selected.", purpose: "config" },
    { name: "flush", type: "boolean", default: false, note: "No padding (D115): the rows run from border to border, square, with an empty end of 2M less the border, so their text is still 2M from the outer edge as in the default list; the list's own corner clips the first and last rows' grounds, and the active option's ring is drawn inside its row, since the list's edge would cut it. Eight rows tall, border to border.", purpose: "config" },
    { name: "multiple", type: "boolean", default: false, note: "Many options may be selected: the keys move without selecting, Space and a click toggle, Shift extends, Ctrl+A selects all, and the change key is `values`. Each of these keeps a selected value whose option is hidden or absent, as a ui-toggle-group press does; `values`, `setValue` and `setValues` set the whole selection.", purpose: "config" },
  ],
  children: [
    { part: "", by: "author", what: "ui-option elements, at any depth: directly, or in a div with role group, named by its label part or its own aria-label. Nothing is moved or copied; an option with the hidden attribute is left out of the keys and the value.", accepts: ["option", "div"], count: "many" },
    { part: "label", by: "author", what: "Optional, first in a div role=group (L-440, as ui-menu's D166): a span marked data-part=\"label\" with the group's name as text, drawn as a kicker (label size, capitals, spaced, muted), one label line tall, its text where a plain row's text starts (over rows with a start icon it stays at the row's edge). It is not an option: no keys, no typeahead, no value, not in items(), and a click on it picks nothing. It names its group: the element writes aria-labelledby on the group unless the author gave it an aria-label or aria-labelledby, and takes it back when the label leaves.", accepts: ["text"] },
  ],
  effects: [
    { on: "option", does: "Marks the options whose value is selected, and names the active option with aria-activedescendant and :state(active) while the listbox has focus" },
  ],
  events: [
    { name: "beforechange", when: "Before each new selection from a key, a click or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`: key `value` (a string) in single mode, `values` (a frozen array, in option order) in multiple mode; reason `list-navigation` (a moving or typed key in single mode, Shift with a moving key or Ctrl+A in multiple), `item-press` (Space, a click) or `imperative` (`setValue()`, `setValues()`). Cancel it to refuse: the selection stays and the active option still moves. Never for a property write, a form reset, the value attribute or options coming and going.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "A key, a click or an action changed the selection." },
    { name: "change", when: "A key, a click or an action changed the selection." },
  ],
  states: [
    { name: "disabled", means: "Takes no key and no click; it is dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The value is invalid: required and nothing selected, or a custom message is set.", reach: "set by the element itself, from its value" },
    { name: "user-invalid", means: "Invalid and the person has been told: the border takes the critical colour.", reach: "set by the element itself, after a change, a failed submit or a script's checkValidity()" },
  ],
  provides: ["SelectContext"],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "fillIn", default: "Please fill in this field." },
    { key: "selectItem", default: "Please select an item in the list." },
  ],
  tokens: ["--control-text-edge", "--control-border", "--control-height", "--radius-control", "--control-inset", "--control-margin", "--type-kicker", "--type-line-label", "--materials-relief-flush-ground", "--materials-relief-flush-edge", "--materials-relief-flush-shadow", "--control-disabled-opacity"],
  colors: ["--color-critical", "--color-ink", "--color-tint", "--color-field", "--color-muted"],
  properties: [
    { name: "--listbox-border-width", default: "var(--control-border, 1px)" },
    { name: "--listbox-border-color", default: "var(--materials-relief-flush-edge, transparent)", note: "The default state; user-invalid has --listbox-user-invalid-border-color." },
    { name: "--listbox-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--listbox-ring-room", default: "2px", note: "The least padding: the focus ring's width, so the active option's ring at no offset (D66) is whole inside the list, which scrolls; it raises the padding where the inset is smaller (below about 12px text). A pick of L-038, not a derived length." },
    { name: "--listbox-padding", default: "max(var(--control-inset, 0.375em), var(--_listbox-ring-room))", note: "Inside the border, so a row's text, one margin in, sits one margin plus one margin from the outer edge, as in a select's list; never under --listbox-ring-room." },
    { name: "--listbox-max-height", default: "calc(8 * var(--control-height, 2.375em) + 2 * (var(--_listbox-border-width) + var(--_listbox-padding)))", note: "Eight rows and the padding and border round them (one margin each side, more at 10px text where --listbox-ring-room is the padding), the select's list's cap: past it the listbox scrolls." },
    { name: "--listbox-bg", default: "var(--materials-relief-flush-ground, var(--color-field, gainsboro))" },
    { name: "--listbox-fg", default: "var(--color-ink, black)" },
    { name: "--listbox-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--listbox-focus-offset", default: "0px" },
    { name: "--listbox-selected-bg", default: "var(--color-tint, paleturquoise)", note: "The ground of a selected option." },
    { name: "--listbox-active-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "The outline of the active option, on its row's edge (offset 0 by default, D66); the option's own active tint is taken away here." },
    { name: "--listbox-active-ring-offset", default: "0px" },
    { name: "--listbox-user-invalid-border-color", default: "var(--color-critical, indianred)" },
    { name: "--listbox-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "While disabled." },
    { name: "--listbox-flush-end-width", default: "calc(var(--control-text-edge, 0.875em) - var(--_listbox-border-width))", note: "A flush list's empty row end (D115): 2M less the border, so a row's text is 2M from the outer edge." },
    { name: "--listbox-flush-max-height", default: "calc(8 * var(--control-height, 2.375em) + 2 * var(--_listbox-border-width))", note: "A flush list's cap: eight rows and the border, no padding." },
    { name: "--listbox-flush-active-ring-color", default: "var(--color-ink, black)", note: "A flush list's active option takes an inset line of the ring room's width in this colour instead of the ring, which the list would clip at its sides (rows reach the border)." },
    { name: "--listbox-shadow", default: "var(--materials-relief-flush-shadow, none)", note: "Its shadow: the flush relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--listbox-label-fg", default: "var(--color-muted, dimgray)", note: "A group's label part (L-440): its text, muted as the kicker role is." },
    { name: "--listbox-label-font-size", default: "var(--type-kicker, 0.875em)" },
    { name: "--listbox-label-line-height", default: "var(--type-line-label, calc(22em / 14))", note: "Its height: one label line. The first row follows with no gap." },
    { name: "--listbox-label-font-weight", default: "500" },
    { name: "--listbox-label-tracking", default: "0.16em", note: "No token: the letter spacing the kicker role has, as --menu-label-tracking copies it." },
    { name: "--listbox-label-text-transform", default: "uppercase" },
    { name: "--listbox-label-start", default: "var(--control-margin, calc(0.4375em / 0.875))", note: "Where its text starts: a row's empty end, one margin (a flush list uses --listbox-flush-end-width)." },
    { name: "--listbox-width", default: "max-content", note: "Its width. Unset, the element measures its widest row at the selected weight and uses that, so selecting a row never widens it; max-content until the first measure. max-width: 100% still caps it." },
  ],
  a11y: { role: "listbox (on the element, with a tab stop, aria-activedescendant, aria-multiselectable and aria-required)", name: "A ui-field around it, a label for its id, or aria-label on the element.", keys: KEYS,
    apgPattern: { name: "Listbox", url: "https://www.w3.org/WAI/ARIA/apg/patterns/listbox/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: five, start: "tab", keys: ["ArrowDown"], expect: { focus: "ui-listbox", active: 'ui-option[value="cl"]', states: { [sel('cl')]: true, [sel('ca')]: false }, changes: 1 } },
      { says: KEYS[0], markup: five, start: "tab", keys: ["ArrowUp"], expect: { active: 'ui-option[value="us"]', states: { [sel('us')]: true }, changes: 1 } },
      { says: KEYS[0], markup: five, start: "tab", keys: ["Home"], expect: { active: 'ui-option[value="eu"]', states: { [sel('eu')]: true }, changes: 1 } },
      { says: KEYS[0], markup: five, start: "tab", keys: ["End"], expect: { active: 'ui-option[value="mx"]', states: { [sel('mx')]: true }, changes: 1 } },
      { says: KEYS[0], markup: one('ca'), start: "tab", before: ["ArrowUp"], keys: ["ArrowDown", "ArrowDown"], expect: { active: 'ui-option[value="ca"]', states: { [sel('ca')]: true }, changes: 1 } },
      { says: KEYS[0], markup: twelve, start: "tab", keys: ["PageDown"], expect: { active: 'ui-option[value="k"]', states: { [sel('k')]: true }, changes: 1 } },
      { says: KEYS[0], markup: twelve, start: "tab", before: ["End"], keys: ["PageUp"], expect: { active: 'ui-option[value="b"]', states: { [sel('b')]: true }, changes: 1 } },
      { says: KEYS[1], markup: one(''), start: "tab", keys: ["Space"], expect: { active: 'ui-option[value="eu"]', states: { [sel('eu')]: true }, changes: 1 } },
      { says: KEYS[1], markup: many, start: "tab", before: ["ArrowDown"], keys: ["Space"], expect: { active: 'ui-option[value="b"]', states: { [sel('b')]: true, [sel('a')]: false }, changes: 1 } },
      { says: KEYS[1], markup: many, start: "tab", before: ["Space"], keys: ["Space"], expect: { states: { [sel('a')]: false }, changes: 1 } },
      { says: KEYS[2], markup: one('eu'), start: "tab", keys: ["c"], expect: { active: 'ui-option[value="ca"]', states: { [sel('ca')]: true }, changes: 1 } },
      { says: KEYS[2], markup: many, start: "tab", keys: ["c"], expect: { active: 'ui-option[value="c"]', states: { 'ui-option:state(selected)': false }, changes: 0 } },
      { says: KEYS[3], markup: many, start: "tab", keys: ["ArrowDown", "ArrowDown"], expect: { active: 'ui-option[value="c"]', states: { 'ui-option:state(selected)': false }, changes: 0 } },
      { says: KEYS[3], markup: many, start: "tab", keys: ["Shift+ArrowDown"], expect: { active: 'ui-option[value="b"]', states: { [sel('a')]: true, [sel('b')]: true, [sel('c')]: false }, changes: 1 } },
      { says: KEYS[3], markup: many, start: "tab", before: ["ArrowDown"], keys: ["Shift+End"], expect: { active: 'ui-option[value="d"]', states: { [sel('a')]: false, [sel('b')]: true, [sel('d')]: true }, changes: 1 } },
      { says: KEYS[4], markup: many, start: "tab", keys: ["Control+a"], expect: { states: { 'ui-option:not(:state(selected))': false }, changes: 1 } },
      { says: KEYS[5], markup: '<ui-listbox aria-label="Region" value="eu"><ui-option value="eu">Europe</ui-option><ui-option value="us" disabled>United States</ui-option><ui-option value="ca">Canada</ui-option></ui-listbox>', start: "tab", keys: ["ArrowDown"], expect: { active: 'ui-option[value="ca"]', states: { [sel('ca')]: true }, changes: 1 } },
    ],
  },
  example: "<ui-listbox name=\"region\" aria-label=\"Region\" value=\"us\"><ui-option value=\"eu\">Europe</ui-option><ui-option value=\"us\">United States</ui-option><ui-option value=\"ca\">Canada</ui-option></ui-listbox>",
  examples: [
    { title: "Many may be selected, with a disabled option", markup: "<ui-listbox name=\"toppings\" aria-label=\"Toppings\" multiple><ui-option value=\"a\">Anchovies</ui-option><ui-option value=\"b\">Basil</ui-option><ui-option value=\"c\" disabled>Capers</ui-option></ui-listbox>" },
    { title: "Options in groups, each named by a visible label", markup: "<ui-listbox name=\"city\" aria-label=\"City\"><div role=\"group\"><span data-part=\"label\">Europe</span><ui-option value=\"ams\">Amsterdam</ui-option><ui-option value=\"ber\">Berlin</ui-option></div><div role=\"group\"><span data-part=\"label\">Asia</span><ui-option value=\"tyo\">Tokyo</ui-option></div></ui-listbox>" },
  ],
  rules: [
    { id: "needs-name", text: "A listbox has no name of its own: put it in a ui-field with a label, or give it aria-label." },
  ],
  counterExamples: [
    { title: "A listbox with no name", markup: "<ui-listbox name=\"region\"><ui-option value=\"eu\">Europe</ui-option></ui-listbox>", breaks: "needs-name", fix: "<ui-listbox name=\"region\" aria-label=\"Region\"><ui-option value=\"eu\">Europe</ui-option></ui-listbox>" },
  ],
  behaviour: [
    "Selection is by value: `values` is the values of the selected options in option order, each once, a frozen array; `value` is its first, or ''. A value no option has is kept and not read: an option that arrives later with it is selected, and one that leaves takes its value out of what `values` reads until it comes back. Two options with one value both read selected. Single mode reads only the first selected value in option order.",
    "An option whose value is '' (value=\"\") is a value like any other, as in ui-select: a key, a click, the attribute value=\"\" or a write of '' select it, and `value` then reads '' as it does with nothing selected (`values` tells them apart: [''] or []); it is submitted as '', and in single mode required reads it as missing, as a select does. Moving onto it when nothing is selected changes no `value`, so it is selected with no event, as a select's pick of it is. Picked, not confirmed. The value attribute names one value, in both modes; to start with many selected, write `values`. A change of the attribute, and a form reset, put the selection back to it; writing `value` or `values` fires no event.",
    "The form gets the value in single mode and one entry per selected value under `name` in multiple mode; nothing when none is selected. Required: in single mode an empty `value` (nothing selected, or the option whose value is '') is valueMissing, in multiple mode nothing selected.",
    "Actions for a script or an agent: `setValue(valueOrLabel)` selects that one option (a value first, then a label ignoring case); `setValues(list)` selects the options a list names, leaving out disabled and unknown ones (in single mode the first of them in option order). Both go through the change path with reason `imperative` and return true only if the selection changed. `items()` returns `[{ value, label, disabled? }]`. The static agent's key is `value`; in multiple mode an agent reads `values`, listed under its state.",
    "Focus stays on the element. On focus the active option stays where it was if it is still there and enabled; else it is the first selected enabled option, else the first enabled one. Focus by a key (Tab) scrolls the list to show it; focus by a press leaves the scroll as it is, so the first click on any row in view lands on that row; it is shown (ringed, :state(active)) only while the listbox has focus. A click selects (single) or toggles (multiple) the clicked option and makes it active; hovering moves nothing. A refused change leaves the selection and the active option where the key moved it.",
    "Shift with an arrow, Page, Home or End selects every enabled option from the active one to where it lands, the two ends included, and keeps what was selected. Ctrl+A (or Cmd+A) selects every enabled option and keeps the disabled ones that were. Typed keys never extend.",
    "Typeahead matches the start of an option's text, ignoring case, from the first option; the same character again steps on from the active one; the string resets 500 ms after the last key, and Space belongs to it while it lives, so a letter then Space neither selects nor toggles. A held Space acts once. (These sentences need a timer or a held key, which a keymap row cannot hold.)",
    "Options may be added, removed, hidden, relabelled or disabled at any time: the keys and the value follow. An option that is hidden, or sits in a hidden element inside the listbox (a hidden group), is left out: never active, never reached by a key, not read in the value and not in `items()`. An active option that leaves or becomes disabled is dropped, and the next key starts from an end: Down and Page Down from the first enabled option, Up and Page Up from the last. A listbox removed and appended again shows no active option until it is focused. The listbox scrolls itself, never the page, to show the active option.",
    "Geometry: rows are one control tall (ui-option's own) inside one margin of padding, the border counted, so the listbox is n control heights plus two margins tall, capped at eight rows (8H + 2M) where it scrolls. It has the control's corner, a border and no shadow under Flat. A selected row has the tint ground; the active row is ringed inside its row with the focus ring, and the listbox draws the focus ring outside when it is focused by the keyboard.",
    "A disabled listbox, its own or a fieldset's, takes no key, no click and no focus by a press, and shows no active option.",
    "A selected option that becomes disabled stays selected and is still submitted; keys and clicks cannot change it. A selected row has weight 500 and the listbox is as wide as its widest row at that weight, selected or not (measured by the element; a page's --listbox-width sets it instead), so selecting a row never widens it.",
    "Under forced colours a selected option has a line along its top and its bottom; the active option keeps its ring, or its line when flush.",
    "Under forced colours a disabled option is drawn at the listbox's disabled opacity (--listbox-disabled-opacity, 0.45), once in a disabled listbox, and an invalid listbox has a 2px line all round, its border and an inset line, in the text's colour, 1px more than the border where that is thicker than 1px.",
  ],
});
