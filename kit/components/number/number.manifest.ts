import { defineComponent } from '../../manifest.ts';

/** <ui-number>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "number",
  tag: "ui-number",
  class: "UINumber",
  base: "UIElement",
  file: "number.js",
  css: "number.css",
  level: "control",
  summary: "A value box around a native text input: a unit, a number, and arrow keys that step it inside min and max.",
  props: [
    { name: "min", type: "number", default: -Infinity },
    { name: "max", type: "number", default: Infinity },
    { name: "step", type: "number", default: 1 },
    { name: "unit", type: "string", default: "", note: "Shown before the number, hidden from assistive technology: say it in the input's name." },
  ],
  children: [
    { part: "", by: "author", what: "Before the input: one ui-icon, in place of a unit. Its box sits one margin from the edge." },
    { part: "unit", by: "element", what: "The unit, before the input." },
    { part: "input", by: "author", what: "A native text input marked data-part=\"input\". It is the author's native control: it carries the name, the value and every constraint, and takes part in the form by itself." },
  ],
  events: [
    { name: "step", when: "Before an arrow key or stepBy() changes the value. detail: { direction, value }. Cancel it to take the step over." },
    { name: "input", when: "The native input's own; also after a step." },
    { name: "change", when: "The native input's own; also after a step." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--text-edge", "--text-label"],
  colors: ["--color-bad", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "spinbutton (written on the native input, with aria-valuenow, aria-valuemin and aria-valuemax)", name: "A ui-field around it, a label element, or aria-label on the input.", keys: ["ArrowUp and ArrowDown step", "Shift steps by ten", "Alt steps by a fifth"] },
  example: "<ui-number min=\"0\" max=\"4\" step=\"0.5\" unit=\"×F\"><input data-part=\"input\" name=\"slope\" value=\"2\" aria-label=\"Slot slope (×F)\"></ui-number>",
  notes: [
    "Something that is not a number inside min and max makes the input invalid through setCustomValidity, so the form will not submit it.",
    "A script that writes the input's value sets it through the element's value property, or calls update() afterwards: a script write fires no event.",
  ],
});
