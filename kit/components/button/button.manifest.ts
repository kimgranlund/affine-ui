import { defineComponent } from '../../manifest.ts';

/** <ui-button>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "button",
  tag: "ui-button",
  class: "UIButton",
  base: "UIFormElement",
  file: "button.js",
  css: "button.css",
  level: "control",
  summary: "A button. The element is the control; its children are the label and any icons, in the order written.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "Submitted with the name when this button submits the form." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "variant", type: "enum", default: "default", values: ["default", "primary", "quiet"] },
    { name: "type", type: "enum", default: "button", values: ["button", "submit", "reset"], note: "What activation does to the form." },
    { name: "size", type: "enum", default: "md", values: ["md", "sm"], note: "sm is a nested control, one slot tall, for the inside of an input." },
  ],
  children: [
    { part: "", by: "author", what: "The label text, and ui-icon elements before or after it. An icon and no text makes an icon button: give it aria-label." },
    { part: "submit", by: "element", what: "While type is submit: a hidden native submit button, so the form has a default button for Enter and a real submitter." },
  ],
  events: [
    { name: "click", when: "On activation by pointer, Enter or Space. A disabled button fires none." },
  ],
  states: ["disabled"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--margin", "--nested-height", "--nested-radius", "--text-edge", "--text-label"],
  colors: ["--color-accent", "--color-bench", "--color-edge", "--color-ink", "--color-on-accent", "--color-tint"],
  properties: [],
  a11y: { role: "button (on the element)", name: "Its text, or aria-label on the element. aria-pressed, aria-expanded and aria-haspopup go on the element too.", keys: ["Enter and Space activate"] },
  example: "<ui-button variant=\"primary\" type=\"submit\"><ui-icon name=\"plus\"></ui-icon>Send invite</ui-button>",
  notes: [
    "A toggle button: set aria-pressed on the element.",
    "The padding assumes its icons are ui-icon elements written directly inside it.",
  ],
});
