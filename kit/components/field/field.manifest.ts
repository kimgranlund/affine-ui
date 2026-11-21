import { defineComponent } from '../../manifest.ts';

/** <ui-field>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "field",
  tag: "ui-field",
  class: "UIField",
  base: "UIElement",
  file: "field.js",
  level: "field",
  summary: "A label, a control and its help text. Names the control inside and shows its validation message in place of the help.",
  props: [
    { name: "label", type: "string", default: "" },
    { name: "help", type: "string", default: "" },
    { name: "layout", type: "enum", default: "auto", values: ["auto", "stacked", "inline", "hidden"], note: "Label above, beside, or not shown. auto takes the layout of the ui-field-group around it, else stacked." },
  ],
  slots: [
    { name: "", accepts: "One form control. Or, with no label, a row of actions: in the inline layout it lines up with the controls." },
  ],
  events: [
  ],
  states: [],
  parts: ["label", "help"],
  provides: ["FieldContext"],
  consumes: ["FieldGroupContext"],
  tokens: ["--control-height", "--field-gap", "--line-label", "--text-edge", "--text-label"],
  colors: ["--color-bad", "--color-muted"],
  a11y: { role: null, name: "The label becomes the accessible name of the control inside. The help region is aria-live=\"polite\".", keys: [] },
  example: "<ui-field label=\"Work email\" help=\"We only use it to send the invite.\"><ui-input name=\"email\" type=\"email\" required></ui-input></ui-field>",
  notes: [
    "Inline: the label column is four control heights wide for every field, so controls line up. Set --field-label-width on the group or form to change it. A longer label wraps.",
    "Inline does not fall back to stacked in a narrow container.",
    "Hidden: nothing shows the label, so give the control a placeholder or a leading icon. Suited to short, familiar forms.",
    "Only ui-input takes the field's label as its accessible name. Give ui-number, ui-slider and ui-textarea their own label.",
  ],
});
