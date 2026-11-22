import { defineComponent } from '../../manifest.ts';

/** <ui-card>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "card",
  tag: "ui-card",
  class: "UICard",
  base: "UIElement",
  file: "card.js",
  css: "card.css",
  level: "surface",
  summary: "A surface: a card, or with level=\"dialog\" a dialog's box.",
  props: [
    { name: "heading", type: "string", default: "" },
    { name: "level", type: "enum", default: "card", values: ["card", "dialog"] },
  ],
  children: [
    { part: "heading", by: "element", what: "The heading, first." },
    { part: "description", by: "author", what: "A p marked data-part=\"description\", right under the heading." },
    { part: "", by: "author", what: "The body." },
    { part: "actions", by: "author", what: "A div marked data-part=\"actions\" that holds the ui-button elements, in a row." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--dialog-padding", "--dialog-radius", "--line-title", "--row-gap", "--surface-padding", "--surface-radius", "--text-title"],
  colors: ["--color-bench", "--color-edge", "--color-line", "--color-muted"],
  properties: [],
  a11y: { role: null, name: "None. Wrap it in a section or dialog when the page needs the landmark.", keys: [] },
  example: "<ui-card heading=\"Invite by link\"><p data-part=\"description\">Share one link.</p><div data-part=\"actions\"><ui-button variant=\"primary\">Create link</ui-button></div></ui-card>",
  notes: [
    "It is the dialog's box only: no focus trap, no backdrop.",
  ],
});
