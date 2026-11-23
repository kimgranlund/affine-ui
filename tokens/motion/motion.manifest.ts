import { defineTokens } from '../manifest.ts';

/** Motion. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "motion",
  title: "Motion",
  summary: "The length and the easing of a state change.",
  files: ["motion.css"],
  constants: [
    { name: "--motion-duration", default: "0.12s", note: "the length of a state change" },
    { name: "--motion-easing", default: "ease", note: "one easing for every transition: the browser's own ease" },
  ],
  derived: [
  ],
  rules: [
    "Not geometry: no line, left out of the jig. Reduced motion stays with each component.",
  ],
  system: "motion",
  layers: [
    { id: "semantic", name: "Motion", what: "The length and the easing of a state change: literals that components read.", setBy: ["kit", "page"], readBy: ["components"] },
    { id: "implementation", name: "Component properties", what: "A component's own `--<id>-duration` and `--<id>-easing` (D25), whose defaults read these.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
  guidance: [
    { tokens: ["--motion-duration"], layer: "semantic", kind: "time", scales: "none",
      what: "The length of a state change: 0.12s, an input.",
      use: "A transition of a state: the switch and the disclosure read it. Reduced motion stays with each component." },
    { tokens: ["--motion-easing"], layer: "semantic", kind: "easing", scales: "none",
      what: "The easing of a state change: `ease`.",
      use: "Beside `--motion-duration` in a transition." },
  ],
});
