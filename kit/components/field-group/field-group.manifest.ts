import { defineComponent } from '../../manifest.ts';

/** <ui-field-group>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "field-group",
  tag: "ui-field-group",
  class: "UIFieldGroup",
  base: "UIElement",
  file: "field-group.js",
  css: "field-group.css",
  level: "group",
  summary: "A titled group of fields under a rule. Sets the label layout of every ui-field inside.",
  props: [
    { name: "heading", type: "string", default: "", note: "The title. Without one there is no rule, and the group has no name." },
    { name: "layout", type: "enum", default: "stacked", values: ["stacked", "inline", "hidden"], note: "Where its fields put their labels: above, beside, or out of sight. A field's own layout wins." },
  ],
  children: [
    { part: "heading", by: "element", what: "The title, before the fields, set as a kicker: label size, capitals, muted." },
    { part: "", by: "author", what: "ui-field elements, and bare controls that name themselves." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--field-gap", "--group-gap", "--line-label", "--text-label"],
  colors: ["--color-ink", "--color-muted"],
  a11y: { role: "group (on the element)", name: "The heading.", keys: [] },
  example: "<ui-field-group heading=\"Sign in\" layout=\"inline\"><ui-field label=\"Username\"><ui-input><input data-part=\"input\" name=\"user\"></ui-input></ui-field></ui-field-group>",
  notes: [
    "The gap between two groups belongs to their parent: put them in <ui-stack gap=\"surface\"> or a ui-card.",
    "It is a group by role, not a native fieldset: it does not disable the controls inside. Wrap it in a fieldset for that.",
    "The layout reaches its fields through field.css, by the layout attribute.",
  ],
});
