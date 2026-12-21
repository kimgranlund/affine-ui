import { defineComponent } from '../../manifest.ts';

/** <ui-field-group>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "field-group",
  tag: "ui-field-group",
  class: "UIFieldGroup",
  base: "UIElement",
  file: "field-group.js",
  css: "field-group.css",
  kinds: ["group"],
  summary: "A titled group of fields under a rule. Sets the label layout of every ui-field inside.",
  use: "A titled set of related fields in a form, whose labels all sit the same way.",
  avoid: [],
  status: "stable",
  props: [
    { name: "heading", type: "string", default: "", note: "The title. Without one there is no rule, and the group has no name.", purpose: "content" },
    { name: "layout", type: "enum", default: "stacked", values: ["stacked", "inline", "hidden"], note: "Where its fields put their labels: above, beside, or out of sight. A field's own layout wins.", purpose: "config", valueNotes: {
      stacked: "Every label above its control: the usual form, and the one for long labels or a narrow space.",
      inline: "Every label beside its control, in a column shared by the fields, so the controls line up: a settings form of short labels.",
      hidden: "A short, familiar form whose controls say what goes in by a placeholder or an icon: the labels are clipped out of sight and still name the controls.",
    } },
  ],
  children: [
    { part: "heading", by: "element", what: "The title, before the fields, set as a kicker: label size, capitals, muted.", accepts: ["text"] },
    { part: "", by: "author", what: "ui-field elements, and bare controls that name themselves.", accepts: ["field", "form-control", "group"], count: "many" },
  ],
  effects: [
    { on: "field", does: "Sets the label layout of each ui-field inside whose layout is auto (no layout attribute, or layout=\"auto\"), through field.css. An inline or hidden group reaches the fields of a group nested in it too: the inner group's stacked does not undo it" },
  ],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-border", "--levels-field-gap", "--levels-group-gap", "--type-line-label", "--type-label"],
  colors: ["--color-ink", "--color-muted"],
  properties: [
    { name: "--field-group-gap", default: "var(--levels-group-gap, 1.1875em)" },
    { name: "--field-group-rule-gap", default: "var(--levels-field-gap, 0.4375em)", note: "Between the rule and the title." },
    { name: "--field-group-rule-width", default: "var(--control-border, 1px)" },
    { name: "--field-group-rule-color", default: "var(--color-ink, black)" },
    { name: "--field-group-heading-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--field-group-heading-line-height", default: "var(--type-line-label, calc(22em / 14))" },
    { name: "--field-group-heading-tracking", default: "0.16em", note: "No token: the letter spacing the title always had, copied from the kicker role." },
    { name: "--field-group-heading-fg", default: "var(--color-muted, dimgray)" },
    { name: "--field-group-heading-font-weight", default: "500" },
    { name: "--field-group-heading-text-transform", default: "uppercase" },
  ],
  a11y: { role: "group (on the element)", name: "The heading.", keys: [] },
  example: "<ui-field-group heading=\"Sign in\" layout=\"inline\"><ui-field label=\"Username\"><ui-input name=\"user\"></ui-input></ui-field></ui-field-group>",
  examples: [
    { title: "A group with hidden labels", markup: "<ui-field-group heading=\"Search\" layout=\"hidden\"><ui-field label=\"Query\"><ui-input name=\"q\" placeholder=\"Query\"></ui-input></ui-field></ui-field-group>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A layout that is not one of the three", markup: "<ui-field-group heading=\"Sign in\" layout=\"beside\"><ui-field label=\"Username\"><ui-input name=\"user\"></ui-input></ui-field></ui-field-group>", breaks: "enum-value", fix: "<ui-field-group heading=\"Sign in\" layout=\"inline\"><ui-field label=\"Username\"><ui-input name=\"user\"></ui-input></ui-field></ui-field-group>" },
  ],
  behaviour: [
    "The gap between two groups belongs to their parent: put them in <ui-stack gap=\"surface\"> or a ui-card.",
    "It is a group by role, not a native fieldset: it does not disable the controls inside. Wrap it in a fieldset for that.",
    "The layout reaches its fields through field.css, by the layout attribute.",
    "Before the script runs, its heading is drawn from its attribute, at the size the part takes.",
  ],
});
