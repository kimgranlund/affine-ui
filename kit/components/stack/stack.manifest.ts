import { defineComponent } from '../../manifest.ts';

/** <ui-stack>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "stack",
  tag: "ui-stack",
  class: "UIStack",
  base: "UIElement",
  file: "stack.js",
  css: "stack.css",
  kinds: ["group"],
  summary: "A column, or with row a row, with one of the system's gaps.",
  use: "Lay out a few children in a column or a row with the system's space between them.",
  status: "stable",
  props: [
    { name: "gap", type: "enum", default: "group", values: ["field", "group", "row", "surface", "section", "page"], purpose: "config", valueNotes: {
      field: "A label, its control and its help: the smallest space.",
      group: "Fields or controls that belong together in a form: the column's default.",
      row: "Controls that sit side by side: the space between controls in a row.",
      surface: "The children of a surface: the same space as a card's padding.",
      section: "Sections of a page, or a heading that starts a new section of text.",
      page: "The largest space: the parts of a whole page, as wide as the page margin.",
    } },
    { name: "row", type: "boolean", default: false, note: "A row that wraps, its children centred on the cross axis. Its gap is the row gap unless gap is set to a value other than group; gap=\"group\" on a row is still the row gap.", purpose: "config" },
  ],
  children: [
    { part: "", by: "author", what: "Anything.", count: "many" },
  ],
  effects: [],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--levels-field-gap", "--levels-group-gap", "--page-margin", "--control-row-gap", "--levels-section-gap", "--levels-surface-padding"],
  colors: [],
  properties: [
    { name: "--stack-gap", default: "var(--levels-group-gap, 1.1875em)", note: "The space between the children with gap group, the default." },
    { name: "--stack-row-gap", default: "var(--control-row-gap, 0.875em)", note: "The space between the children of a row." },
    { name: "--stack-gap-field", default: "var(--levels-field-gap, 0.4375em)", note: "The space at gap field; a gap value wins over row." },
    { name: "--stack-gap-row", default: "var(--control-row-gap, 0.875em)" },
    { name: "--stack-gap-surface", default: "var(--levels-surface-padding, 1.5em)" },
    { name: "--stack-gap-section", default: "var(--levels-section-gap, 1.5em)" },
    { name: "--stack-gap-page", default: "var(--page-margin, 2.375em)" },
  ],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-stack gap=\"group\"><ui-input aria-label=\"Name\"></ui-input><ui-button>Save</ui-button></ui-stack>",
  examples: [
    { title: "A row of buttons", markup: "<ui-stack row><ui-button>Cancel</ui-button><ui-button variant=\"primary\">Save</ui-button></ui-stack>" },
    { title: "A tight column of label and text", markup: "<ui-stack gap=\"field\"><strong>Plan</strong><span>Team</span></ui-stack>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A gap that is not one of the system's", markup: "<ui-stack gap=\"large\"><ui-button>Save</ui-button></ui-stack>", breaks: "enum-value", fix: "<ui-stack gap=\"page\"><ui-button>Save</ui-button></ui-stack>" },
  ],
  behaviour: [],
});
