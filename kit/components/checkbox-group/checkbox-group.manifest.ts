import { defineComponent } from '../../manifest.ts';

const boxes = '<ui-checkbox value="basil">Basil</ui-checkbox><ui-checkbox value="dill">Dill</ui-checkbox><ui-checkbox value="sage">Sage</ui-checkbox>';

/** <ui-checkbox-group>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "checkbox-group",
  tag: "ui-checkbox-group",
  class: "UICheckboxGroup",
  base: "UIFormElement",
  file: "checkbox-group.js",
  css: "checkbox-group.css",
  kinds: ["group", "form-control"],
  summary: "Holds the checked values of the ui-checkbox elements inside it as one list, and submits one entry per value under its name.",
  use: "Several choices among seven or fewer, all visible at once, held as one answer of the form: the checked boxes sit in a column inside it, or in a row when each label is one word, with an optional least and most. A2UI's ChoicePicker with several choices shown as check boxes.",
  avoid: [
    { when: "Short, and more than seven to draw every box at once", instead: "ui-listbox multiple", why: "Every box is drawn at once, in a column; a listbox with multiple stays on the page and scrolls inside its own room." },
    { when: "Too long to scan, so the person types to find them", instead: "ui-combobox multiple", why: "A combobox with multiple filters by what is typed and shows the chosen ones as chips; a checkbox group draws every option." },
  ],
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key the values are submitted under: one entry for each checked value. With no name nothing is submitted. A2UI's value path, which names where the list is kept.", purpose: "id" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the first checked value in box order, or '' when none is checked. Read `values` for the whole list. Writing it checks that box alone and fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the values checked until the first write, written as words separated by whitespace (a value with a space is written by property only); again at a form reset and whenever the attribute changes. A2UI's value. Without it nothing is checked; a box's own `checked` attribute is overridden by the group.", purpose: "config" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled. The boxes are dimmed and take no press.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "At least one box must be checked: with none the group is invalid (valueMissing).", purpose: "state" },
    { name: "min", type: "number", default: 0, note: "The fewest boxes that may be checked: fewer makes the group invalid (rangeUnderflow); a box can still be unchecked below it. 0 is no least. A2UI's minAllowedSelections.", purpose: "config" },
    { name: "max", type: "number", default: 0, note: "The most boxes that may be checked: a press that would check one more does nothing (no event), and a list written by property above it is invalid (rangeOverflow). 0 is no most. A2UI's maxAllowedSelections.", purpose: "config" },
    { name: "orientation", type: "enum", default: "vertical", values: ["vertical", "horizontal"], note: "Which way the boxes run. The layout alone: the keys are the same, and role group takes no aria-orientation.", purpose: "config", valueNotes: {
      vertical: "A column, one field gap apart: the usual one, easy to scan, whatever the length of the labels.",
      horizontal: "A row, one row gap apart, that wraps: a few options with a word each, such as the days of a week.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "ui-checkbox elements, at any depth, each with a value and its label and no name of its own.", accepts: ["form-control", "group"], count: "many" },
  ],
  effects: [
    { on: "option", does: "Sets each box's checked to whether its value is in the list, and takes over each box's own change: the box's beforechange is cancelled and the group proposes the new list" },
  ],
  events: [
    { name: "beforechange", when: "Before each new list from a press or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`: key `values` (a frozen array, in box order), reason `item-press` (a box's click or Space) or `imperative` (`setValues()`, or a box's `setChecked()`). Cancel it to refuse: the list and the box stay. A box's own beforechange, input and change are not heard past the group. Never for a property write, the value attribute or a form reset.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When the person checks or unchecks a box, or `setValues()` or an agent's action changes the list." },
    { name: "change", when: "When the person checks or unchecks a box, or `setValues()` or an agent's action changes the list." },
  ],
  states: [
    { name: "disabled", means: "Takes no press; the boxes are dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The list is invalid: required and empty, fewer than min, more than max, or a custom message is set.", reach: "set by the element itself, from its values" },
    { name: "user-invalid", means: "Invalid and the person has been told.", reach: "set by the element itself, after a change, a failed submit or a script's checkValidity()" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "fillIn", default: "Please fill in this field." },
    { key: "chooseOne", default: "Please choose at least one." },
    { key: "chooseAtLeast", default: "Please choose at least {min}.", params: ["min"] },
    { key: "chooseAtMost", default: "Please choose at most {max}.", params: ["max"] },
  ],
  tokens: ["--control-disabled-opacity", "--control-row-gap", "--levels-field-gap"],
  colors: [],
  properties: [
    { name: "--checkbox-group-gap", default: "var(--levels-field-gap, 0.4375em)", note: "The space between the boxes in a column." },
    { name: "--checkbox-group-horizontal-gap", default: "var(--control-row-gap, 0.875em)", note: "With orientation horizontal: the space between the boxes, and between the lines when they wrap; the gap between controls side by side." },
    { name: "--checkbox-group-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "The opacity of the boxes while the group is disabled." },
  ],
  a11y: { role: "group (on the element)", name: "aria-label on the element, or a ui-field around it.", keys: ["Space toggles the focused box"] },
  example: `<ui-checkbox-group name="herbs" value="basil" aria-label="Herbs">${boxes}</ui-checkbox-group>`,
  examples: [
    { title: "At least one and at most two, named by a ui-field", markup: `<ui-field label="Herbs"><ui-checkbox-group name="herbs" value="basil" min="1" max="2">${boxes}</ui-checkbox-group></ui-field>` },
    { title: "Required, with a disabled box", markup: `<ui-checkbox-group name="herbs" required aria-label="Herbs"><ui-checkbox value="basil">Basil</ui-checkbox><ui-checkbox value="dill" disabled>Dill</ui-checkbox></ui-checkbox-group>` },
    { title: "Short labels in a row", markup: `<ui-checkbox-group name="herbs" value="basil" orientation="horizontal" aria-label="Herbs">${boxes}</ui-checkbox-group>` },
  ],
  rules: [
    { id: "needs-name", text: "A checkbox group has no name of its own: put it in a ui-field with a label, or give it aria-label." },
  ],
  counterExamples: [
    { title: "A checkbox group with no name", markup: `<ui-checkbox-group name="herbs">${boxes}</ui-checkbox-group>`, breaks: "needs-name", fix: `<ui-checkbox-group name="herbs" aria-label="Herbs">${boxes}</ui-checkbox-group>` },
  ],
  behaviour: [
    "The boxes are the author's ui-checkbox elements and follow the list: each one's `checked` is written from the group, so a box's own `checked` attribute does not start it checked; write the group's `value`. Leave `name` off the boxes, or each is submitted twice.",
    "The form gets one entry per checked value under the group's name, in box order, and nothing when none is checked. A form reset puts back the value attribute's words.",
    "Actions for a script or an agent: `setValues(list)` checks the boxes a list of values or labels names, leaving out disabled and unknown ones and anything past `max`; it goes through the change path with reason `imperative` and returns true only if the list changed. `items()` returns `[{ value, label, disabled? }]`.",
  ],
});
