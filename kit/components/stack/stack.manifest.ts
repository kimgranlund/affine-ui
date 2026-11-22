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
    { name: "--stack-gap", default: "var(--group-gap, 1.1875em)", note: "The space between the children. row and each gap value set it from their own token." },
  ],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-stack gap=\"group\"><ui-input aria-label=\"Name\"></ui-input><ui-button>Save</ui-button></ui-stack>",
  notes: [],
});
