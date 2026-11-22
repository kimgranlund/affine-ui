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
  properties: [
    { name: "--radio-gap", default: "var(--gutter, 0.4375em)" },
    { name: "--radio-min-height", default: "max(var(--slot, 1.5em), var(--radio-mark-size))" },
    { name: "--radio-radius", default: "var(--nested-radius, 0.1875em)" },
    { name: "--radio-focus-ring", default: "var(--focus-ring, 2px solid teal)" },
    { name: "--radio-mark-size", default: "var(--mark, 1.125em)" },
    { name: "--radio-mark-margin", default: "calc((var(--radio-min-height) - var(--radio-mark-size)) / 2)" },
    { name: "--radio-mark-border-width", default: "var(--border, 1px)" },
    { name: "--radio-mark-border-color", default: "var(--color-ink, black)" },
    { name: "--radio-mark-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--radio-dot-size", default: "calc(var(--radio-mark-size) / 2 - var(--radio-mark-border-width))" },
    { name: "--radio-checked-dot-bg", default: "var(--color-on-accent, white)" },
  ],
  a11y: { role: "radio (on the element)", name: "Its text.", keys: ["Space selects; the group handles the arrows"] },
  example: "<ui-radio value=\"team\">Team</ui-radio>",
  notes: [],
});
