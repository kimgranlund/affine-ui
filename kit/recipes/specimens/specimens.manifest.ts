import { defineRecipe } from '../../manifest.ts';

/** <div class="specimens">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "specimens",
  summary: "Exhibits on the columns of the box they are in, counted as ten: three, three and four columns wide, a gutter between, in rows of three. Each specimen is padded one surface padding under a rule as wide as its columns, scrolls sideways inside itself, and may start with a mono caption that sits outside the specimen's own scope.",
  element: "div",
  selector: "div.specimens",
  css: "specimens.css",
  script: null,
  exports: [],
  children: [
    { part: "specimen", by: "author", what: "Many, direct children. Each holds an optional caption first, then the exhibit, which sets its own scope (a font size) inside." },
    { part: "caption", by: "author", what: "Inside a specimen, first: a figcaption or an element marked data-part=\"caption\". Mono, muted, label size." },
  ],
  tokens: ["--border", "--field-gap", "--grid-gutter", "--shell-sidebar-width", "--surface-padding", "--text-label"],
  colors: ["--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-specimens-gutter", default: "var(--grid-gutter, 0.875em)", note: "Between two specimens in a row: 2M, the grid's gutter." },
    { name: "--recipe-specimens-columns", default: "10", note: "The columns the box counts itself as: the ten of a sheet's body. The specimens span 3, 3 and 4 of them. A count, not a length." },
    { name: "--recipe-specimens-figure-min", default: "var(--shell-sidebar-width, 17em)", note: "The least a specimen of three columns may be wide; under it every specimen takes the whole line. An input, named here once." },
    { name: "--recipe-specimens-padding", default: "var(--surface-padding, 1.5em)" },
    { name: "--recipe-specimens-row-gap", default: "var(--field-gap, 0.4375em)" },
    { name: "--recipe-specimens-rule-width", default: "var(--border, 1px)" },
    { name: "--recipe-specimens-rule-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-specimens-caption-fg", default: "var(--color-muted, dimgray)" },
    { name: "--recipe-specimens-caption-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--recipe-specimens-caption-font-size", default: "var(--text-label, 0.875em)" },
  ],
  a11y: { role: null, name: "A div has no role: give a specimen a figure role or a name when it needs one.", keys: [] },
  example: "<div class=\"specimens\"><figure data-part=\"specimen\"><figcaption>10px</figcaption><div class=\"scope\" style=\"font-size:10px\"><span class=\"tag\">ui-button</span></div></figure><figure data-part=\"specimen\"><figcaption>14px</figcaption><div class=\"scope\" style=\"font-size:14px\"><span class=\"tag\">ui-button</span></div></figure></div>",
  notes: [
    "The padding all round keeps a control flush in a specimen from having its focus ring cut by the scroll box; it needs room for a ring (2px and a 2px offset), which the surface padding gives at every size.",
    "The rule is above each specimen, so a row has a rule over every exhibit, each as wide as its columns with the gutter open between; the rows touch.",
    "The columns are a share of the box: a column is the box's width less nine gutters, over ten; a specimen is 3, 3 or 4 columns and the gutters inside them (nth-child 3n is the four). Not rounded. With three columns under --recipe-specimens-figure-min every specimen is the whole line, the same clamp technique the sheet folds with.",
    "A specimen marked data-wide takes the whole line, ten columns: for an exhibit that does not fit its three or four, as a 22px calendar does. The site lists which in site/copy.mjs, and check holds that no other specimen scrolls its box.",
    "The caption's lengths are not set on it, its font size is: the gap under it is the specimen's own.",
  ],
});
