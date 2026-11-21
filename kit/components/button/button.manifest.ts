import { defineComponent } from '../../manifest.ts';

/** <ui-button>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "button",
  tag: "ui-button",
  class: "UIButton",
  base: "UIFormElement",
  file: "button.js",
  level: "control",
  summary: "A button. H tall; an icon box sits one margin from the edge, label text two.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "variant", type: "enum", default: "default", values: ["default", "primary", "quiet"] },
    { name: "type", type: "enum", default: "button", values: ["button", "submit", "reset"], note: "submit and reset act on the owning form." },
    { name: "size", type: "enum", default: "md", values: ["md", "sm"], note: "sm is a nested control: one slot tall, to sit inside an input." },
  ],
  slots: [
    { name: "", accepts: "The label. Empty makes it an icon button: give it aria-label." },
    { name: "start", accepts: "ui-icon" },
    { name: "end", accepts: "ui-icon" },
  ],
  events: [
    { name: "click", when: "Native. Not fired while disabled." },
  ],
  states: ["disabled"],
  parts: ["control"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--margin", "--nested-height", "--nested-radius", "--text-label"],
  colors: ["--color-accent", "--color-bench", "--color-edge", "--color-ink", "--color-on-accent", "--color-tint"],
  a11y: { role: "button (the native button inside)", name: "Its label, or aria-label on the element. aria-label, aria-pressed, aria-expanded and aria-haspopup are forwarded to the button inside.", keys: ["Enter", "Space"] },
  example: "<ui-button variant=\"primary\" type=\"submit\"><ui-icon slot=\"start\" name=\"plus\"></ui-icon>New member</ui-button>",
  notes: ["A toggle button: set aria-pressed=\"true\" or \"false\" on the element.", "Its form value is always null."],
});
