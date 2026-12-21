import { definePattern } from '../../manifest.ts';

/** <span class="status">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "status",
  summary: "A black circle and a word: stable is muted, experimental is a circle in the accent and the word in ink. No length: the circle is followed by a no-break space.",
  use: "For an item's status, stable or experimental, in an index row or beside its name.",
  status: "experimental",
  element: "span",
  selector: "span.status",
  css: "status.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "The word: stable or experimental, as text. The pattern adds the circle; write no circle yourself." },
  ],
  tokens: [],
  colors: ["--color-accent", "--color-ink", "--color-muted"],
  properties: [
    { name: "--pattern-status-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-status-mark-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-status-experimental-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-status-experimental-mark-fg", default: "var(--color-accent, cornflowerblue)" },
  ],
  a11y: { role: null, name: "Its text. The circle is decoration with empty alternative text, so the word alone is read; a status is never carried by the circle's colour alone.", keys: [] },
  example: "<span class=\"status\" data-status=\"stable\">stable</span>",
  examples: [
    { title: "Experimental", markup: "<span class=\"status\" data-status=\"experimental\">experimental</span>" },
  ],
  notes: [
    "data-status takes stable or experimental; none, or any other value, draws stable.",
    "The accent is the circle only: the accent colour as text on the mid rung is not a pair the colour manifest holds, so the experimental word is ink.",
    "The circle is generated content: it appears in a copy of the text only where the browser copies generated content.",
  ],
});
