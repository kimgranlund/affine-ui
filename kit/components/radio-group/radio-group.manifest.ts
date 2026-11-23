import { defineComponent } from '../../manifest.ts';

/** <ui-radio-group>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "radio-group",
  tag: "ui-radio-group",
  class: "UIRadioGroup",
  base: "UIFormElement",
  file: "radio-group.js",
  css: "radio-group.css",
  level: "group",
  summary: "Holds one value for the radios inside it, at any depth, and is one tab stop.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
  ],
  children: [
    { part: "", by: "author", what: "ui-radio elements, at any depth." },
  ],
  events: [
    { name: "beforechange", when: "Before each new value from a gesture or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, with reason `item-press` (a radio's click or Space), `list-navigation` (an arrow key) or `imperative` (an action). Cancel it to refuse the change: the value stays, and focus stays where an arrow key moved it. Never for a property write or a form reset." },
    { name: "input", when: "When the user picks a radio, or `setValue()`, `select()` or an agent's action does." },
    { name: "change", when: "When the user picks a radio, or `setValue()`, `select()` or an agent's action does." },
  ],
  states: ["disabled", "invalid", "user-invalid"],
  provides: ["RadioContext"],
  consumes: [],
  tokens: ["--field-gap"],
  colors: [],
  properties: [
    { name: "--radio-group-gap", default: "var(--field-gap, 0.4375em)", note: "The space between the radios." },
  ],
  a11y: { role: "radiogroup (on the element)", name: "aria-label on the element, or a ui-field around it.", keys: ["Arrow keys move and select"] },
  example: "<ui-radio-group name=\"plan\" value=\"team\" aria-label=\"Plan\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio></ui-radio-group>",
  notes: [],
});
