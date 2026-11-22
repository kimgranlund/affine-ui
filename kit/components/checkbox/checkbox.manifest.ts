import { defineComponent } from '../../manifest.ts';

/** <ui-checkbox>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "checkbox",
  tag: "ui-checkbox",
  class: "UICheckbox",
  base: "UIToggleElement",
  file: "checkbox.js",
  css: "checkbox.css",
  level: "control",
  summary: "A checkbox. The element is the control; its children are its label.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "on", note: "Submitted with the name while checked." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "checked", type: "boolean", default: false },
  ],
  children: [
    { part: "mark", by: "element", what: "The box and its tick, before the label." },
    { part: "", by: "author", what: "The label." },
  ],
  events: [
    { name: "input", when: "When the user toggles it." },
    { name: "change", when: "When the user toggles it." },
  ],
  states: ["checked", "disabled", "invalid", "user-invalid"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--gutter", "--mark", "--mark-radius", "--nested-radius", "--slot"],
  colors: ["--color-accent", "--color-ink", "--color-on-accent", "--color-paper"],
  properties: [],
  a11y: { role: "checkbox (on the element)", name: "Its text, or aria-label on the element.", keys: ["Space toggles"] },
  example: "<ui-checkbox name=\"updates\" checked>Email me updates</ui-checkbox>",
  notes: [],
});
