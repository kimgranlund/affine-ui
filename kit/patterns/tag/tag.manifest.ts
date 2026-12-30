import { definePattern } from '../../manifest.ts';

/** <span class="tag">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "tag",
  summary: "A name in the mono face, one nested control tall: a margin at each side, a line of the edge colour, no fill. Its margin makes its box one body line, so a line that holds one is no taller than a plain line.",
  use: "For a name in the mono face inside a line of text or a table cell: a token, a tag, a file.",
  avoid: [
    { when: "The word is an item's status, stable or experimental", instead: "span.status", why: "The status draws the circle that tells the two apart." },
    { when: "It is a number", instead: "span.count", why: "A count sets the figures in a pill of tabular numerals." },
  ],
  status: "experimental",
  element: "span",
  selector: "span.tag",
  css: "tag.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "Short text: a name, a path, a version. No interactive content." },
  ],
  tokens: ["--control-border", "--type-line-body", "--control-margin", "--radius-control", "--small-nested-height", "--type-label"],
  colors: ["--color-edge", "--color-ink"],
  properties: [
    { name: "--pattern-tag-height", default: "var(--small-nested-height, calc(24em / 14))" },
    { name: "--pattern-tag-padding-inline", default: "var(--control-margin, 0.5em)" },
    { name: "--pattern-tag-radius", default: "min(var(--radius-control, calc(10em / 14)), var(--_pattern-tag-height) / 2)", note: "A control's corner, at most half the height of the tag, so it reads with the same curvature as a button beside it (the user's word, 2026-11-30). 4, 8, 16px at 10, 14, 22px." },
    { name: "--pattern-tag-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--pattern-tag-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-tag-line-height", default: "1" },
    { name: "--pattern-tag-line-box", default: "var(--type-line-body, calc(24em / 14))" },
    { name: "--pattern-tag-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-tag-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-tag-bg", default: "transparent" },
    { name: "--pattern-tag-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-tag-letter-spacing", default: "normal", note: "Its own, never the tracking of a label it sits in." },
  ],
  a11y: { role: null, name: "Its text.", keys: [] },
  example: "<span class=\"tag\">ui-button</span>",
  notes: [
    "Not a button: it takes no pointer and no focus. For a status use span.status, for a number span.count.",
    "The edge is the edge colour at one border: a pair under Lc 30 that the colour manifest accepts. The text, in ink, carries the meaning.",
    "Each fallback is over 14, the tag's own font size at 16px (as span.badge).",
  ],
  decisions: {
    "properties.--pattern-tag-radius": ["L-111"],
    "properties.--pattern-tag-letter-spacing": ["D97"],
    "notes.The edge is": ["D26"],
  },
});
