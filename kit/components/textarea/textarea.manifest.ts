import { defineComponent } from '../../manifest.ts';

/** <ui-textarea>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "textarea",
  tag: "ui-textarea",
  class: "UITextarea",
  base: "UIFormElement",
  file: "textarea.js",
  level: "control",
  summary: "A multi-line control with the same border, radius and text edge as a one-line one.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "placeholder", type: "string", default: "" },
    { name: "label", type: "string", default: "" },
    { name: "rows", type: "number", default: 2 },
    { name: "mono", type: "boolean", default: false, note: "Monospace at the label size, for code and tables." },
    { name: "readonly", type: "boolean", default: false },
  ],
  slots: [
  ],
  events: [
    { name: "input", when: "Each keystroke." },
    { name: "change", when: "When the user commits a value." },
  ],
  states: ["disabled", "invalid", "user-invalid"],
  parts: ["input"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--inset", "--line-body", "--text-edge", "--text-label"],
  colors: ["--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "textbox, multiline (the native textarea inside)", name: "label, else the placeholder.", keys: [] },
  example: "<ui-textarea name=\"note\" rows=\"3\" label=\"Reason\"></ui-textarea>",
  notes: [],
});
