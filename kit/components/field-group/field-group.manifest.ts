import { defineComponent } from '../../manifest.ts';

/** <ui-field-group>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "field-group",
  tag: "ui-field-group",
  class: "UIFieldGroup",
  base: "UIElement",
  file: "field-group.js",
  level: "group",
  summary: "A titled group of fields under a rule. Sets the label layout of every ui-field inside.",
  props: [
    { name: "heading", type: "string", default: "", note: "The title. Without one there is no rule, and the group has no name." },
    { name: "layout", type: "enum", default: "stacked", values: ["stacked", "inline", "hidden"], note: "Where its fields put their labels: above, beside, or not shown. A field's own layout wins." },
  ],
  slots: [
    { name: "", accepts: "ui-field elements, and bare controls that name themselves." },
  ],
  events: [
  ],
  states: [],
  parts: ["heading"],
  provides: ["FieldGroupContext"],
  consumes: [],
  tokens: ["--border", "--field-gap", "--group-gap", "--line-title", "--text-title"],
  colors: ["--color-ink"],
  a11y: { role: "group", name: "The heading.", keys: [] },
  example: "<ui-field-group heading=\"Sign in\" layout=\"inline\"><ui-field label=\"Username\"><ui-input name=\"user\"></ui-input></ui-field><ui-field label=\"Password\"><ui-input name=\"pass\" type=\"password\"></ui-input></ui-field></ui-field-group>",
  notes: [
    "The gap between two groups belongs to their parent: put them in <ui-stack gap=\"surface\"> or a ui-card.",
    "It is a group by role, not a native fieldset: it does not disable the controls inside. Wrap it in a fieldset for that.",
  ],
});
