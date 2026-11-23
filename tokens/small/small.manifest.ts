import { defineTokens } from '../manifest.ts';

/** Small controls. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "small",
  title: "Small controls",
  summary: "Marks (checkbox, radio, switch) and a control nested in another control's slot.",
  files: ["small.css"],
  constants: [
    { name: "--mark-corner", default: "0.25", note: "checkbox corner as a share of the mark" },
    { name: "--range-thumb-share", default: "0.5", note: "a range's handle is this share of the mark of its size (the user's rule N)" },
    { name: "--range-track-cut", default: "8px", note: "a range's track is what is left of the mark after this, over the parts below (rule N)" },
    { name: "--range-track-parts", default: "3", note: "the range's track is a third of the mark, less its cut (the user's rule N, D35)" },
  ],
  derived: [
    { name: "--mark-sm", formula: "var(--icon-sm)", line: "F", note: "a mark is an icon's drawing: sm, md and the default are the icon sizes" },
    { name: "--mark-md", formula: "var(--icon-md)", line: "1.5F - 4", note: "a half pixel at an odd text size" },
    { name: "--mark", formula: "var(--icon-lg)", line: "2F - 8", note: "the default mark, size lg: the slot, the icon wrapper" },
    { name: "--mark-radius-sm", formula: "calc(var(--mark-corner) * var(--mark-sm))", line: "0.25F" },
    { name: "--mark-radius-md", formula: "calc(var(--mark-corner) * var(--mark-md))", line: "0.375F - 1" },
    { name: "--mark-radius", formula: "calc(var(--mark-corner) * var(--mark))", line: "0.5F - 2" },
    { name: "--switch-width-sm", formula: "calc(2 * var(--mark-sm) - 4 * var(--border))", line: "2F - 4" },
    { name: "--switch-width-md", formula: "calc(2 * var(--mark-md) - 4 * var(--border))", line: "3F - 12" },
    { name: "--switch-width", formula: "calc(2 * var(--mark) - 4 * var(--border))", line: "4F - 20" },
    { name: "--switch-thumb-sm", formula: "calc(var(--mark-sm) - 4 * var(--border))", line: "F - 4" },
    { name: "--switch-thumb-md", formula: "calc(var(--mark-md) - 4 * var(--border))", line: "1.5F - 8" },
    { name: "--switch-thumb", formula: "calc(var(--mark) - 4 * var(--border))", line: "2F - 12" },
    { name: "--range-thumb-sm", formula: "calc(var(--range-thumb-share) * var(--mark-sm))", line: "0.5F", note: "a range's handle at size sm: half the mark" },
    { name: "--range-thumb-md", formula: "calc(var(--range-thumb-share) * var(--mark-md))", line: "0.75F - 2", note: "whole where F is a multiple of 4, a half pixel at the other even sizes, a quarter at an odd one" },
    { name: "--range-thumb", formula: "calc(var(--range-thumb-share) * var(--mark))", line: "F - 4", note: "the default handle, size lg" },
    { name: "--range-track-sm", formula: "max(calc((var(--mark-sm) - var(--range-track-cut)) / var(--range-track-parts)), var(--border))", line: "(F - 8) / 3", note: "never under one border: the floor acts under 11px text" },
    { name: "--range-track-md", formula: "max(calc((var(--mark-md) - var(--range-track-cut)) / var(--range-track-parts)), var(--border))", line: "0.5F - 4", note: "never under one border: it is one at 10px text" },
    { name: "--range-track", formula: "max(calc((var(--mark) - var(--range-track-cut)) / var(--range-track-parts)), var(--border))", line: "(2F - 16) / 3", note: "the default track: whole only where F - 8 is a multiple of 3 (11, 14, 17, 20px)" },
    { name: "--range-thumb-width", formula: "max(var(--inset), 2 * var(--border))", line: "F - 10", note: "the inset, one width at every size, never under two borders: at 10px text the inset is 0, so it is 2" },
    { name: "--nested-height", formula: "var(--slot)", line: "2F - 8" },
  ],
  rules: [
    "A mark never outgrows the slot, from 10px to 22px: sm is F, md is between F and S, and the default, lg, is S, equal to it (the icon sizes, control group)",
    "A range's handle is half the mark of its size and as wide as the inset (at least two borders); its track is (mark - 8px) / 3, at least one border",
    "A nested control is one slot tall and sits one margin from the top, side and bottom of its host",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The mark corner share and the range's rule N: inputs.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The marks of a check box, a radio and a switch, the range's handle and track, at sm, md and the default, and the nested control height.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
});
