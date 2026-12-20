import { definePattern } from '../../manifest.ts';

/** <hr class="separator">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "separator",
  summary: "A rule in the line colour at the border width. With aria-orientation=\"vertical\" it stands upright and takes the height of its row.",
  use: "For a rule between groups of content, or of controls in a toolbar, that are not sections of their own.",
  status: "experimental",
  element: "hr",
  selector: "hr.separator",
  css: "separator.css",
  script: null,
  exports: [],
  children: [],
  tokens: ["--control-border"],
  colors: ["--color-line"],
  properties: [
    { name: "--pattern-separator-width", default: "var(--control-border, 1px)", note: "The rule's thickness, horizontal or vertical." },
    { name: "--pattern-separator-color", default: "var(--color-line, gainsboro)" },
  ],
  a11y: { role: "separator", name: "None: a separator has no name.", keys: [] },
  example: "<hr class=\"separator\">",
  notes: [
    "A vertical one needs a flex or grid row to stretch in (align-self: stretch); alone it has no height.",
    "A horizontal one is as wide as its column, one that centres its items included. Under forced colours it takes the text's colour.",
  ],
});
