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
    { part: "head", by: "element", what: "A div marked data-part=\"head\", first: the title and its sentence, with no gap between them. Write it to hold a description; the element creates it, holding only the heading, when a heading is set and there is none. A head that holds no drawn element is not drawn." },
    { part: "heading", by: "element", what: "Inside the head, first: the element creates it from the heading attribute.", accepts: ["text"] },
    { part: "description", by: "author", what: "A p marked data-part=\"description\", inside the head, right under the heading.", accepts: ["text", "a"] },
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
  colors: ["--color-over-1", "--color-over-2", "--color-mid", "--color-edge", "--color-line", "--color-muted"],
  properties: [
    { name: "--card-gap", default: "var(--surface-padding, 1.5em)", note: "The one gap between the drawn children, bare text and a display: contents wrapper's children included. The heading and its description sit together in the head, with none between them." },
    { name: "--card-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))", note: "Inside the border, at level card." },
    { name: "--card-border-width", default: "var(--border, 1px)" },
    { name: "--card-border-color", default: "var(--color-line, gainsboro)", note: "At level card." },
    { name: "--card-radius", default: "var(--surface-radius, 1.0625em)", note: "At level card." },
    { name: "--card-bg", default: "var(--color-over-1, white)" },
    { name: "--card-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--card-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--card-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--card-actions-gap", default: "var(--row-gap, 0.875em)" },
    { name: "--card-dialog-padding", default: "calc(var(--dialog-padding, 2.375em) - var(--border, 1px))", note: "At level dialog: the padding, the corner radius, the border colour and the ground." },
    { name: "--card-dialog-radius", default: "var(--dialog-radius, 1.5em)" },
    { name: "--card-dialog-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--card-dialog-bg", default: "var(--color-over-2, white)", note: "At level dialog: the dialog level's rung, over-2 (D80)." },
    { name: "--card-heading-font-weight", default: "600" },
  ],
  a11y: { role: null, name: "None. Wrap it in a section or dialog when the page needs the landmark.", keys: [] },
  example: "<ui-card heading=\"Invite by link\"><div data-part=\"head\"><p data-part=\"description\">Share one link.</p></div><div data-part=\"actions\"><ui-button variant=\"primary\">Create link</ui-button></div></ui-card>",
  examples: [
    { title: "A dialog's box", markup: "<ui-card level=\"dialog\" heading=\"Delete project\"><p>This cannot be undone.</p><div data-part=\"actions\"><ui-button variant=\"quiet\">Cancel</ui-button><ui-button variant=\"primary\">Delete</ui-button></div></ui-card>" },
    { title: "A link in the actions", markup: "<ui-card heading=\"Plan\"><div data-part=\"actions\"><a href=\"/plans\">Compare plans</a></div></ui-card>" },
  ],
  rules: [
    { id: "head-holds-title", text: "A heading or a description sits inside the head part, not directly in the card: the card spaces its children with one gap, so outside the head they stand one gap apart." },
  ],
  counterExamples: [
    { title: "A description directly in the card", markup: "<ui-card heading=\"Invite by link\"><p data-part=\"description\">Share one link.</p></ui-card>", breaks: "head-holds-title", fix: "<ui-card heading=\"Invite by link\"><div data-part=\"head\"><p data-part=\"description\">Share one link.</p></div></ui-card>" },
    { title: "A text field in the actions", markup: "<ui-card heading=\"Invite\"><div data-part=\"actions\"><ui-input aria-label=\"Email\"></ui-input></div></ui-card>", breaks: "accepts", fix: "<ui-card heading=\"Invite\"><ui-input aria-label=\"Email\"></ui-input><div data-part=\"actions\"><ui-button variant=\"primary\">Send</ui-button></div></ui-card>" },
  ],
  behaviour: [
    "It is the dialog's box only: no focus trap, no backdrop.",
    "A column with one gap (D51): every drawn child is one gap from the next, and what is not drawn (hidden, a popover, a dialog) takes none. Its direct children's own block margins are zero; a display: contents wrapper's children keep theirs (a p's from the browser adds to the gap).",
    "It never moves a child the author wrote: a description written directly in the card stays there, one gap under the heading; the validator refuses it (head-holds-title).",
  ],
});
