import { defineTokens } from '../manifest.ts';

/** Radius. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "radius",
  title: "Radius",
  summary: "The control corner as its own line in F, capped at a pill. A surface is half the control height; a dialog adds one corner step.",
  files: ["radius.css"],
  constants: [
    { name: "--radius-slope", default: "1", note: "control radius is F - 6: one pixel per pixel of text (confirmed by the user, 2026-11-22)" },
    { name: "--radius-offset", default: "-6px", note: "radius = slope * F + offset, capped at a pill" },
    { name: "--corner-factor", default: "1", note: "x M: the radius a dialog adds to a surface's. Nested r - M, control r, surface H / 2, dialog H / 2 + M (the user, D89)" },
    { name: "--corner-style", default: "round", note: "the controls' corner shape: round, or squircle where the engine has corner-shape (Chromium), else round (the user, D87)" },
  ],
  derived: [
    { name: "--control-radius", formula: "clamp(0px, calc(var(--radius-slope) * var(--F) + var(--radius-offset)), calc(var(--control-height) / 2))", line: "F - 6" },
    { name: "--nested-radius", formula: "max(0px, calc(var(--control-radius) - var(--margin)))", line: "3", note: "one level in: r - M" },
    { name: "--surface-radius", formula: "calc(var(--control-height) / 2)", line: "2F - 13", note: "one level out: half the control height, H / 2" },
    { name: "--dialog-radius", formula: "calc(var(--surface-radius) + var(--corner-factor) * var(--margin))", line: "3F - 22", note: "two levels out: H / 2 + M" },
  ],
  rules: [
    "control radius <= H / 2 (capped at a pill)",
    "A surface is H / 2; a dialog is H / 2 + corner-factor * M; nested r - M, control r",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The radius slope and offset, the corner step and the corner style: inputs.", setBy: ["kit", "page"], readBy: ["tokens", "components"] },
    { id: "semantic", name: "Derived lengths", what: "The four corner levels, each a line in F: nested, control, surface, dialog.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
  guidance: [
    { tokens: ["--control-radius"], layer: "semantic", kind: "length", scales: "F",
      what: "The corner of a control: F − 6, capped at a pill.",
      use: "A button's, an input's and a select's corner." },
    { tokens: ["--nested-radius"], layer: "semantic", kind: "length", scales: "fixed",
      what: "The corner one level in: the control radius less M, 3px at every size.",
      use: "A part inside a control and an item inside a popup: an option, a menu item, a badge, a kbd, a small button, and the row of a check box, a radio or a switch (its mark reads `--mark-radius-sm`, `-md` or `-lg`)." },
    { tokens: ["--surface-radius"], layer: "semantic", kind: "length", scales: "F",
      what: "The corner one level out: half the control height, H / 2 (7, 15, 31px at 10, 14, 22px).",
      use: "A card, a popover, a hover card, an alert, a toast." },
    { tokens: ["--dialog-radius"], layer: "semantic", kind: "length", scales: "F",
      what: "The corner two levels out: a surface's plus M (8, 20, 44px at 10, 14, 22px).",
      use: "A dialog, and a card shown as one." },
    { tokens: ["--radius-slope", "--corner-factor"], layer: "primitive", kind: "factor", scales: "none",
      what: "The control radius's slope in F, and the corner step a dialog adds to a surface's, as a multiple of M: inputs, each with its reason in its note.",
      use: "Change one only to retune every corner, in `radius.css` and this manifest together. No stylesheet outside this group reads them." },
    { tokens: ["--corner-style"], layer: "primitive", kind: "keyword", scales: "none",
      what: "The corner shape of a button and the text controls (input, number, textarea, select, combo box, date picker): round, or squircle (D87). A keyword the controls read as it is, since it scales with nothing.",
      use: "Set `--corner-style: squircle` on the root, a scope or in a theme. An engine without `corner-shape` draws round corners. The radius stays the same, so a squircle corner reads a little tighter." },
    { tokens: ["--radius-offset"], layer: "primitive", kind: "length", scales: "fixed",
      what: "The fixed part of the control radius, slope × F + offset: an input.",
      use: "Read only by `--control-radius`." },
  ],
});
