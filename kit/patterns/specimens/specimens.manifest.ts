import { definePattern } from '../../manifest.ts';

/** <div class="specimens">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "specimens",
  summary: "Exhibits on the columns of the box they are in, counted as ten: three, three and four columns wide, touching, in rows of three. Each specimen is padded one surface padding above and below and --page-inset at each inline side. A row of them sits under one rule, from its first figure to its last. A specimen wider than its span takes a row to itself (the script). A specimen may start with a mono caption that sits outside the specimen's own scope.",
  use: "For live exhibits of a component on a sheet's columns, three to a row, at several text sizes, each with an optional caption.",
  status: "experimental",
  element: "div",
  selector: "div.specimens",
  css: "specimens.css",
  script: "kit/core/specimens.js",
  exports: [
    { name: "fitSpecimens", signature: "fitSpecimens(options?: {}, scope?: { root?: ParentNode }): { stop: () => void, settled: Promise<void> }", what: "Measures every div.specimens under root, now and as they change, and marks the figures: data-whole on one whose exhibit is wider than its span (it takes the whole line), data-joined on one with another after it in its row (the figures touch, so a row's rule is whole), data-first-row on those of the first row (no rule). Returns { stop, settled }: stop() ends it (twice is safe), settled resolves after the first fit." },
  ],
  children: [
    { part: "specimen", by: "author", what: "Many, direct children. Each holds an optional caption first, then the exhibit, which sets its own scope (a font size) inside." },
    { part: "caption", by: "author", what: "Inside a specimen, first: a figcaption or an element marked data-part=\"caption\". Mono, muted, label size." },
  ],
  tokens: ["--control-border", "--levels-field-gap", "--page-inset", "--layout-sidebar-width", "--levels-surface-padding", "--type-label"],
  colors: ["--color-line", "--color-muted"],
  properties: [
    { name: "--pattern-specimens-inset", default: "var(--page-inset, 0.4375em)", note: "What a specimen pads itself by at each inline side, where it is not under a focus ring's reach (2px outline and 2px offset, the kit's ring; M is under it at 10px text, 1px): M, so its caption and exhibit start one inset inside the figure's column line." },
    { name: "--pattern-specimens-columns", default: "10", note: "The columns the box counts itself as: the ten of a sheet's body. The specimens span 3, 3 and 4 of them. A count, not a length." },
    { name: "--pattern-specimens-figure-min", default: "var(--layout-sidebar-width, 17em)", note: "The least a specimen of three columns may be wide; under it every specimen takes the whole line. An input, named here once." },
    { name: "--pattern-specimens-padding", default: "var(--levels-surface-padding, 1.5em)" },
    { name: "--pattern-specimens-row-gap", default: "var(--levels-field-gap, 0.4375em)" },
    { name: "--pattern-specimens-rule-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-specimens-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-specimens-caption-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-specimens-caption-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-specimens-caption-font-size", default: "var(--type-label, 0.875em)" },
  ],
  a11y: { role: null, name: "A div has no role: give a specimen a figure role or a name when it needs one.", keys: [] },
  example: "<div class=\"specimens\"><figure data-part=\"specimen\"><figcaption>10px</figcaption><div class=\"scope\" style=\"font-size:10px\"><span class=\"tag\">ui-button</span></div></figure><figure data-part=\"specimen\"><figcaption>14px</figcaption><div class=\"scope\" style=\"font-size:14px\"><span class=\"tag\">ui-button</span></div></figure></div>",
  notes: [
    "The padding all round keeps a control flush in a specimen inside the figure for its focus ring; it needs room for a ring (2px and a 2px offset), which the surface padding gives at every size.",
    "The rule of a row is weight 3 of the sheet's rules (the line colour): each figure draws it from its own start to its end; figures touch, so the row draws one line from the first figure's column line to the last figure's span end. The first row draws none: the rule above it is there, and two rules close together read as a double line. Without the script (kit/core/specimens.js) every figure draws its own rule.",
    "In a sheet's part folded under its label the box is twelve columns, and a figure is four of them, three to a row (while four columns are at least --pattern-specimens-figure-min, else the whole line): the rule is in this stylesheet, under the sheet's container (sheet-part) and the same width as the fold, so a specimens row outside a sheet is unchanged.",
    "The columns are a share of the box: a column is a tenth of the box's width; a specimen is 3, 3 or 4 columns (nth-child 3n is the four). Not rounded. With three columns under --pattern-specimens-figure-min every specimen is the whole line, the same clamp technique the sheet folds with.",
    "A specimen takes the whole line, ten columns, when it is marked data-wide (the author's) or data-whole (the script's, for an exhibit wider than its three or four columns: a 22px calendar). The figure does not scroll or clip: an exhibit wider than even the whole line overflows visibly, and the part's body, which scrolls inside itself, takes it.",
    "The caption's lengths are not set on it, its font size is: the gap under it is the specimen's own.",
  ],
  decisions: {
    "exports.fitSpecimens": ["D180"],
  },
});
