import { defineComponent } from '../../manifest.ts';

/** <ui-join>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "join",
  tag: "ui-join",
  class: "UIJoin",
  base: "UIElement",
  file: "join.js",
  level: "group",
  summary: "Joins controls edge to edge: they overlap by the border and keep only the outer corners.",
  props: [
  ],
  slots: [
    { name: "", accepts: "ui-input, ui-number and ui-button elements." },
  ],
  events: [
  ],
  states: [],
  parts: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-radius"],
  colors: [],
  a11y: { role: null, name: "None: layout only.", keys: [] },
  example: "<ui-join><ui-input placeholder=\"Work email\"></ui-input><ui-button variant=\"primary\">Invite</ui-button></ui-join>",
  notes: ["It sets --radius-start and --radius-end on its children, which ui-button and ui-input read."],
});
