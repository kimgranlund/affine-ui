import { defineTokens } from '../manifest.ts';

/** Control. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "control",
  title: "Control",
  summary: "The control itself: slot, margin, inset, height, gutters and icons. Everything else is built on these.",
  files: ["control.css"],
  constants: [
    { name: "--slot-slope", default: "2", note: "the slot grows two pixels per pixel of text: S = 2F - 8 (the inset, the slot and the height grow 1, 2 and 4 pixels per pixel of text)" },
    { name: "--slot-offset", default: "-8px", note: "S = 2F - 8: the offset that makes the inset zero at 10px text, where the scale starts" },
    { name: "--border", default: "1px", note: "the border is fixed: it does not scale with the text" },
    { name: "--mg", default: "1", note: "the margin factor: M = this x (S - F - 1), which is F - 9 at 1" },
    { name: "--margin-offset", default: "-1px", note: "-1px: with the slot, it makes M = F - 9, so that the inset M - B is zero at 10px text" },
    { name: "--gutter-factor", default: "1", note: "the gutter between parts inside a control is one margin" },
    { name: "--row-gap-factor", default: "2", note: "x M: the gap between controls that sit side by side" },
    { name: "--row-gap-floor", default: "4px", note: "side-by-side controls never sit closer than this" },
    { name: "--icon-md-blend", default: "0.5", note: "the medium icon is halfway between the small (F) and the large (the slot): 1.5F - 4" },
  ],
  derived: [
    { name: "--F", formula: "1em", note: "the only token in em; registered, so it resolves to px on the scope" },
    { name: "--slot", formula: "calc(var(--slot-slope) * var(--F) + var(--slot-offset))", line: "2F - 8", note: "S = slot-slope * F + slot-offset" },
    { name: "--margin", formula: "max(calc(var(--mg) * (var(--slot) - var(--F) + var(--margin-offset))), var(--border))", line: "F - 9", note: "M: outer edge to slot, never under the border" },
    { name: "--inset", formula: "calc(var(--margin) - var(--border))", line: "F - 10", note: "I = M - B: the padding inside the border" },
    { name: "--gutter", formula: "calc(var(--gutter-factor) * var(--margin))", line: "F - 9" },
    { name: "--row-gap", formula: "max(calc(var(--row-gap-factor) * var(--margin)), var(--row-gap-floor))", line: "2F - 18", note: "between controls side by side" },
    { name: "--control-height", formula: "calc(var(--slot) + 2 * var(--margin))", line: "4F - 26", note: "H = S + 2M" },
    { name: "--icon-sm", formula: "var(--F)", line: "F" },
    { name: "--icon-md", formula: "calc(var(--F) + var(--icon-md-blend) * (var(--slot) - var(--F)))", line: "1.5F - 4" },
    { name: "--icon-lg", formula: "var(--slot)", line: "2F - 8" },
    { name: "--text-edge", formula: "calc(2 * var(--margin))", line: "2F - 18", note: "outer edge to text, where no icon box sits" },
  ],
  rules: [
    "H = S + 2I + 2B",
    "I >= 0 from 10px text up (the zero point)",
    "S >= F from 10px to 22px",
    "icon-sm <= icon-md <= icon-lg, and icon-lg = S",
    "Slopes and offsets are integers, so S, M, I and H are whole pixels at every whole F",
  ],
});
