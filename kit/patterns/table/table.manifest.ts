import { definePattern } from '../../manifest.ts';

/** <table class="table">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "table",
  summary: "A native table drawn as a ruled sheet: a line rule under every cell, figures end-aligned in the mono face with tabular numerals, a caret on the sorted heading.",
  use: "For data a person reads across and compares: figures in columns under a header row, with the sorted heading marked.",
  avoid: [
    { when: "The rows are named entries a person scans and opens, one link a row", instead: "table.index", why: "The index keeps every row one control tall, flush with the sheet's text." },
  ],
  status: "experimental",
  element: "table",
  selector: "table.table",
  css: "table.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A native table's own parts: an optional caption first, a thead of th cells (scope=\"col\"), a tbody. Mark a numeric column's cells data-figure (th and td). Mark the sorted heading aria-sort=\"ascending\" or \"descending\" (the pattern draws the caret; the page does the sorting). A cell may hold a span.badge." },
  ],
  tokens: ["--border", "--gutter", "--line-body", "--margin", "--row-gap", "--text-edge"],
  colors: ["--color-accent", "--color-ink", "--color-line", "--color-quiet"],
  properties: [
    { name: "--pattern-table-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-table-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-table-padding-block", default: "var(--margin, 0.4375em)", note: "Above and below the text of a cell." },
    { name: "--pattern-table-line-height", default: "var(--line-body, 1.5em)", note: "A cell's line: the body line of its scope, so a row is as tall inside a .scope as under a root of that size." },
    { name: "--pattern-table-padding-inline", default: "var(--text-edge, 0.875em)", note: "At each side of a cell." },
    { name: "--pattern-table-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-table-head-fg", default: "var(--color-quiet, gray)" },
    { name: "--pattern-table-head-font-weight", default: "500" },
    { name: "--pattern-table-sorted-fg", default: "var(--color-ink, black)", note: "The sorted heading's text." },
    { name: "--pattern-table-caret-fg", default: "var(--color-accent, cornflowerblue)" },
    { name: "--pattern-table-caret-gap", default: "var(--gutter, 0.4375em)", note: "Between the heading's text and its caret." },
    { name: "--pattern-table-caption-fg", default: "var(--color-quiet, gray)" },
    { name: "--pattern-table-caption-gap", default: "var(--row-gap, 0.875em)", note: "Between the caption and the table." },
    { name: "--pattern-table-figure-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)", note: "--font-mono is set by tokens/fonts.css; without it the system mono face." },
  ],
  a11y: { role: "table", name: "From the caption, or aria-label.", keys: [] },
  example: "<table class=\"table\"><caption>Settings</caption><thead><tr><th scope=\"col\" aria-sort=\"ascending\">Name</th><th scope=\"col\">Status</th><th scope=\"col\" data-figure>Default</th></tr></thead><tbody><tr><td>size</td><td><span class=\"badge\" data-tone=\"accent\">New</span></td><td data-figure>14</td></tr><tr><td>density</td><td><span class=\"badge\">Stable</span></td><td data-figure>1.5</td></tr></tbody></table>",
  notes: [
    "The rule under a cell is the whole structure: no box, no shadow, no zebra. The header row has the same rule.",
    "aria-sort=\"none\" and a heading with no aria-sort show no caret. The pattern sorts nothing.",
    "A cell with a vertical mark only (a badge) is as tall as its padding and the badge: no row height is set.",
  ],
});
