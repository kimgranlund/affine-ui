import { defineRecipe } from '../../manifest.ts';

/** <nav class="breadcrumb">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "breadcrumb",
  summary: "The path to the current page: a nav holding an ordered list of links, a slash between them, the last one the current page.",
  element: "nav",
  selector: "nav.breadcrumb",
  css: "breadcrumb.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "An ol of li, each holding an a; the last li holds the current page with aria-current=\"page\" (an a without href, or a span)." },
  ],
  tokens: ["--gutter"],
  colors: ["--color-muted","--color-ink","--color-edge"],
  properties: [
    { name: "--recipe-breadcrumb-gap", default: "var(--gutter, 0.4375em)" },
    { name: "--recipe-breadcrumb-fg", default: "var(--color-muted, dimgray)" },
    { name: "--recipe-breadcrumb-current-fg", default: "var(--color-ink, black)" },
    { name: "--recipe-breadcrumb-current-font-weight", default: "600" },
    { name: "--recipe-breadcrumb-separator-fg", default: "var(--color-edge, lightgray)" },
    { name: "--recipe-breadcrumb-focus-ring", default: "var(--focus-ring, 2px solid deepskyblue)" },
    { name: "--recipe-breadcrumb-focus-offset", default: "2px" },
  ],
  a11y: { role: "navigation", name: "From aria-label on the nav (\"Breadcrumb\").", keys: ["Tab (the browser's: each link is a stop)"] },
  example: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a href=\"#docs\">Docs</a></li><li><a aria-current=\"page\">Recipes</a></li></ol></nav>",
  examples: [
    { title: "A link with keyboard focus", markup: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\"><ol><li><a href=\"#home\">Home</a></li><li><a href=\"#docs\">Docs</a></li><li><a aria-current=\"page\">Recipes</a></li></ol></nav>", state: "focus-visible" },
  ],
  notes: [
    "The separator is generated content with an empty alternative text, so a screen reader does not read it."
  ],
});
