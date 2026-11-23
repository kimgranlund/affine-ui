import { defineRecipe } from '../../manifest.ts';

/** <article class="sheet">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "sheet",
  summary: "A page drawn as a ruled sheet on twelve fluid columns (tokens/grid): a head, then parts, each a label of two columns beside a body of ten, one rule between neighbours. A part folds to label above body when its label would be narrower than 12F, with no media query.",
  element: "article",
  selector: "article.sheet",
  css: "sheet.css",
  script: null,
  exports: [],
  children: [
    { part: "head", by: "author", what: "Optional, first: the sheet's title and a lede, full width. It may be laid as a part instead: a label first (the sheet's number) and a body after it (the name, the lede), on the same two and ten columns. Mark a line of lede text inside it data-part=\"summary\" for the muted colour." },
    { part: "summary", by: "author", what: "Inside the head: a line of lede text, in the muted colour. A summary in a body is not coloured." },
    { part: "part", by: "author", what: "Many, direct children of the sheet. Each holds a label and a body, in that order." },
    { part: "label", by: "author", what: "Inside a part (or a head laid as one), first: the part's name. Two columns wide beside the body, the whole line above it." },
    { part: "body", by: "author", what: "Inside a part, after the label: the content, ten columns wide. What is wider (a code sample, a table whose columns cannot wrap) scrolls sideways inside it. Prose in it keeps to one measure and a table directly in it is as wide as its content, at most the body." },
  ],
  tokens: ["--border", "--F", "--grid-columns", "--grid-gutter", "--line-body", "--shell-measure", "--surface-padding", "--text-body"],
  colors: ["--color-ink", "--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-sheet-columns", default: "var(--grid-columns, 12)", note: "The number of columns of the page." },
    { name: "--recipe-sheet-gutter", default: "var(--grid-gutter, 0.875em)", note: "Between two columns, so between the label and the body: 2M." },
    { name: "--recipe-sheet-label-span", default: "2", note: "The columns of the label; the body has the rest. A count, not a length." },
    { name: "--recipe-sheet-label-min", default: "calc(12 * var(--F, 1em))", note: "The least a label may be wide: 12F holds the longest label of the site, ACCESSIBILITY, and the count beside it. A label that would be narrower folds above its body, so the fold is the width at which two columns and a gutter are this wide. An input, named here once." },
    { name: "--recipe-sheet-measure", default: "var(--shell-measure, 44em)", note: "The most a paragraph or a list in a body is wide: 44F." },
    { name: "--recipe-sheet-label-font-size", default: "var(--text-body, 1em)", note: "The label's text size. It is the text size of the part, so the sheet's lengths in em resolve the same on every element of it; a label that a page gives its own size (a role class) scales them." },
    { name: "--recipe-sheet-part-padding", default: "var(--surface-padding, 1.5em)", note: "Above and below a part and the head, and between a folded label and its body." },
    { name: "--recipe-sheet-rule-width", default: "var(--border, 1px)" },
    { name: "--recipe-sheet-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-sheet-head-rule-color", default: "var(--color-ink, black)", note: "The rule under the head: ink, where the rules between parts are the line colour." },
    { name: "--recipe-sheet-label-line-height", default: "var(--line-body, 1.5em)", note: "A label sits on its body's first line: it takes the body's line." },
    { name: "--recipe-sheet-summary-fg", default: "var(--color-muted, dimgray)", note: "Text marked data-part=\"summary\" inside the head." },
  ],
  a11y: { role: null, name: "An article has no name of its own: give it aria-label or aria-labelledby on the head's heading.", keys: [] },
  example: "<article class=\"sheet\" aria-label=\"Example\"><div data-part=\"head\"><h2>Select</h2><p data-part=\"summary\">Pick one of a list.</p></div><section data-part=\"part\"><h3 data-part=\"label\">Use</h3><div data-part=\"body\"><p>Use it for a list of more than five.</p></div></section><section data-part=\"part\"><h3 data-part=\"label\">Settings</h3><div data-part=\"body\"><p>Two settings.</p></div></section></article>",
  examples: [
    { title: "A head with a label", markup: "<article class=\"sheet\" aria-label=\"Example\"><header data-part=\"head\"><p data-part=\"label\">SHEET C-07</p><div data-part=\"body\"><h2>Select</h2><p data-part=\"summary\">Pick one of a list.</p></div></header><section data-part=\"part\"><h3 data-part=\"label\">Use</h3><div data-part=\"body\"><p>Use it for a list of more than five.</p></div></section></article>" },
  ],
  notes: [
    "A column is the part's width less eleven gutters, over twelve: a share of the width the sheet has, so at 2000px the columns are wide. It is not rounded; a whole-pixel line holds for the gutter only.",
    "The fold is the part width at which two columns and a gutter are --recipe-sheet-label-min wide (82F - 90 at the defaults). Below it the label and the body are whole lines, not columns; at it and above, beside.",
    "The fold compares the part's own width, so a sheet inside a narrow region folds at the region's width, not the viewport's.",
    "The rule between parts is the whole structure: no box, no shadow. The first child has no rule above it; every later child has one.",
    "A hidden sheet, part, label or body takes no space.",
    "The body bleeds out by one part padding above and below and at its start, and pads itself by the same, so it scrolls without cutting a focus ring; its box is that much larger than its content, and its end side does not bleed.",
    "The sheet sets no width and no inline padding: the page or the shell gives it its margin. Every body is the ten columns; there is no wide variant.",
  ],
});
