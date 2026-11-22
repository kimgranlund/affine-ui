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
    { name: "--focus-ring", default: "2px solid var(--color-accent)" },
  ],
  derived: [
  ],
  rules: [
    "The page base (font, background, colour, body line height) is in `tokens/reset.css`",
    "`--font-mono` is declared in no token file: `number.css` and `textarea.css` read it with a monospace fallback, so a page may set its own (the jig does, in `jig/jig.src.html`); of the files under `tokens/` and `kit/` only `tokens/fonts.css` sets it, to IBM Plex Mono, and only it wires type roles to a face. With `fonts.css` linked, a page's own `--font-mono` set on `html`, or on `:root` before `fonts.css`, is replaced by IBM Plex Mono; set on `:root` after it, on `body` or on a scope, the page's own wins. Without `fonts.css` nothing changes, even for a page with its own `--font-mono`. With it: display, heading and subheading take Inter Tight and the Display role takes weight 800; the kicker, the number text and a mono textarea take IBM Plex Mono",
    "Every pair used for text meets WCAG AA in both schemes (not yet machine-checked)",
  ],
});
