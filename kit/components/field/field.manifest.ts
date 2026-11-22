import { defineComponent } from '../../manifest.ts';

/** <ui-field>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "field",
  tag: "ui-field",
  class: "UIField",
  base: "UIElement",
  file: "field.js",
  css: "field.css",
  level: "field",
  summary: "A label, a control and its help text. Names the control inside and shows its validation message in place of the help.",
  props: [
    { name: "label", type: "string", default: "" },
    { name: "help", type: "string", default: "" },
    { name: "layout", type: "enum", default: "auto", values: ["auto", "stacked", "inline", "hidden"], note: "Label above, beside, or out of sight. auto takes the layout of the ui-field-group around it, else stacked." },
  ],
  children: [
    { part: "label", by: "element", what: "A label element with the label text, before the control. An author may write their own instead." },
    { part: "", by: "author", what: "One form control. Or, with no label, a row of actions: in the inline layout it lines up with the controls." },
    { part: "help", by: "element", what: "The help text, after the control, aria-live. An author may write their own instead." },
  ],
  events: [
  ],
  states: ["invalid"],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--field-gap", "--line-label", "--text-edge", "--text-label"],
  colors: ["--color-bad", "--color-muted"],
  properties: [],
  a11y: { role: null, name: "The label names the control: by for on a native control; by for and aria-labelledby on a form-associated one. The help describes it (aria-describedby).", keys: [] },
  example: "<ui-field label=\"Work email\" help=\"We only use it to send the invite.\"><ui-input name=\"email\" type=\"email\" required></ui-input></ui-field>",
  notes: [
    "The control is the first native input (not hidden), select or textarea inside, or the first form-associated element that is not a ui-button, outside any field nested in it.",
    "Inline: the label is regular weight and muted, so the values lead, and starts at the field's edge, under the group's title. The label column is four control heights wide for every field, so controls line up. Set --field-label-width on the group or form to change it. A longer label wraps.",
    "Inline does not fall back to stacked in a narrow container.",
    "Hidden: the label is clipped, not removed, so it still names the control. Give the control a placeholder or a leading icon. Suited to short, familiar forms.",
    "The label's for: written only when the label has none, and changed only while it still holds the value the field wrote, so it follows the current control; a for the author wrote is never touched, wherever it points. A control the field gave an aria-labelledby loses it when the field names another.",
    "A field waits once per connection for each element that is not defined yet, so an element whose upgrade failed does not keep it looking again; it names the control that worked.",
    "It never replaces an aria-label, aria-labelledby or aria-describedby the author wrote.",
  ],
});
