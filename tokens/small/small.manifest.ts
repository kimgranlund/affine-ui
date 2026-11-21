import { defineTokens } from '../manifest.ts';

/** Small controls. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "small",
  title: "Small controls",
  summary: "Marks (checkbox, radio, switch) and a control nested in another control's slot.",
  files: ["small.css"],
  constants: [
    { name: "--mark-step", default: "2px", note: "a checkbox, radio or switch is the body size plus this" },
    { name: "--mark-corner", default: "0.25", note: "checkbox corner as a share of the mark" },
  ],
  derived: [
    { name: "--mark", formula: "calc(var(--F) + var(--mark-step))", line: "F + 2" },
    { name: "--mark-radius", formula: "calc(var(--mark-corner) * var(--mark))" },
    { name: "--switch-width", formula: "calc(2 * var(--mark) - 4 * var(--border))" },
    { name: "--switch-thumb", formula: "calc(var(--mark) - 4 * var(--border))" },
    { name: "--nested-height", formula: "var(--slot)", line: "2F - 8" },
  ],
  rules: [
    "A mark never outgrows the slot, from 10px to 22px",
    "A nested control is one slot tall and sits one margin from the top, side and bottom of its host",
  ],
});
