import { definePattern } from '../../manifest.ts';

/** <nav class="breadcrumb">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "breadcrumb",
  summary: "The path to the current page: a nav holding an ordered list of links, a slash between them, the last one the current page.",
  use: "For the path from the top of a site to the current page, above its heading, where pages sit more than two levels deep.",
  status: "experimental",
  element: "nav",
  selector: "nav.breadcrumb",
  css: "breadcrumb.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "An ol of li, each holding an a; the last li holds the current page with aria-current=\"page\" (an a without href, or a span)." },
  ],
  tokens: ["--control-gutter"],
  colors: ["--color-muted","--color-ink","--color-edge"],
  properties: [
    { name: "--pattern-breadcrumb-gap", default: "var(--control-gutter, 0.4375em)" },
    { name: "--pattern-breadcrumb-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-breadcrumb-current-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-breadcrumb-current-font-weight", default: "600" },
    { name: "--pattern-breadcrumb-separator-fg", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-breadcrumb-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--pattern-breadcrumb-focus-offset", default: "0px" },
  ],
  a11y: { role: "navigation", name: "From aria-label on the nav (\"Breadcrumb\").", keys: ["Tab (the browser's: each link is a stop)"] },
  example: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a href=\"#docs\">Docs</a></li><li><a aria-current=\"page\">Patterns</a></li></ol></nav>",
  examples: [
    { title: "A link with keyboard focus", markup: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a href=\"#docs\">Docs</a></li><li><a aria-current=\"page\">Patterns</a></li></ol></nav>", state: "focus-visible" },
  ],
  rules: [
    { id: "needs-name", text: "The nav carries aria-label (\"Breadcrumb\"): a page has other navigation landmarks, and an unnamed one is not told apart from them." },
  ],
  counterExamples: [
    { title: "A breadcrumb with no name", markup: "<nav class=\"breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a aria-current=\"page\">Patterns</a></li></ol></nav>", breaks: "needs-name", fix: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a aria-current=\"page\">Patterns</a></li></ol></nav>" },
  ],
  notes: [
    "The separator is generated content with an empty alternative text, so a screen reader does not read it."
  ],
});
