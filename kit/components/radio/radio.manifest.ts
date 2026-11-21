import { defineComponent } from '../../manifest.ts';

/** <ui-radio>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "radio",
  tag: "ui-radio",
  class: "UIRadio",
  base: "UIElement",
  file: "radio.js",
  level: "control",
  summary: "One choice in a ui-radio-group. It holds no state: checked is whether the group's value equals its own.",
  props: [
    { name: "value", type: "string", default: "" },
    { name: "disabled", type: "boolean", default: false },
  ],
  slots: [
    { name: "", accepts: "The label." },
  ],
  events: [
  ],
  states: ["checked", "disabled"],
  parts: ["mark"],
  provides: [],
  consumes: ["RadioContext"],
  tokens: ["--border", "--gutter", "--mark", "--nested-radius", "--slot"],
  colors: ["--color-accent", "--color-ink", "--color-on-accent", "--color-paper"],
  a11y: { role: "radio (on the element)", name: "Its label.", keys: ["Space"] },
  example: "<ui-radio value=\"team\">Team</ui-radio>",
  notes: [],
});
