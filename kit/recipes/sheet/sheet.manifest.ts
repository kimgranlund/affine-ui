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
    { part: "head", by: "author", what: "Optional, first: the sheet's title and a lede. Full width, padded above and below. Mark a line of lede text inside it data-part=\"summary\" for the muted colour." },
    { part: "summary", by: "author", what: "Inside the head: a line of lede text, in the muted colour. A summary in a body is not coloured." },
    { part: "part", by: "author", what: "Many, direct children of the sheet. Each holds a label and a body, in that order. Mark one data-wide when its body is a table of many columns: the label column and the fold stay, and the body runs to the end of the sheet instead of stopping at one measure." },
    { part: "label", by: "author", what: "Inside a part, first: the part's name. One label column wide beside the body, the whole line above it." },
    { part: "body", by: "author", what: "Inside a part, after the label: the content. At most one measure wide; what is wider (a table, a code sample) scrolls sideways inside it." },
  ],
  tokens: ["--border", "--control-height", "--page-margin", "--shell-measure", "--surface-padding", "--text-body"],
  colors: ["--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-sheet-label-column", default: "calc(4 * var(--control-height, 2.375em))", note: "4H: the width of the label beside the body." },
    { name: "--recipe-sheet-gutter", default: "var(--page-margin, 2.375em)", note: "Between the label and the body; at the Product tier one H." },
    { name: "--recipe-sheet-measure", default: "var(--shell-measure, 44em)", note: "The most a body is wide: 44F." },
    { name: "--recipe-sheet-fold", default: "calc(var(--_recipe-sheet-label-column) + var(--_recipe-sheet-gutter) + var(--_recipe-sheet-measure))", note: "The label sits above the body while the part is less than this plus 1px wide. A value under label + gutter + measure does not lower the fold: the row still wraps at that sum, and the label above is then one label column wide. Reads the three private names above, so it follows them." },
    { name: "--recipe-sheet-label-font-size", default: "var(--text-body, 1em)", note: "The label's text size. It is the text size of the part, so the sheet's lengths in em resolve the same on every element of it; a label that a page gives its own size (a role class) scales them." },
    { name: "--recipe-sheet-part-padding", default: "var(--surface-padding, 1.5em)", note: "Above and below a part and the head, and between a folded label and its body." },
    { name: "--recipe-sheet-rule-width", default: "var(--border, 1px)" },
    { name: "--recipe-sheet-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-sheet-summary-fg", default: "var(--color-muted, dimgray)", note: "Text marked data-part=\"summary\" inside the head." },
  ],
  a11y: { role: null, name: "An article has no name of its own: give it aria-label or aria-labelledby on the head's heading.", keys: [] },
  example: "<article class=\"sheet\" aria-label=\"Example\"><div data-part=\"head\"><h2>Select</h2><p data-part=\"summary\">Pick one of a list.</p></div><section data-part=\"part\"><h3 data-part=\"label\">Use</h3><div data-part=\"body\"><p>Use it for a list of more than five.</p></div></section><section data-part=\"part\"><h3 data-part=\"label\">Settings</h3><div data-part=\"body\"><p>Two settings.</p></div></section></article>",
  notes: [
    "The rule between parts is the whole structure: no box, no shadow. The first child has no rule above it; every later child has one.",
    "The fold is exclusive: a part exactly as wide as the fold already has its label above, and so has one less than a pixel wider. From one pixel wider the label is beside.",
    "The fold compares the part's own width, so a sheet inside a narrow region folds at the region's width, not the viewport's.",
    "A hidden sheet, part, label or body takes no space.",
    "The body bleeds out by one part padding above and below and one gutter at its start, and pads itself by the same, so it scrolls without cutting a focus ring; its box is that much larger than its content, and its end side does not bleed.",
    "The sheet sets no width and no inline padding: the page or the shell gives it its width and its margin.",
    "Prose stays in one measure; a part marked data-wide (an index of many columns) uses the whole sheet beside its label, and still scrolls inside its body when the table is wider than that.",
  ],
});
