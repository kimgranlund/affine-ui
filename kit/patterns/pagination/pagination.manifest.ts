import { definePattern } from '../../manifest.ts';

/** <nav class="pagination">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "pagination",
  summary: "Page links: a nav holding a list of links or buttons, one of them the current page, previous and next ones that may be disabled.",
  use: "For moving one page at a time through a long list or a set of search results.",
  status: "experimental",
  element: "nav",
  selector: "nav.pagination",
  css: "pagination.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A ul of li, each holding an a or a button (or a span for a gap marker); the current one has aria-current=\"page\", a disabled one aria-disabled=\"true\"." },
  ],
  tokens: ["--control-gutter","--control-height","--control-text-edge","--control-border","--radius-control", "--control-disabled-opacity"],
  colors: ["--color-ink", "--color-track", "--color-edge", "--color-hover", "--color-press", "--color-disabled"],
  properties: [
    { name: "--pattern-pagination-gap", default: "var(--control-gutter, 0.4375em)" },
    { name: "--pattern-pagination-height", default: "var(--control-height, 2.375em)" },
    { name: "--pattern-pagination-padding", default: "calc(var(--control-text-edge, 0.875em) - var(--control-border, 1px))" },
    { name: "--pattern-pagination-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--pattern-pagination-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-pagination-border-color", default: "transparent" },
    { name: "--pattern-pagination-bg", default: "transparent" },
    { name: "--pattern-pagination-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-pagination-hover-bg", default: "var(--color-hover, gainsboro)", note: "A page link or button under the pointer, where a pointer can hover; not the current page or a disabled one." },
    { name: "--pattern-pagination-press-bg", default: "var(--color-press, silver)", note: "The same while a pointer holds it (`:active`)." },
    { name: "--pattern-pagination-current-bg", default: "var(--color-track, gainsboro)" },
    { name: "--pattern-pagination-current-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-pagination-disabled-fg", default: "var(--color-disabled, lightgray)" },
    { name: "--pattern-pagination-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "Read under forced colours, where the disabled ink is replaced." },
    { name: "--pattern-pagination-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--pattern-pagination-focus-offset", default: "0px" },
  ],
  a11y: { role: "navigation", name: "From aria-label on the nav (\"Pagination\").", keys: ["Tab (the browser's: each link or button is a stop)","Enter (the browser's: follows a link or presses a button)"] },
  example: "<nav class=\"pagination\" aria-label=\"Pagination\"><ul><li><a href=\"#p1\" aria-label=\"Previous page\" aria-disabled=\"true\">&lt;</a></li><li><a href=\"#p1\" aria-current=\"page\">1</a></li><li><a href=\"#p2\">2</a></li><li><span aria-hidden=\"true\">...</span></li><li><a href=\"#p9\">9</a></li><li><a href=\"#p2\" aria-label=\"Next page\">&gt;</a></li></ul></nav>",
  examples: [
    { title: "A page under the pointer", markup: "<nav class=\"pagination\" aria-label=\"Pagination\"><ul><li><a href=\"#p1\" aria-label=\"Previous page\" aria-disabled=\"true\">&lt;</a></li><li><a href=\"#p1\" aria-current=\"page\">1</a></li><li><a href=\"#p2\">2</a></li><li><span aria-hidden=\"true\">...</span></li><li><a href=\"#p9\">9</a></li><li><a href=\"#p2\" aria-label=\"Next page\">&gt;</a></li></ul></nav>", state: "hover" },
    { title: "A page with keyboard focus", markup: "<nav class=\"pagination\" aria-label=\"Pagination\"><ul><li><a href=\"#p1\" aria-label=\"Previous page\" aria-disabled=\"true\">&lt;</a></li><li><a href=\"#p1\" aria-current=\"page\">1</a></li><li><a href=\"#p2\">2</a></li><li><span aria-hidden=\"true\">...</span></li><li><a href=\"#p9\">9</a></li><li><a href=\"#p2\" aria-label=\"Next page\">&gt;</a></li></ul></nav>", state: "focus-visible" },
  ],
  rules: [
    { id: "needs-name", text: "The nav carries aria-label (\"Pagination\"): a page has other navigation landmarks, and an unnamed one is not told apart from them." },
  ],
  counterExamples: [
    { title: "A pagination with no name", markup: "<nav class=\"pagination\"><ul><li><a href=\"#p1\" aria-current=\"page\">1</a></li><li><a href=\"#p2\">2</a></li></ul></nav>", breaks: "needs-name", fix: "<nav class=\"pagination\" aria-label=\"Pagination\"><ul><li><a href=\"#p1\" aria-current=\"page\">1</a></li><li><a href=\"#p2\">2</a></li></ul></nav>" },
  ],
  notes: [
    "A disabled link keeps aria-disabled and is muted; the pattern has no script, so the page stops its click.",
    "A span in the list is a gap marker: not a stop, not hoverable.",
    "Under forced colours the current page has a line along its top and its bottom.",
    "Under forced colours a disabled page link is drawn at the disabled opacity (--pattern-pagination-disabled-opacity, 0.45), since its disabled ink is replaced there.",
  ],
});
