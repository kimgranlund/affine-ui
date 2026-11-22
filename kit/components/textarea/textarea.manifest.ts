import { defineComponent } from '../../manifest.ts';

/** <ui-textarea>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "textarea",
  tag: "ui-textarea",
  class: "UITextarea",
  base: "UIElement",
  file: "textarea.js",
  css: "textarea.css",
  level: "control",
  summary: "A multi-line control around a native textarea the author writes.",
  props: [
    { name: "mono", type: "boolean", default: false, note: "Monospace, at the label size." },
  ],
  children: [
    { part: "input", by: "author", what: "A native textarea marked data-part=\"input\". It is the author's native control: it carries the name, the value and every constraint, and takes part in the form by itself." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--inset", "--line-body", "--text-edge", "--text-label"],
  colors: ["--color-bad", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "textbox (the native textarea)", name: "A ui-field around it, a label element, or aria-label on the textarea.", keys: [] },
  example: "<ui-textarea><textarea data-part=\"input\" name=\"note\" rows=\"3\" placeholder=\"Why\"></textarea></ui-textarea>",
  notes: [],
});
