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
  properties: [
    { name: "--field-stack-gap", default: "var(--field-gap, 0.4375em)", note: "The space between label, control and help." },
    { name: "--field-label-padding-inline", default: "var(--text-edge, 1em)", note: "On the label and the help, whose own size is the label size." },
    { name: "--field-label-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--field-label-line-height", default: "var(--line-label, calc(22em / 14))" },
    { name: "--field-help-fg", default: "var(--color-muted, dimgray)", note: "Redefined as the bad colour while invalid." },
    { name: "--field-label-inline-min-height", default: "var(--control-height, calc(38em / 14))", note: "The inline label's least height." },
    { name: "--field-label-inline-fg", default: "var(--color-muted, dimgray)" },
    { name: "--field-label-column", default: "var(--field-label-width, calc(4 * var(--control-height, 2.375em)))", note: "The inline label column. Set it on the field to change that field's column; it wins over --field-label-width." },
    { name: "--field-label-width", default: "calc(4 * var(--control-height, 2.375em))", note: "read, not declared: a hook to set on any ancestor (a group or a form) for every inline field inside; --field-label-column on a field wins over it" },
  ],
  a11y: { role: null, name: "The label names the control: by for on a native control; by for and aria-labelledby on a form-associated one. The help describes it (aria-describedby).", keys: [] },
  example: "<ui-field label=\"Work email\" help=\"We only use it to send the invite.\"><ui-input name=\"email\" type=\"email\" required></ui-input></ui-field>",
  notes: [
    "The control is the first native input (not hidden), select or textarea inside, or the first form-associated element that is not a ui-button, outside any field nested in it.",
    "Inline: the label is regular weight and muted, so the values lead, and starts at the field's edge, under the group's title. The label column is four control heights wide for every field, so controls line up. Set --field-label-width on the group or form to change it for all, or --field-label-column on one field. A longer label wraps.",
    "Inline does not fall back to stacked in a narrow container.",
    "Hidden: the label is clipped, not removed, so it still names the control. Give the control a placeholder or a leading icon. Suited to short, familiar forms.",
    "The label's for: written only when the label has none, and changed only while it still holds the value the field wrote, so it follows the current control; a for the author wrote is never touched, wherever it points. A control the field gave an aria-labelledby loses it when the field names another.",
    "A field waits once per connection for each element that is not defined yet, so an element whose upgrade failed does not keep it looking again; it names the control that worked. `settled` does not wait for an element that is not defined yet.",
    "It never replaces an aria-label, aria-labelledby or aria-describedby the author wrote.",
  ],
});
