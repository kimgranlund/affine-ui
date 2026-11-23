import { definePattern } from '../../manifest.ts';

/** <span class="badge">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "badge",
  summary: "A short label one nested control tall: a status, a tag or a count. data-tone=\"accent\" or \"bad\" colours it.",
  element: "span",
  selector: "span.badge",
  css: "badge.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "Short text or a number. No interactive content." },
  ],
  tokens: ["--border", "--line-body", "--margin", "--nested-height", "--nested-radius", "--text-label"],
  colors: ["--color-accent", "--color-bad", "--color-bench", "--color-ink", "--color-line", "--color-tint", "--color-track"],
  properties: [
    { name: "--pattern-badge-height", default: "var(--nested-height, calc(24em / 14))" },
    { name: "--pattern-badge-padding-inline", default: "var(--margin, 0.5em)" },
    { name: "--pattern-badge-radius", default: "var(--nested-radius, calc(3em / 14))" },
    { name: "--pattern-badge-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--pattern-badge-font-weight", default: "500" },
    { name: "--pattern-badge-line-height", default: "1" },
    { name: "--pattern-badge-line-box", default: "var(--line-body, calc(24em / 14))", note: "The line the badge sits in: its margin makes its box exactly one line, so it never makes a line taller." },
    { name: "--pattern-badge-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-badge-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-badge-bg", default: "var(--color-track, gainsboro)" },
    { name: "--pattern-badge-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-badge-accent-border-color", default: "var(--color-accent, skyblue)", note: "data-tone=\"accent\"." },
    { name: "--pattern-badge-accent-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--pattern-badge-accent-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-badge-bad-border-color", default: "var(--color-bad, crimson)", note: "data-tone=\"bad\"." },
    { name: "--pattern-badge-bad-bg", default: "var(--color-bench, white)" },
    { name: "--pattern-badge-bad-fg", default: "var(--color-bad, crimson)" },
  ],
  a11y: { role: null, name: "Its text. A status carried by colour alone needs the word in the text.", keys: [] },
  example: "<span class=\"badge\" data-tone=\"accent\">New</span>",
  examples: [
    { title: "Neutral", markup: "<span class=\"badge\">Draft</span>" },
    { title: "Bad", markup: "<span class=\"badge\" data-tone=\"bad\">Failed</span>" },
  ],
  notes: [
    "A tag, a status and a count are all this pattern: write the word or the number.",
    "The fallbacks are over 14, the badge's own font size at 16px, as ui-input's kbd.",
  ],
});
