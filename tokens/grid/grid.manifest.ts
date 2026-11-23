import { defineTokens } from '../manifest.ts';

/** Grid. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "grid",
  title: "Grid",
  summary: "The page's twelve columns: how many, the gutter (2M) and the inset (M) that what is placed on them pads itself by. The columns have no gap. A column's width is a share of the page's width, not a token.",
  files: ["grid.css"],
  constants: [
    { name: "--grid-columns", default: "12", note: "the number of columns: the user's input of 2026-11-23 (a label of 2, a body of 10, parts of 2, 3, 4, 6 or 12)" },
    { name: "--grid-gutter-factor", default: "2", note: "x M: the gutter between two columns, 2M, so it keeps M's floor" },
  ],
  derived: [
    { name: "--grid-gutter", formula: "calc(var(--grid-gutter-factor) * var(--margin))", line: "2F - 18", note: "2M; at 10px text M is held at the border by its floor, so the gutter is 2" },
    { name: "--grid-inset", formula: "calc(var(--grid-gutter) / 2)", line: "F - 9", note: "M, half a gutter: what a thing placed on the grid pads itself by on each inline side, so two neighbours' insets make one gutter" },
    { name: "--grid-margin-regular", formula: "var(--slot)", line: "2F - 8", note: "S: the page's edge padding where a sheet's label sits beside its body. A pick of the orchestrator's, reduced at the user's word of 2026-11-23 (\"reduce page padding\"); no tier multiplies it, so Content and Brand scale the space inside a sheet, not the page's edge" },
    { name: "--grid-margin-compact", formula: "max(var(--grid-gutter), calc(var(--slot) / 2))", line: "2F - 18, floored at F - 4", note: "the edge padding below that width: one gutter, 2M. The floor is a pick: at 10px text the gutter is 2px (M's floor), under a 2px focus ring's reach, so it holds at half a slot (6px); the two meet at 14px text (10px). No tier multiplies it" },
  ],
  rules: [
    "The page's edge padding is a function of the width in two steps, --grid-margin-regular from the width where a sheet's label folds above its body (72 text sizes, one container query on the page and one on the sheet part, the same literal) and --grid-margin-compact below it; a tier never multiplies either",
    "The gutter and the inset are lines in F with whole coefficients, so they are whole at every whole F",
    "A column is one twelfth of the sheet's width, a share of the width the page has: the one length of a page that is not a line in F, by the user's decision of 2026-11-23 (\"column widths should be relative to viewport width\"). It is not rounded and is no token",
    "The grid has no gap: columns touch. What is placed on it (a label, a body's content, a table cell, a figure) pads itself by --grid-inset on each inline side, so its text starts one inset inside a column line (decision of 2026-11-23, \"switch to gutterless columns with token padding\")",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The column count and the gutter factor: inputs.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The gutter between two columns, a line in F. A column's width is a share of the page's width and is no token.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A pattern's own properties, whose defaults read a token here. Described here only; each is in its pattern's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
});
