import { defineComponent } from '../../manifest.ts';

/** <ui-input>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "input",
  tag: "ui-input",
  class: "UIInput",
  base: "UIFormElement",
  file: "input.js",
  level: "control",
  summary: "A composite text input with the anatomy of a button. The native input is inside, so typing, autofill and validation are the browser's own.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "type", type: "string", default: "text", note: "Any native text-like type: text, email, search, tel, url, password." },
    { name: "placeholder", type: "string", default: "" },
    { name: "label", type: "string", default: "", note: "The accessible name when there is no ui-field." },
    { name: "pattern", type: "string", default: "" },
    { name: "autocomplete", type: "string", default: "" },
    { name: "readonly", type: "boolean", default: false },
  ],
  slots: [
    { name: "start", accepts: "ui-icon, or a text affix in a span." },
    { name: "end", accepts: "ui-icon, a span, a kbd key hint, or a nested ui-button size=\"sm\" or ui-switch." },
  ],
  events: [
    { name: "input", when: "Each keystroke." },
    { name: "change", when: "When the user commits a value." },
  ],
  states: ["disabled", "invalid", "user-invalid"],
  parts: ["box", "input"],
  provides: [],
  consumes: ["FieldContext"],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--margin", "--mark", "--nested-height", "--nested-radius", "--slot", "--text-label"],
  colors: ["--color-bad", "--color-bench", "--color-edge", "--color-ink", "--color-line", "--color-muted", "--color-paper"],
  a11y: { role: "textbox (the native input inside)", name: "label, else the ui-field label, else the placeholder.", keys: ["Enter submits the form"] },
  example: "<ui-input name=\"email\" type=\"email\" placeholder=\"Work email\" required><ui-icon slot=\"start\" name=\"user\"></ui-icon></ui-input>",
  notes: ["Text sits two margins from the edge; an icon box or a nested control sits one."],
});
