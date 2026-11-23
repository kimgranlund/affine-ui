import { defineComponent } from '../../manifest.ts';

/** <ui-option>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "option",
  tag: "ui-option",
  class: "UIOption",
  base: "UIElement",
  file: "option.js",
  css: "option.css",
  level: "part",
  summary: "One choice in the list of a ui-select. Selected is whether it is the option the select's value names (the first of two options with the same value); active is whether the select names it as the active option.",
  props: [
    { name: "value", type: "string", default: "", note: "What the select's value becomes when this option is picked. Without a value attribute it is the option's trimmed text, as a native option's is, and follows the text; write value=\"\" for an empty value." },
    { name: "disabled", type: "boolean", default: false, note: "Cannot be picked or made active, and is muted. The select's choice of a first or fallback option skips it; one that is chosen and then disabled stays chosen." },
  ],
  children: [
    { part: "", by: "author", what: "The label: text, optionally with one leading ui-icon. The select shows this text in its box when the option is chosen." },
  ],
  events: [],
  states: ["selected", "active", "disabled"],
  provides: [],
  consumes: ["SelectContext"],
  tokens: ["--control-height", "--gutter", "--margin", "--nested-radius"],
  colors: ["--color-ink", "--color-muted", "--color-tint"],
  properties: [
    { name: "--option-height", default: "var(--control-height, 2.375em)" },
    { name: "--option-gap", default: "var(--gutter, 0.4375em)", note: "Between an icon and the text." },
    { name: "--option-padding-inline", default: "var(--margin, 0.4375em)" },
    { name: "--option-radius", default: "var(--nested-radius, 0.1875em)" },
    { name: "--option-fg", default: "var(--color-ink, black)" },
    { name: "--option-active-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--option-disabled-fg", default: "var(--color-muted, dimgray)" },
    { name: "--option-selected-font-weight", default: "500" },
  ],
  a11y: { role: "option (on the element, with aria-selected and aria-disabled)", name: "Its text.", keys: ["None of its own: the select handles the keys"] },
  example: "<ui-option value=\"eu\">Europe</ui-option>",
  notes: [
    "Write it inside the select's list part, at any depth. It has an id if you gave none: the select's aria-activedescendant names it.",
    "The row is one control tall with its text one margin in, so the list's text lines up with the box's text. The corner is the nested radius. The active row is tinted and the selected row is weight 500.",
    "With a leading ui-icon the row's text sits after the icon and a gutter (35 at 14px), where a box with an icon has its text at 30: the two do not line up.",
    "A mouse makes a row active only when it moves: a list that scrolls under a still mouse does not. A touch or pen event makes it active when its coordinates changed. Exactly one option is selected, the one the select's value names; two options with the same value select the first.",
  ],
});
