import { defineComponent } from '../../manifest.ts';

/** <ui-join>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "join",
  tag: "ui-join",
  class: "UIJoin",
  base: "UIElement",
  file: "join.js",
  css: "join.css",
  level: "group",
  summary: "Joins controls in a row: they overlap by the border and keep only the outer corners.",
  props: [
  ],
  children: [
    { part: "", by: "author", what: "ui-input, ui-number and ui-button elements." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-radius"],
  colors: [],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-join><ui-input><input data-part=\"input\" placeholder=\"Work email\"></ui-input><ui-button variant=\"primary\">Invite</ui-button></ui-join>",
  notes: [],
});
