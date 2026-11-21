import { defineComponent } from '../../manifest.ts';

/** <ui-checkbox>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "checkbox",
  tag: "ui-checkbox",
  class: "UICheckbox",
  base: "UIToggleElement",
  file: "checkbox.js",
  level: "control",
  summary: "A checkbox. The mark is F + 2 and sits in a slot-sized box.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "on", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "checked", type: "boolean", default: false },
  ],
  slots: [
    { name: "", accepts: "The label." },
  ],
  events: [
    { name: "input", when: "On toggle." },
    { name: "change", when: "On toggle." },
  ],
  states: ["checked", "disabled", "invalid", "user-invalid"],
  parts: ["mark"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--gutter", "--mark", "--mark-radius", "--nested-radius", "--slot"],
  colors: ["--color-accent", "--color-ink", "--color-on-accent", "--color-paper"],
  a11y: { role: "checkbox (on the element)", name: "Its label.", keys: ["Space"] },
  example: "<ui-checkbox name=\"updates\" checked>Email me updates</ui-checkbox>",
  notes: ["Submits value only while checked."],
});
