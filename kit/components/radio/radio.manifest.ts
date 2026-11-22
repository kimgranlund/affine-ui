import { defineComponent } from '../../manifest.ts';

/** <ui-radio>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "radio",
  tag: "ui-radio",
  class: "UIRadio",
  base: "UIElement",
  file: "radio.js",
  css: "radio.css",
  level: "control",
  summary: "One choice in a ui-radio-group. Checked is whether the group's value equals its own.",
  props: [
    { name: "value", type: "string", default: "" },
    { name: "disabled", type: "boolean", default: false },
  ],
  children: [
    { part: "mark", by: "element", what: "The round mark, before the label." },
    { part: "", by: "author", what: "The label." },
  ],
  events: [
  ],
  states: ["checked", "disabled"],
  provides: [],
  consumes: ["RadioContext"],
  tokens: ["--border", "--gutter", "--mark", "--nested-radius", "--slot"],
  colors: ["--color-accent", "--color-ink", "--color-on-accent", "--color-paper"],
  properties: [],
  a11y: { role: "radio (on the element)", name: "Its text.", keys: ["Space selects; the group handles the arrows"] },
  example: "<ui-radio value=\"team\">Team</ui-radio>",
  notes: [],
});
