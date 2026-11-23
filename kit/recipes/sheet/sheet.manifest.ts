import { defineRecipe } from '../../manifest.ts';

/** <article class="sheet">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "sheet",
  summary: "A page drawn as a ruled sheet: a head, then parts, each a label column beside a body that is at most one measure wide, one rule between neighbours. A part folds to label above body at a width of label + gutter + measure, with no media query.",
  element: "article",
  selector: "article.sheet",
  css: "sheet.css",
  script: null,
  exports: [],
  children: [
    { part: "head", by: "author", what: "Optional, first: the sheet's title and a lede. Full width, padded above and below. Mark a line of lede text data-part=\"summary\" for the muted colour." },
    { part: "part", by: "author", what: "Many, direct children of the sheet. Each holds a label and a body, in that order." },
    { part: "label", by: "author", what: "Inside a part, first: the part's name. One label column wide beside the body, the whole line above it." },
    { part: "body", by: "author", what: "Inside a part, after the label: the content. At most one measure wide; what is wider (a table, a code sample) scrolls sideways inside it." },
  ],
  tokens: ["--border", "--control-height", "--page-margin", "--shell-measure", "--surface-padding"],
  colors: ["--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-sheet-label-column", default: "calc(4 * var(--control-height, 2.375em))", note: "4H: the width of the label beside the body." },
    { name: "--recipe-sheet-gutter", default: "var(--page-margin, 2.375em)", note: "Between the label and the body; at the Product tier one H." },
    { name: "--recipe-sheet-measure", default: "var(--shell-measure, 44em)", note: "The most a body is wide: 44F." },
    { name: "--recipe-sheet-fold", default: "calc(var(--_recipe-sheet-label-column) + var(--_recipe-sheet-gutter) + var(--_recipe-sheet-measure))", note: "The part's width at or below which the label sits above the body. Reads the three private names above, so it follows them." },
    { name: "--recipe-sheet-part-padding", default: "var(--surface-padding, 1.5em)", note: "Above and below a part and the head, and between a folded label and its body." },
    { name: "--recipe-sheet-rule-width", default: "var(--border, 1px)" },
    { name: "--recipe-sheet-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-sheet-summary-fg", default: "var(--color-muted, dimgray)", note: "Text marked data-part=\"summary\" anywhere in the sheet." },
  ],
  a11y: { role: null, name: "An article has no name of its own: give it aria-label or aria-labelledby on the head's heading.", keys: [] },
  example: "<article class=\"sheet\" aria-label=\"Example\"><div data-part=\"head\"><h2>Select</h2><p data-part=\"summary\">Pick one of a list.</p></div><section data-part=\"part\"><h3 data-part=\"label\">Use</h3><div data-part=\"body\"><p>Use it for a list of more than five.</p></div></section><section data-part=\"part\"><h3 data-part=\"label\">Settings</h3><div data-part=\"body\"><p>Two settings.</p></div></section></article>",
  notes: [
    "The rule between parts is the whole structure: no box, no shadow. The first child has no rule above it; every later child has one.",
    "The fold is exclusive: a part exactly as wide as the fold already has its label above. One pixel wider and the label is beside.",
    "The fold compares the part's own width, so a sheet inside a narrow region folds at the region's width, not the viewport's.",
    "The sheet sets no width and no inline padding: the page or the shell gives it its width and its margin.",
  ],
});
