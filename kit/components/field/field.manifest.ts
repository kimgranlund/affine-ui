import { defineComponent } from '../../manifest.ts';

/** <ui-field>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "field",
  tag: "ui-field",
  class: "UIField",
  base: "UIElement",
  file: "field.js",
  css: "field.css",
  kinds: ["field"],
  summary: "A label, a control and its help text. Names the control inside and shows its validation message in place of the help.",
  use: "A form control that needs a visible name and, if wanted, help text under it.",
  avoid: [
    { when: "The form is short and familiar, and a placeholder or an icon says what goes in", instead: "ui-field layout=\"hidden\"", why: "A placeholder is not a name. Hidden keeps the label in the document, clipped out of sight, so it still names the control." },
  ],
  status: "stable",
  props: [
    { name: "label", type: "string", default: "", note: "The label text. Without it and without a label part the field has no name for its control.", purpose: "content" },
    { name: "help", type: "string", default: "", note: "The help text under the control. While the control is invalid and the person has been told, its message is shown in its place.", purpose: "content" },
    { name: "error", type: "string", default: "", note: "A message the page knows and the control cannot: the server's \"That email is already taken\", or an error state in a design. It takes the help's place in the critical colour, from the start; the control is announced as invalid, and drawn so where its stylesheet draws that state (a text control, a select; not a checkbox or a switch). It changes no validity and blocks no submit; take it away when it no longer holds. The control's own message comes before it.", purpose: "content" },
    { name: "layout", type: "enum", default: "auto", values: ["auto", "stacked", "inline", "hidden"], note: "Label above, beside, or out of sight. auto takes the layout of the ui-field-group around it, else stacked.", purpose: "config", valueNotes: {
      auto: "The default: the field takes the layout of the ui-field-group around it, else stacked. Leaving the attribute out does the same.",
      stacked: "A label above its control: the usual form, and the one for a long label or a narrow space.",
      inline: "A label beside its control, in a column shared by every field, so the controls line up: a settings form of short labels.",
      hidden: "A short, familiar form where a placeholder or an icon says what goes in: the label is clipped out of sight and still names the control. A leading ui-icon in the control only shows what goes in: it is decoration, hidden from assistive technology.",
    } },
  ],
  children: [
    { part: "label", by: "element", what: "A label element with the label text, before the control. An author may write their own instead.", accepts: ["text"] },
    { part: "", by: "author", what: "One form control. Or, with no label, a row of actions: in the inline layout it lines up with the controls.", accepts: ["form-control", "input", "select", "textarea", "action", "group"], count: "many" },
    { part: "help", by: "element", what: "The help text, after the control, aria-live. An author may write their own instead.", accepts: ["text"] },
  ],
  effects: [
    { on: "form-control", does: "Names the control with its label and describes it with its help; while the control is invalid and the person has been told, shows its validation message in place of the help; while the field has an error, draws and announces the control as invalid" },
  ],
  events: [],
  states: [
    { name: "invalid", means: "The control inside is invalid and the person has been told, or the field has an error: the help part shows the message, in the critical colour.", reach: "set by the field itself, not by the page" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-text-edge", "--control-height", "--levels-field-gap", "--type-line-label", "--type-label"],
  colors: ["--color-critical", "--color-muted", "--color-ink"],
  properties: [
    { name: "--field-stack-gap", default: "var(--levels-field-gap, 0.4375em)", note: "The space between label, control and help." },
    { name: "--field-label-padding-inline", default: "var(--control-text-edge, 1em)", note: "On the label and the help, whose own size is the label size: two margins (D112), where a text control's text starts after its empty end (D86), so the label and the help line up with it. Inline, the label keeps it only before the control." },
    { name: "--field-label-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--field-label-line-height", default: "var(--type-line-label, calc(22em / 14))" },
    { name: "--field-help-fg", default: "var(--color-muted, dimgray)", note: "The help text. While invalid it takes --field-invalid-help-fg." },
    { name: "--field-label-inline-min-height", default: "var(--control-height, calc(38em / 14))", note: "The inline label's least height." },
    { name: "--field-label-inline-fg", default: "var(--color-ink, black)" },
    { name: "--field-label-column", default: "calc(4 * var(--control-height, 2.375em))", note: "The inline label column. Set it on the field or on any ancestor." },
    { name: "--field-invalid-help-fg", default: "var(--color-critical, indianred)" },
    { name: "--field-label-font-weight", default: "500" },
    { name: "--field-inline-label-font-weight", default: "400", note: "The label's weight in the inline layout." },
  ],
  a11y: { role: null, name: "The label names the control: by for on a native control; by for and aria-labelledby on a form-associated one. The help describes it (aria-describedby).", keys: [] },
  example: "<ui-field label=\"Work email\" help=\"We only use it to send the invite.\"><ui-input name=\"email\" type=\"email\" required></ui-input></ui-field>",
  examples: [
    { title: "A hidden label: the placeholder says what goes in, the label still names the control", markup: "<ui-field label=\"Search\" layout=\"hidden\"><ui-input name=\"q\" placeholder=\"Search\"></ui-input></ui-field>" },
    { title: "A hidden label with a leading icon: the label names the control, the icon only shows what goes in and is hidden from assistive technology", markup: "<ui-field label=\"Work email\" layout=\"hidden\"><ui-input name=\"email\" type=\"email\" placeholder=\"Work email\"><ui-icon name=\"envelope-simple\"></ui-icon></ui-input></ui-field>" },
    { title: "An error the page knows: the server refused the value", markup: "<ui-field label=\"Work email\" error=\"That email is already taken. Sign in instead, or use another.\"><ui-input name=\"email\" type=\"email\" value=\"kim@example.com\"></ui-input></ui-field>" },
    { title: "An inline label", markup: "<ui-field label=\"Display name\" layout=\"inline\"><ui-input name=\"display\"></ui-input></ui-field>" },
  ],
  rules: [
    { id: "field-needs-label", text: "A field with a control needs a label: set label, with layout=\"hidden\" to hide it, and never a placeholder in its place." },
    { id: "field-one-control", text: "A field names one control: give each control its own field." },
  ],
  counterExamples: [
    { title: "A control with no label", markup: "<ui-field><ui-input name=\"email\"></ui-input></ui-field>", breaks: "field-needs-label", fix: "<ui-field label=\"Work email\"><ui-input name=\"email\"></ui-input></ui-field>" },
    { title: "Two controls in one field", markup: "<ui-field label=\"Name\"><ui-input name=\"first\"></ui-input><ui-input name=\"last\" aria-label=\"Last name\"></ui-input></ui-field>", breaks: "field-one-control", fix: "<ui-field label=\"First name\"><ui-input name=\"first\"></ui-input></ui-field><ui-field label=\"Last name\"><ui-input name=\"last\"></ui-input></ui-field>" },
  ],
  behaviour: [
    "The control is the first native input (not hidden), select or textarea inside, or the first form-associated element that is not a ui-button, outside any field nested in it.",
    "Inline: the label is regular weight and muted, so the values lead, and starts at the field's edge, under the group's title. The label column is four control heights wide for every field, so controls line up. Set --field-label-column on one field or on any ancestor, a group or a form included. A longer label wraps.",
    "Inline does not fall back to stacked in a narrow container.",
    "Hidden: the label is clipped, not removed, so it still names the control. Give the control a placeholder or a leading icon. Suited to short, familiar forms.",
    "The label's for: written only when the label has none, and changed only while it still holds the value the field wrote, so it follows the current control; a for the author wrote is never touched, wherever it points. A control the field gave an aria-labelledby loses it when the field names another.",
    "A field waits once per connection for each element that is not defined yet, so an element whose upgrade failed does not keep it looking again; it names the control that worked. `settled` does not wait for an element that is not defined yet.",
    "It never replaces an aria-label, aria-labelledby or aria-describedby the author wrote, nor an aria-invalid on a native control.",
    "Before the script runs, its label and help are drawn from their attributes, at the size the parts take; an error is drawn in the help's place.",
  ],
});
