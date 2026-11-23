import { defineRecipe } from '../../manifest.ts';

/** <hr class="separator">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "separator",
  summary: "A rule in the line colour at the border width. With aria-orientation=\"vertical\" it stands upright and takes the height of its row.",
  element: "hr",
  selector: "hr.separator",
  css: "separator.css",
  script: null,
  exports: [],
  children: [],
  tokens: ["--border"],
  colors: ["--color-line"],
  properties: [
    { name: "--recipe-separator-width", default: "var(--border, 1px)", note: "The rule's thickness, horizontal or vertical." },
    { name: "--recipe-separator-color", default: "var(--color-line, gainsboro)" },
  ],
  a11y: { role: "separator", name: "None: a separator has no name.", keys: [] },
  example: "<hr class=\"separator\">",
  notes: [
    "A vertical one needs a flex or grid row to stretch in (align-self: stretch); alone it has no height.",
  ],
});
