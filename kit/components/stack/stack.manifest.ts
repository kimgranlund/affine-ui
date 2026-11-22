import { defineComponent } from '../../manifest.ts';

/** <ui-stack>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "stack",
  tag: "ui-stack",
  class: "UIStack",
  base: "UIElement",
  file: "stack.js",
  css: "stack.css",
  level: "group",
  summary: "A column, or with row a row, with one of the system's gaps.",
  props: [
    { name: "gap", type: "enum", default: "group", values: ["field", "group", "row", "surface", "section", "page"] },
    { name: "row", type: "boolean", default: false },
  ],
  children: [
    { part: "", by: "author", what: "Anything." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--field-gap", "--group-gap", "--page-margin", "--row-gap", "--section-gap", "--surface-padding"],
  colors: [],
  properties: [
    { name: "--stack-gap", default: "var(--group-gap, 1.1875em)", note: "The space between the children with gap group, the default." },
    { name: "--stack-row-gap", default: "var(--row-gap, 0.875em)", note: "The space between the children of a row." },
    { name: "--stack-gap-field", default: "var(--field-gap, 0.4375em)", note: "The space at gap field; a gap value wins over row." },
    { name: "--stack-gap-row", default: "var(--row-gap, 0.875em)" },
    { name: "--stack-gap-surface", default: "var(--surface-padding, 1.5em)" },
    { name: "--stack-gap-section", default: "var(--section-gap, 1.5em)" },
    { name: "--stack-gap-page", default: "var(--page-margin, 2.375em)" },
  ],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-stack gap=\"group\"><ui-input aria-label=\"Name\"></ui-input><ui-button>Save</ui-button></ui-stack>",
  notes: [],
});
