import { defineComponent } from '../../manifest.ts';

/** <ui-number>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "number",
  tag: "ui-number",
  class: "UINumber",
  base: "UIFormElement",
  file: "number.js",
  level: "control",
  summary: "A value box: a unit and a number, stepped with the arrow keys.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "min", type: "number", default: -Infinity },
    { name: "max", type: "number", default: Infinity },
    { name: "step", type: "number", default: 1 },
    { name: "unit", type: "string", default: "", note: "Shown before the number, e.g. px." },
    { name: "label", type: "string", default: "" },
    { name: "placeholder", type: "string", default: "" },
  ],
  slots: [
  ],
  events: [
    { name: "step", when: "Before an arrow-key step is applied. detail: { direction, value }. Cancel it to take the step over." },
    { name: "input", when: "Each keystroke and each step." },
    { name: "change", when: "When a value is committed." },
  ],
  states: ["disabled", "invalid", "user-invalid"],
  parts: ["box", "unit", "input"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--text-edge", "--text-label"],
  colors: ["--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "spinbutton (the native input inside)", name: "label, with the unit in brackets.", keys: ["ArrowUp / ArrowDown step", "Shift steps by ten", "Alt steps by a fifth"] },
  example: "<ui-number name=\"slope\" min=\"0\" max=\"4\" step=\"0.5\" value=\"2\" unit=\"×F\" label=\"Slot slope\"></ui-number>",
  notes: [],
});
