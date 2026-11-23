import { defineRecipe } from '../../manifest.ts';

/** <kbd class="kbd">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "kbd",
  summary: "A key hint, drawn with the values of ui-input's kbd: one nested control tall, a line border, muted text.",
  element: "kbd",
  selector: "kbd.kbd",
  css: "kbd.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "The key's name: \"Esc\", \"⌘\", \"K\". For a chord write one kbd per key." },
  ],
  tokens: ["--border", "--line-body", "--margin", "--nested-height", "--nested-radius", "--text-label"],
  colors: ["--color-bench", "--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-kbd-height", default: "var(--nested-height, calc(24em / 14))" },
    { name: "--recipe-kbd-padding-inline", default: "var(--margin, 0.5em)" },
    { name: "--recipe-kbd-border-width", default: "var(--border, 1px)" },
    { name: "--recipe-kbd-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-kbd-radius", default: "var(--nested-radius, calc(3em / 14))" },
    { name: "--recipe-kbd-bg", default: "var(--color-bench, white)" },
    { name: "--recipe-kbd-fg", default: "var(--color-muted, dimgray)" },
    { name: "--recipe-kbd-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--recipe-kbd-font-weight", default: "500" },
    { name: "--recipe-kbd-line-box", default: "var(--line-body, calc(24em / 14))", note: "The line the key sits in: its margin makes its box exactly one line, so it never makes a line taller." },
  ],
  a11y: { role: null, name: "Its text.", keys: [] },
  example: "<kbd class=\"kbd\">Esc</kbd>",
  notes: [
    "Inside a ui-input, write a plain kbd: the input styles it itself. This recipe is for a kbd anywhere else.",
  ],
});
