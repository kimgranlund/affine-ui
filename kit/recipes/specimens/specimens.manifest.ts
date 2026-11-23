import { defineRecipe } from '../../manifest.ts';

/** <div class="specimens">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "specimens",
  summary: "Exhibits side by side, wrapping a page margin apart. Each specimen is padded one surface padding under a rule, scrolls sideways inside itself, and may start with a mono caption that sits outside the specimen's own scope.",
  element: "div",
  selector: "div.specimens",
  css: "specimens.css",
  script: null,
  exports: [],
  children: [
    { part: "specimen", by: "author", what: "Many, direct children. Each holds an optional caption first, then the exhibit, which sets its own scope (a font size) inside." },
    { part: "caption", by: "author", what: "Inside a specimen, first: a figcaption or an element marked data-part=\"caption\". Mono, muted, label size." },
  ],
  tokens: ["--border", "--field-gap", "--page-margin", "--surface-padding", "--text-label"],
  colors: ["--color-line", "--color-muted"],
  properties: [
    { name: "--recipe-specimens-gap", default: "var(--page-margin, 2.375em)" },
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
    "The rule is above each specimen, so a wrapped row has a rule over every exhibit; a rule between neighbours in a row would show at the start of every wrapped row.",
    "The caption's lengths are not set on it, its font size is: the gap under it is the specimen's own.",
  ],
});
