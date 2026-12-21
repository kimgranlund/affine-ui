import { definePattern } from '../../manifest.ts';

/** <ul class="grid">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "grid",
  summary: "A list drawn as cells of at least a sidebar's width that fill each row, each on the mid rung and padded one surface padding, ruled by one border width.",
  use: "For a list of cards or exhibits of equal weight that fill the width in as many columns as fit.",
  avoid: [
    { when: "Each entry is a row with a title, a description and actions", instead: "div.item", why: "An item reads as one row; the grid's cells read as cards." },
  ],
  status: "experimental",
  element: "ul",
  selector: "ul.grid",
  css: "grid.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "Its li children, many: the cells. Each holds its own content, laid out one field gap apart; the content's own margins are zeroed." },
  ],
  tokens: ["--control-border", "--levels-field-gap", "--layout-sidebar-width", "--levels-surface-padding"],
  colors: ["--color-line", "--color-mid"],
  properties: [
    { name: "--pattern-grid-cell-width", default: "var(--layout-sidebar-width, 17em)" },
    { name: "--pattern-grid-padding", default: "var(--levels-surface-padding, 1.5em)" },
    { name: "--pattern-grid-gap", default: "var(--levels-field-gap, 0.4375em)" },
    { name: "--pattern-grid-rule-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-grid-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-grid-bg", default: "var(--color-mid, whitesmoke)" },
  ],
  a11y: { role: "list", name: "Each li is a list item; give the list aria-label when a heading does not name it.", keys: [] },
  example: "<ul class=\"grid\" aria-label=\"Components\"><li><a href=\"#button\">button</a><p>A press target.</p></li><li><a href=\"#select\">select</a><p>A list of options.</p></li><li><a href=\"#field\">field</a><p>A labelled control.</p></li></ul>",
  notes: [
    "The rules are the borders of the cells (their end and bottom) and of the list (its top and start), not the gap over a line-coloured ground: a last row with fewer cells would show solid blocks of the line colour.",
    "The rule of the last cell of a short row ends at that cell; the ground beside it is not boxed.",
    "A cell is at most the width of the list: the column minimum is held to 100%, so at a narrow width there is one column and nothing scrolls sideways.",
  ],
});
