import { defineComponent } from '../../manifest.ts';

/** <ui-option>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "option",
  tag: "ui-option",
  class: "UIOption",
  base: "UIElement",
  file: "option.js",
  css: "option.css",
  kinds: ["option", "part"],
  summary: "One choice in the list of a ui-select. Selected is whether it is the option the select's value names (the first of two options with the same value); active is whether the select names it as the active option.",
  use: "One choice in the list of a ui-select.",
  status: "stable",
  props: [
    { name: "value", type: "string", default: "", note: "What the select's value becomes when this option is picked. Without a value attribute it is the option's trimmed text, as a native option's is, and follows the text; write value=\"\" for an empty value.", role: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Cannot be picked or made active, and is muted. The select's choice of a first or fallback option skips it; one that is chosen and then disabled stays chosen.", role: "state" },
  ],
  within: ["ui-select > [data-part=list]", "ui-listbox"],
  children: [
    { part: "", by: "author", what: "The label: text, optionally with one leading ui-icon. The select shows this text in its box when the option is chosen.", accepts: ["text", "icon"], count: "many" },
  ],
  effects: [],
  events: [],
  states: [
    { name: "selected", means: "It is the option the select's value names, the first of two with the same value: its text is weight 500 and the select shows it in its box.", reach: "the select's value: a pick, the select's value written, or, with no value and no placeholder, being the first enabled option" },
    { name: "active", means: "It is the option the select names as active, the one aria-activedescendant points at: the row is tinted.", reach: "only while the list is open: opening starts on the chosen option, or on none when no option is chosen, then the select's keys or a pointer moving over it" },
    { name: "disabled", means: "Cannot be picked or made active; its text is muted.", reach: "the disabled attribute" },
  ],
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
  examples: [
    { title: "A disabled option, and one with an icon", markup: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\"><ui-icon name=\"globe\"></ui-icon>Europe</ui-option><ui-option value=\"us\" disabled>United States</ui-option></div></ui-select>" },
  ],
  rules: [
    { id: "needs-text", text: "An option is named by its text alone: write the label inside it." },
  ],
  counterExamples: [
    { title: "An option outside a select's list", markup: "<div><ui-option value=\"eu\">Europe</ui-option></div>", breaks: "within", fix: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\">Europe</ui-option></div></ui-select>" },
    { title: "An option with no text", markup: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\"></ui-option></div></ui-select>", breaks: "needs-text", fix: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\">Europe</ui-option></div></ui-select>" },
  ],
  behaviour: [
    "Write it inside the select's list part, at any depth. It has an id if you gave none: the select's aria-activedescendant names it.",
    "The row is one control tall with its text one margin in, so the list's text lines up with the box's text. The corner is the nested radius. The active row is tinted and the selected row is weight 500.",
    "With a leading ui-icon the row's text sits after the icon and a gutter (35 at 14px), where a box with an icon has its text at 30: the two do not line up.",
    "A mouse makes a row active only when it moves: a list that scrolls under a still mouse does not. A touch or pen event makes it active when its coordinates changed. Exactly one option is selected, the one the select's value names; two options with the same value select the first.",
  ],
});
