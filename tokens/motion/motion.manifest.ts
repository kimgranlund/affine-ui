import { defineTokens } from '../manifest.ts';

/** Motion. Authoring and consuming rules: ../CONTEXT.md */
export default defineTokens({
  id: "motion",
  title: "Motion",
  summary: "The length and the easing of a state change, and the cycle of a busy mark.",
  files: ["motion.css"],
  constants: [
    { name: "--motion-duration", default: "0.12s", note: "the length of a state change" },
    { name: "--motion-easing", default: "ease", note: "one easing for every transition: the browser's own ease" },
    { name: "--motion-busy-duration", default: "1s", note: "one cycle of a busy mark: a spinner's turn, an indeterminate bar's march" },
    { name: "--motion-busy-reduced-duration", default: "3s", note: "the same cycle under reduced motion: slower, not still" },
  ],
  derived: [
  ],
  rules: [
    "Not geometry: no line, left out of the jig. Reduced motion stays with each component.",
  ],
  system: "motion",
  layers: [
    { id: "semantic", name: "Motion", what: "The length and the easing of a state change: literals that components read.", setBy: ["kit", "page"], readBy: ["components"] },
    { id: "implementation", name: "Component properties", what: "A component's own `--<id>-duration` and `--<id>-easing`, whose defaults read these.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
  guidance: [
    { tokens: ["--motion-duration"], layer: "semantic", kind: "time", scales: "none",
      what: "The length of a state change: 0.12s, an input.",
      use: "A transition of a state: the switch and the disclosure read it. Reduced motion stays with each component." },
    { tokens: ["--motion-easing"], layer: "semantic", kind: "easing", scales: "none",
      what: "The easing of a state change: `ease`.",
      use: "Beside `--motion-duration` in a transition." },
    { tokens: ["--motion-busy-duration"], layer: "semantic", kind: "time", scales: "none",
      what: "One cycle of a busy mark: 1s, an input (the spinner's turn, kept until the user sets it).",
      use: "The endless animation of work going on: ui-spinner's turn and ui-progress's indeterminate march read it, so the two keep one pace." },
    { tokens: ["--motion-busy-reduced-duration"], layer: "semantic", kind: "time", scales: "none",
      what: "The same cycle under prefers-reduced-motion: 3s, an input. The user asked for a slower turn, not none (picks review, `spinner-reduced-motion`); three times the cycle is the builder's pick.",
      use: "In a component's `@media (prefers-reduced-motion: reduce)` rule, for an animation that says work is going on: it slows and keeps moving, so the mark still reads as busy." },
  ],
  decisions: {
    "layers.Component properties": ["D25"],
    "guidance.--motion-busy-duration.what": ["D69"],
  },
});
