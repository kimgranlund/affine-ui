import { defineTokens } from '../manifest.ts';

/** Grid. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "grid",
  title: "Grid",
  summary: "The page's twelve columns: how many, and the gutter between two of them. A column's width is a share of the page's width, not a token.",
  files: ["grid.css"],
  constants: [
    { name: "--grid-columns", default: "12", note: "the number of columns: the user's input of 2026-11-23 (a label of 2, a body of 10, parts of 2, 3, 4, 6 or 12)" },
    { name: "--grid-gutter-factor", default: "2", note: "x M: the gutter between two columns, 2M, so it keeps M's floor" },
  ],
  derived: [
    { name: "--grid-gutter", formula: "calc(var(--grid-gutter-factor) * var(--margin))", line: "2F - 18", note: "2M; at 10px text M is held at the border by its floor, so the gutter is 2" },
  ],
  rules: [
    "The gutter is a line in F with whole coefficients, so it is whole at every whole F",
    "A column is (the page's width - 11 gutters) / 12, a share of the width the page has: the one length of a page that is not a line in F, by the user's decision of 2026-11-23 (\"column widths should be relative to viewport width\"). It is not rounded and is no token",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The column count and the gutter factor: inputs.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The gutter between two columns, a line in F. A column's width is a share of the page's width and is no token.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A recipe's own properties, whose defaults read a token here. Described here only; each is in its recipe's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
});
