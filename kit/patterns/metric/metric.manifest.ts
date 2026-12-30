import { definePattern } from '../../manifest.ts';

/** <dl class="metric">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "metric",
  summary: "Figures, each with its label: a group per figure, the label muted in the label role above the figure in the heading size with tabular figures, the groups in a row that wraps.",
  use: "For figures a person reads one at a time, each with its label: a total, a rate, a count of passes.",
  avoid: [
    { when: "The figures are compared across rows and columns", instead: "table.table", why: "A table lines the figures up under their headings, so a person reads across and down." },
  ],
  status: "experimental",
  element: "dl",
  selector: "dl.metric",
  css: "metric.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A <div> per figure, holding a <dt> (its label) and then a <dd> (the figure with its unit). No interactive content." },
  ],
  tokens: ["--levels-group-gap", "--levels-field-gap", "--type-label", "--type-line-label", "--type-heading", "--type-leading"],
  colors: ["--color-muted", "--color-ink"],
  properties: [
    { name: "--pattern-metric-gap", default: "var(--levels-group-gap, 1.1875em)" },
    { name: "--pattern-metric-row-gap", default: "var(--levels-field-gap, 0.4375em)" },
    { name: "--pattern-metric-label-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--pattern-metric-label-line-height", default: "var(--type-line-label, calc(22em / 14))" },
    { name: "--pattern-metric-label-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-metric-value-font-size", default: "var(--type-heading, 1.5em)" },
    { name: "--pattern-metric-value-line-height", default: "calc(var(--type-heading, 1em) + var(--type-leading, calc(1em / 3)))" },
    { name: "--pattern-metric-value-fg", default: "var(--color-ink, black)" },
  ],
  a11y: { role: null, name: "A description list: each label is read with its figure. A figure carried by colour alone needs a word.", keys: [] },
  example: "<dl class=\"metric\"><div><dt>Passes</dt><dd>11,345</dd></div><div><dt>Failed</dt><dd>0</dd></div><div><dt>Took</dt><dd>4 min</dd></div></dl>",
  notes: [
    "Made for status and report pages (issue #2): a figure with its label, which pages had written as their own markup.",
    "The label's fallbacks are over 14 and the figure's over 24, their own font sizes at 16px; the figure's line is its size plus the leading, as every type role's, so under a theme that enlarges the heading it never overflows its line.",
  ],
  decisions: {
    "notes.Made for status": ["D219"],
    "notes.The label's fallbacks": ["L-465"],
  },
});
