import { defineTokens } from '../manifest.ts';

/** Colour. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "color",
  title: "Colour",
  summary: "The palette, the body font and the focus ring, in a light and a dark scheme.",
  files: ["color.css"],
  constants: [
    { name: "--color-paper", default: "#f4f6f7", note: "fallback: whitesmoke" },
    { name: "--color-bench", default: "#ffffff", note: "fallback: white" },
    { name: "--color-ink", default: "#16212b", note: "fallback: black" },
    { name: "--color-muted", default: "#5b6b78", note: "fallback: dimgray" },
    { name: "--color-line", default: "#d3dbe1", note: "fallback: gainsboro" },
    { name: "--color-edge", default: "#7f8d99", note: "fallback: lightslategray" },
    { name: "--color-accent", default: "#0c6f78", note: "fallback: teal" },
    { name: "--color-on-accent", default: "#ffffff", note: "fallback: white" },
    { name: "--color-tint", default: "#cfe6e8", note: "fallback: gainsboro" },
    { name: "--color-bad", default: "#a3341f", note: "fallback: brown" },
    { name: "--color-track", default: "#cfd7dd", note: "fallback: lightgray" },
    { name: "--font-body", default: "\"Inter\", \"Segoe UI\", system-ui, sans-serif" },
    { name: "--font-display", default: "\"Inter\", \"Segoe UI\", system-ui, sans-serif", note: "equals --font-body until tokens/fonts.css is loaded" },
    { name: "--font-mono", default: "ui-monospace, Menlo, monospace", note: "equals the fallback in number.css and textarea.css until tokens/fonts.css is loaded" },
    { name: "--focus-ring", default: "2px solid var(--color-accent)" },
  ],
  derived: [
  ],
  rules: [
    "The page base (font, background, colour, body line height) is in `tokens/reset.css`",
    "`tokens/fonts.css` is the only file that sets the display and mono faces and wires type roles to them; a page that does not load it renders as before",
    "Every pair used for text meets WCAG AA in both schemes (not yet machine-checked)",
  ],
});
