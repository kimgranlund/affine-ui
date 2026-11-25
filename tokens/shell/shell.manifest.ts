import { defineTokens } from '../manifest.ts';

/** Shell. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "shell",
  title: "Shell",
  summary: "The lengths of the App Shell: sidebar, collapsed rail, header, content measure and the width at which the sidebar docks; and the steps of a popup's width.",
  files: ["shell.css"],
  constants: [
    { name: "--shell-sidebar-slope", default: "16", note: "the sidebar is 16F + 16 wide: sixteen text sizes and one fixed offset (confirmed by the user, 2026-11-23, D33)" },
    { name: "--shell-sidebar-offset", default: "16px", note: "sidebar width = slope * F + offset" },
    { name: "--shell-measure-factor", default: "44", note: "x F: the width of a column of text, about 44 characters wide" },
    { name: "--popup-step-count", default: "12", note: "the widest step of a popup's width, in control heights: a menu or list of about 30 characters at the body size (an input, picked in L-042, not confirmed)" },
  ],
  derived: [
    { name: "--shell-sidebar-width", formula: "calc(var(--shell-sidebar-slope) * var(--F) + var(--shell-sidebar-offset))", line: "16F + 16" },
    { name: "--shell-rail-width", formula: "calc(var(--control-height) + 2 * var(--slot))", line: "8F - 42", note: "a control and a slot of room each side" },
    { name: "--shell-header-height", formula: "calc(var(--control-height) + var(--slot))", line: "6F - 34" },
    { name: "--shell-measure", formula: "calc(var(--shell-measure-factor) * var(--F))", line: "44F" },
    { name: "--popup-step", formula: "var(--control-height)", line: "4F - 26", note: "a popup that lists items grows in whole steps of this, from its opener's width (D59)" },
    { name: "--popup-cap", formula: "calc(var(--popup-step-count) * var(--popup-step))", line: "48F - 312", note: "the widest step; an item longer than it is cut with an ellipsis (D67). The viewport less two page margins still caps it" },
    { name: "--shell-dock-width", formula: "calc(var(--shell-sidebar-width) + var(--shell-measure) + 2 * var(--page-margin))", line: "68F - 36", note: "the page width at which the sidebar docks beside the content; the line holds at the product tier, and the margin grows with the tier" },
  ],
  rules: [
    "Every shell length is a line in F with whole coefficients, so it is whole at every whole F",
    "The dock width is the sidebar, the measure and two page margins; it has no constants of its own",
    "A popup's width is a whole number of --popup-step, at least its opener's and at most --popup-cap",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The sidebar slope and offset, the measure factor and the popup step count: inputs.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The App Shell's lengths (D33) and the popup width steps (D59), each a line in F.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
});
