import { defineRecipe } from '../../manifest.ts';

/** <div class="empty">. Authoring and consuming rules: ../CLAUDE.md */
export default defineRecipe({
  id: "empty",
  summary: "What a list or a page shows when it has nothing yet: a dashed box, centred, with a heading, a line of help and the way to fill it.",
  element: "div",
  selector: "div.empty",
  css: "empty.css",
  script: null,
  exports: [],
  children: [
    { part: "media", by: "author", what: "An icon marked data-part=\"media\", first. Optional." },
    { part: "heading", by: "author", what: "An h2 or h3 marked data-part=\"heading\"." },
    { part: "description", by: "author", what: "A p marked data-part=\"description\", right under the heading. Optional." },
    { part: "actions", by: "author", what: "A div marked data-part=\"actions\", last, holding ui-button elements in a row. Optional." },
  ],
  tokens: ["--dialog-padding","--border","--surface-padding","--surface-radius","--text-title","--line-title","--row-gap"],
  colors: ["--color-line","--color-bench","--color-ink","--color-muted"],
  properties: [
    { name: "--recipe-empty-padding", default: "calc(var(--dialog-padding, 2.375em) - var(--border, 1px))" },
    { name: "--recipe-empty-gap", default: "var(--surface-padding, 1.5em)" },
    { name: "--recipe-empty-heading-gap", default: "var(--surface-padding, calc(24em / 18))", note: "Above the heading when a part (the media) comes before it: the gap, as a property of its own since the heading sets its own text size (its fallback is written over that size). A page that sets --recipe-empty-gap sets this too." },
    { name: "--recipe-empty-radius", default: "var(--surface-radius, 1.0625em)" },
    { name: "--recipe-empty-border-width", default: "var(--border, 1px)" },
    { name: "--recipe-empty-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--recipe-empty-bg", default: "var(--color-bench, white)" },
    { name: "--recipe-empty-fg", default: "var(--color-ink, black)" },
    { name: "--recipe-empty-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--recipe-empty-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--recipe-empty-heading-font-weight", default: "600" },
    { name: "--recipe-empty-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--recipe-empty-actions-gap", default: "var(--row-gap, 0.875em)" },
  ],
  a11y: { role: null, name: "None. Its heading names it for a reader.", keys: [] },
  example: "<div class=\"empty\"><ui-icon data-part=\"media\" name=\"tray\"></ui-icon><h3 data-part=\"heading\">No builds yet</h3><p data-part=\"description\">Builds you start appear here.</p><div data-part=\"actions\"><ui-button variant=\"primary\">Start a build</ui-button></div></div>",
  notes: [],
});
