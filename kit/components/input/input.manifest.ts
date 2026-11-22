import { defineComponent } from '../../manifest.ts';

/** <ui-input>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "input",
  tag: "ui-input",
  class: "UIInput",
  base: "UIElement",
  file: "input.js",
  css: "input.css",
  level: "control",
  summary: "The box around a native input the author writes: icons, affixes and nested controls sit inside it, before or after the input.",
  props: [
  ],
  children: [
    { part: "input", by: "author", what: "A native input marked data-part=\"input\". It is the author's native control: it carries the name, the value and every constraint, and takes part in the form by itself." },
    { part: "", by: "author", what: "Before or after the input: ui-icon, a text affix in a span, a kbd key hint, or a nested ui-button size=\"sm\" or ui-switch." },
  ],
  events: [
    { name: "input", when: "The native input's own, each keystroke." },
    { name: "change", when: "The native input's own, when the user commits a value." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--margin", "--mark", "--nested-height", "--nested-radius", "--slot", "--text-label"],
  colors: ["--color-bad", "--color-bench", "--color-edge", "--color-ink", "--color-line", "--color-muted", "--color-paper"],
  a11y: { role: "textbox (the native input)", name: "A ui-field around it, a label element, or aria-label on the input.", keys: ["Enter submits the form, as in any native input"] },
  example: "<ui-input><ui-icon name=\"user\"></ui-icon><input data-part=\"input\" name=\"email\" type=\"email\" placeholder=\"Work email\" required></ui-input>",
  notes: [
    "The box reads the input's own state: :disabled, :user-invalid and focus. Disable or constrain the input, not the box.",
    "A press anywhere in the box that is not on a control of its own moves the focus to the input.",
  ],
});
