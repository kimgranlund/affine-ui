import { defineTokens } from '../manifest.ts';

/** Popup. Authoring and consuming rules: ../CONTEXT.md */
export default defineTokens({
  id: "popup",
  title: "Popup",
  summary: "The steps of a popup's width: a step of one control height, a count of steps and the widest, the cap.",
  files: ["popup.css"],
  constants: [
    { name: "--popup-step-count", default: "12", note: "the widest step of a popup's width, in control heights: a menu or list of about 30 characters at the body size (an input)" },
  ],
  derived: [
    { name: "--popup-step", formula: "var(--control-height)", line: "4F - 26", note: "a popup that lists items grows in whole steps of this, from its opener's width" },
    { name: "--popup-cap", formula: "calc(var(--popup-step-count) * var(--popup-step))", line: "48F - 312", note: "the widest step; an item longer than it is cut with an ellipsis. The viewport less two page margins still caps it" },
  ],
  rules: [
    "A popup's width is a whole number of --popup-step, at least its opener's and at most --popup-cap",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The popup step count: an input.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The popup width steps, each a line in F.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties, whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
  guidance: [
    { tokens: ["--popup-step-count"], layer: "primitive", kind: "factor", scales: "none",
      what: "The count of steps in the popup cap: an input, with its reason in its note.",
      use: "Change it only to retune the cap, in `popup.css` and this manifest together. No stylesheet outside this group reads it." },
    { tokens: ["--popup-step"], layer: "semantic", kind: "length", scales: "F",
      what: "The step a list popup's width grows by: H, 4F − 26.",
      use: "A menu, a select's or a combo box's list and a popover are at least their opener's width and grow in whole steps of this up to `--popup-cap`, measured once at each open." },
    { tokens: ["--popup-cap"], layer: "semantic", kind: "length", scales: "F",
      what: "The widest a list popup grows: the step count × the step, 48F − 312.",
      use: "Past it an option or a menu item ends in an ellipsis, its name whole; the viewport less two page margins caps a popup as well." },
  ],
  decisions: {
    "constants.--popup-step-count": ["L-042: picked, not confirmed"],
    "derived.--popup-step": ["D59"],
    "derived.--popup-cap": ["D67"],
    "layers.Derived lengths": ["D59"],
    "layers.Component properties": ["D25"],
    "guidance.--popup-step": ["D59"],
    "guidance.--popup-cap": ["D67"],
  },
});
