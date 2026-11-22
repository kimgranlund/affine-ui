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
  properties: [
    { name: "--card-gap", default: "var(--surface-padding, 1.5em)", note: "The space between the children." },
    { name: "--card-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))", note: "Inside the border, at level card." },
    { name: "--card-border-width", default: "var(--border, 1px)" },
    { name: "--card-border-color", default: "var(--color-line, gainsboro)", note: "At level card." },
    { name: "--card-radius", default: "var(--surface-radius, 1.0625em)", note: "At level card." },
    { name: "--card-bg", default: "var(--color-bench, white)" },
    { name: "--card-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--card-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--card-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--card-actions-gap", default: "var(--row-gap, 0.875em)" },
    { name: "--card-dialog-padding", default: "calc(var(--dialog-padding, 2.375em) - var(--border, 1px))", note: "At level dialog: the padding, the corner radius and the border colour." },
    { name: "--card-dialog-radius", default: "var(--dialog-radius, 1.5em)" },
    { name: "--card-dialog-border-color", default: "var(--color-edge, lightslategray)" },
    { name: "--card-heading-font-weight", default: "600" },
  ],
  a11y: { role: null, name: "None. Wrap it in a section or dialog when the page needs the landmark.", keys: [] },
  example: "<ui-card heading=\"Invite by link\"><p data-part=\"description\">Share one link.</p><div data-part=\"actions\"><ui-button variant=\"primary\">Create link</ui-button></div></ui-card>",
  notes: [
    "It is the dialog's box only: no focus trap, no backdrop.",
  ],
});
