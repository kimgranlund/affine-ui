import { defineTokens } from '../manifest.ts';

/** Colour. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "color",
  title: "Colour",
  summary: "The palette, fonts and focus ring, in a light and a dark scheme.",
  files: ["color.css"],
  constants: [
    { name: "--color-paper", default: "#f4f6f7" },
    { name: "--color-bench", default: "#ffffff" },
    { name: "--color-ink", default: "#16212b" },
    { name: "--color-muted", default: "#5b6b78" },
    { name: "--color-line", default: "#d3dbe1" },
    { name: "--color-edge", default: "#7f8d99" },
    { name: "--color-accent", default: "#0c6f78" },
    { name: "--color-on-accent", default: "#ffffff" },
    { name: "--color-tint", default: "#cfe6e8" },
    { name: "--color-bad", default: "#a3341f" },
    { name: "--color-track", default: "#cfd7dd" },
    { name: "--font-body", default: "\"Inter\", \"Segoe UI\", system-ui, sans-serif" },
    { name: "--focus-ring", default: "2px solid var(--color-accent)" },
  ],
  derived: [
  ],
  rules: [
    "Every pair used for text meets WCAG AA in both schemes (not yet machine-checked)",
  ],
});
