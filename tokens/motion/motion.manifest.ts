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
});
