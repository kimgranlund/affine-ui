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
    { name: "input", when: "When the value changes." },
    { name: "change", when: "When the value changes." },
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
