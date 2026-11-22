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
  properties: [
    { name: "--join-radius", default: "var(--control-radius, 0.625em)", note: "The radius of the four outer corners: two on the first child and two on the last." },
    { name: "--join-overlap", default: "calc(-1 * var(--border, 1px))", note: "The margin each control after the first takes, so borders share a line." },
  ],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-join><ui-input placeholder=\"Work email\" aria-label=\"Work email\"></ui-input><ui-button variant=\"primary\">Invite</ui-button></ui-join>",
  notes: [],
});
