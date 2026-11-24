import { defineComponent } from '../../manifest.ts';

/** <ui-card>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "card",
  tag: "ui-card",
  class: "UICard",
  base: "UIElement",
  file: "card.js",
  css: "card.css",
  kinds: ["surface"],
  summary: "A surface: a card, or with level=\"dialog\" a dialog's box.",
  use: "A bordered surface that groups a heading, text, fields and actions on a page, or the box of a dialog.",
  status: "stable",
  props: [
    { name: "heading", type: "string", default: "", note: "The element creates its heading part from it; empty hides the created part.", purpose: "content" },
    { name: "level", type: "enum", default: "card", values: ["card", "dialog"], purpose: "config", valueNotes: {
      card: "A surface in the page: the surface padding and radius, a line border.",
      dialog: "A dialog-sized surface drawn in the page: the larger dialog padding and radius, an edge border. It is a box only: no focus trap, no backdrop. For a dialog that opens, use the dialog pattern (dialog class=\"dialog\"), which has this look itself.",
    } },
  ],
  children: [
    { part: "heading", by: "element", what: "The heading, first.", accepts: ["text"] },
    { part: "description", by: "author", what: "A p marked data-part=\"description\", right under the heading.", accepts: ["text", "a"] },
    { part: "", by: "author", what: "The body." },
    { part: "actions", by: "author", what: "A div marked data-part=\"actions\" that holds the ui-button elements, in a row.", accepts: ["action", "a"], count: "many" },
  ],
  effects: [],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--dialog-padding", "--dialog-radius", "--line-title", "--row-gap", "--surface-padding", "--surface-radius", "--text-title"],
  colors: ["--color-bench", "--color-edge", "--color-line", "--color-muted"],
  properties: [
    { name: "--card-gap", default: "var(--surface-padding, 1.5em)", note: "The space between the children. A description takes none when its nearest drawn sibling before it is a drawn heading, skipping undrawn elements (style, template, script, link, meta, datalist, hidden, the live region, a popover, a dialog). The limit: with two or more drawn descriptions, at most two undrawn elements are skipped, so a description three or more undrawn elements after its heading takes the gap." },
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
    { name: "--card-dialog-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--card-heading-font-weight", default: "600" },
  ],
  a11y: { role: null, name: "None. Wrap it in a section or dialog when the page needs the landmark.", keys: [] },
  example: "<ui-card heading=\"Invite by link\"><p data-part=\"description\">Share one link.</p><div data-part=\"actions\"><ui-button variant=\"primary\">Create link</ui-button></div></ui-card>",
  examples: [
    { title: "A dialog's box", markup: "<ui-card level=\"dialog\" heading=\"Delete project\"><p>This cannot be undone.</p><div data-part=\"actions\"><ui-button variant=\"quiet\">Cancel</ui-button><ui-button variant=\"primary\">Delete</ui-button></div></ui-card>" },
    { title: "A link in the actions", markup: "<ui-card heading=\"Plan\"><div data-part=\"actions\"><a href=\"/plans\">Compare plans</a></div></ui-card>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A text field in the actions", markup: "<ui-card heading=\"Invite\"><div data-part=\"actions\"><ui-input aria-label=\"Email\"></ui-input></div></ui-card>", breaks: "accepts", fix: "<ui-card heading=\"Invite\"><ui-input aria-label=\"Email\"></ui-input><div data-part=\"actions\"><ui-button variant=\"primary\">Send</ui-button></div></ui-card>" },
  ],
  behaviour: [
    "It is the dialog's box only: no focus trap, no backdrop.",
  ],
});
