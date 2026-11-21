import { defineComponent } from '../../manifest.ts';

/** <ui-card>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "card",
  tag: "ui-card",
  class: "UICard",
  base: "UIElement",
  file: "card.js",
  level: "surface",
  summary: "A surface: a card, or with level=\"dialog\" a dialog's box.",
  props: [
    { name: "heading", type: "string", default: "" },
    { name: "level", type: "enum", default: "card", values: ["card", "dialog"] },
  ],
  slots: [
    { name: "", accepts: "The body." },
    { name: "description", accepts: "A p under the heading." },
    { name: "actions", accepts: "ui-button elements." },
  ],
  events: [
  ],
  states: [],
  parts: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--dialog-padding", "--dialog-radius", "--line-title", "--row-gap", "--surface-padding", "--surface-radius", "--text-title"],
  colors: ["--color-bench", "--color-edge", "--color-line", "--color-muted"],
  a11y: { role: null, name: "None. Wrap it in a section or dialog when the page needs the landmark.", keys: [] },
  example: "<ui-card heading=\"Invite by link\"><p slot=\"description\">Share one link.</p><ui-button slot=\"actions\" variant=\"primary\">Create link</ui-button></ui-card>",
  notes: ["It is the dialog's box only: no focus trap, no backdrop."],
});
