import { defineTokens } from '../manifest.ts';

/** Container levels. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "levels",
  title: "Container levels",
  summary: "The spacing of each level above a control: field, group, surface, region, page.",
  files: ["levels.css"],
  constants: [
    { name: "--field-gap-factor", default: "1", note: "x M: label to control, control to help" },
    { name: "--group-gap-factor", default: "0.5", note: "x H: between fields" },
    { name: "--surface-factor", default: "1", note: "x S: card padding, and the gap between groups in it" },
    { name: "--dialog-factor", default: "1", note: "x H: dialog padding" },
    { name: "--region-factor", default: "1", note: "x S: sidebar padding, and its rail-to-list gutter" },
    { name: "--page-factor", default: "1", note: "x H: content area margin, and the gap between surfaces in it" },
  ],
  derived: [
    { name: "--field-gap", formula: "calc(var(--field-gap-factor) * var(--margin))", line: "F - 9" },
    { name: "--group-gap", formula: "calc(var(--group-gap-factor) * var(--control-height))", line: "2F - 13" },
    { name: "--surface-base", formula: "calc(var(--surface-factor) * var(--slot))", line: "2F - 8" },
    { name: "--surface-padding", formula: "calc(var(--tier-inner) * var(--surface-base))", line: "2F - 8" },
    { name: "--section-gap", formula: "calc(var(--tier) * var(--surface-base))", line: "2F - 8", note: "above a heading that starts a new section of text" },
    { name: "--dialog-base", formula: "calc(var(--dialog-factor) * var(--control-height))", line: "4F - 26" },
    { name: "--dialog-padding", formula: "calc(var(--tier-inner) * var(--dialog-base))", line: "4F - 26" },
    { name: "--region-padding", formula: "calc(var(--region-factor) * var(--slot))", line: "2F - 8" },
    { name: "--page-margin", formula: "calc(var(--tier) * var(--page-factor) * var(--control-height))", line: "4F - 26" },
  ],
  rules: [
    "Spacing never shrinks going outward: field <= group <= surface <= region <= page",
    "Every level grows 1, 2 or 4px per px of text",
    "No gutter exceeds the padding of the surface it sits in",
  ],
});
