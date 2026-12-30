import { definePattern } from '../../manifest.ts';

/** <kbd class="kbd">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "kbd",
  summary: "A key hint, drawn with the values of ui-input's kbd: one nested control tall, a line border, muted text.",
  use: "For a key or a shortcut named in text, in a menu or in a hint: Ctrl K beside a command.",
  avoid: [
    { when: "The key hint sits inside a text box", instead: "ui-input", why: "The input styles a plain kbd itself." },
  ],
  status: "experimental",
  element: "kbd",
  selector: "kbd.kbd",
  css: "kbd.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "The key's name: \"Esc\", \"⌘\", \"K\". For a chord write one kbd per key." },
  ],
  tokens: ["--control-border", "--type-line-body", "--control-margin", "--radius-control", "--small-nested-height", "--type-label"],
  colors: ["--color-over-1", "--color-line", "--color-muted"],
  properties: [
    { name: "--pattern-kbd-height", default: "var(--small-nested-height, calc(24em / 14))" },
    { name: "--pattern-kbd-padding-inline", default: "var(--control-margin, 0.5em)" },
    { name: "--pattern-kbd-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-kbd-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-kbd-radius", default: "min(var(--radius-control, calc(10em / 14)), var(--_pattern-kbd-height) / 2)", note: "A control's corner, at most half the height of the kbd, so it reads with the same curvature as a button beside it (the user's word, 2026-11-30). 4, 8, 16px at 10, 14, 22px." },
    { name: "--pattern-kbd-bg", default: "var(--color-over-1, white)" },
    { name: "--pattern-kbd-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-kbd-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--pattern-kbd-font-weight", default: "500" },
    { name: "--pattern-kbd-letter-spacing", default: "normal", note: "Its own, never the tracking of a label it sits in." },
    { name: "--pattern-kbd-line-box", default: "var(--type-line-body, calc(24em / 14))", note: "The line the key sits in: its margin makes its box exactly one line, so it never makes a line taller." },
  ],
  a11y: { role: null, name: "Its text.", keys: [] },
  example: "<kbd class=\"kbd\">Esc</kbd>",
  notes: [
    "Inside a ui-input, write a plain kbd: the input styles it itself. This pattern is for a kbd anywhere else.",
  ],
  decisions: {
    "properties.--pattern-kbd-radius": ["L-111"],
    "properties.--pattern-kbd-letter-spacing": ["D96"],
  },
});
