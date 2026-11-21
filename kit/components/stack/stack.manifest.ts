import { defineComponent } from '../../manifest.ts';

/** <ui-stack>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "stack",
  tag: "ui-stack",
  class: "UIStack",
  base: "UIElement",
  file: "stack.js",
  level: "group",
  summary: "A column, or with row a row, with one of the system's gaps.",
  props: [
    { name: "gap", type: "enum", default: "group", values: ["field", "group", "row", "surface", "section", "page"] },
    { name: "row", type: "boolean", default: false, note: "A wrapping row with the row gap." },
  ],
  slots: [
    { name: "", accepts: "Anything." },
  ],
  events: [
  ],
  states: [],
  parts: [],
  provides: [],
  consumes: [],
  tokens: ["--field-gap", "--group-gap", "--page-margin", "--row-gap", "--section-gap", "--surface-padding"],
  colors: [],
  a11y: { role: null, name: "None: layout only.", keys: [] },
  example: "<ui-stack gap=\"group\"> … </ui-stack>",
  notes: [],
});
