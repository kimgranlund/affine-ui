import { definePattern } from '../../manifest.ts';

/** <span class="count">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "count",
  summary: "A number in a pill: mono with tabular figures, at least one nested control tall and wide, a radius of half its height, a line of the edge colour, muted. Its margin makes its box one body line.",
  use: "For the number of entries beside a heading or a group's name in an index.",
  status: "experimental",
  element: "span",
  selector: "span.count",
  css: "count.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A number, or short text such as 12+. No interactive content." },
  ],
  tokens: ["--control-border", "--type-line-body", "--control-margin", "--small-nested-height", "--type-label"],
  colors: ["--color-edge", "--color-muted"],
  properties: [
    { name: "--pattern-count-height", default: "var(--small-nested-height, calc(24em / 14))" },
    { name: "--pattern-count-padding-inline", default: "var(--control-margin, 0.5em)" },
    { name: "--pattern-count-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--pattern-count-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-count-line-height", default: "1" },
    { name: "--pattern-count-line-box", default: "var(--type-line-body, calc(24em / 14))" },
    { name: "--pattern-count-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-count-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-count-bg", default: "transparent" },
    { name: "--pattern-count-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-count-letter-spacing", default: "normal", note: "Its own, never the tracking of a label it sits in." },
  ],
  a11y: { role: null, name: "Its text; a count beside a name needs the name in the same sentence.", keys: [] },
  example: "<span class=\"count\">12</span>",
  notes: [
    "Its padding keeps a figure of three or more digits off the edge: the pill is at least a circle and grows with its text.",
    "Each fallback is over 14, the count's own font size at 16px (as span.badge).",
  ],
  decisions: {
    "properties.--pattern-count-letter-spacing": ["D97"],
  },
});
