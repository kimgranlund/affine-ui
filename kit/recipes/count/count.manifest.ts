import { defineRecipe } from '../../manifest.ts';

/** <span class="count">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "count",
  summary: "A number in a pill: mono with tabular figures, at least one nested control tall and wide, a radius of half its height, a line of the edge colour, muted. Its margin makes its box one body line.",
  element: "span",
  selector: "span.count",
  css: "count.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A number, or short text such as 12+. No interactive content." },
  ],
  tokens: ["--border", "--line-body", "--margin", "--nested-height", "--text-label"],
  colors: ["--color-edge", "--color-muted"],
  properties: [
    { name: "--recipe-count-height", default: "var(--nested-height, calc(24em / 14))" },
    { name: "--recipe-count-padding-inline", default: "var(--margin, 0.5em)" },
    { name: "--recipe-count-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--recipe-count-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--recipe-count-line-height", default: "1" },
    { name: "--recipe-count-line-box", default: "var(--line-body, calc(24em / 14))" },
    { name: "--recipe-count-border-width", default: "var(--border, 1px)" },
    { name: "--recipe-count-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--recipe-count-bg", default: "transparent" },
    { name: "--recipe-count-fg", default: "var(--color-muted, dimgray)" },
  ],
  a11y: { role: null, name: "Its text; a count beside a name needs the name in the same sentence.", keys: [] },
  example: "<span class=\"count\">12</span>",
  notes: [
    "Its padding keeps a figure of three or more digits off the edge: the pill is at least a circle and grows with its text.",
    "Each fallback is over 14, the count's own font size at 16px (as span.badge).",
  ],
});
