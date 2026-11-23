import { definePattern } from '../../manifest.ts';

/** <div class="alert">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "alert",
  summary: "A bordered box with an optional icon and a body of heading and description, neutral or in the bad colour. It carries role alert (urgent) or status (polite).",
  element: "div",
  selector: "div.alert",
  css: "alert.css",
  script: null,
  exports: [],
  children: [
    { part: "icon", by: "author", what: "An icon (ui-icon) marked data-part=\"icon\", first. Optional; decorative unless the tone alone must be told, then give it a name." },
    { part: "body", by: "author", what: "A div marked data-part=\"body\" holding the heading and the description." },
    { part: "heading", by: "author", what: "Inside the body: an element marked data-part=\"heading\", first. Optional." },
    { part: "description", by: "author", what: "Inside the body: a p marked data-part=\"description\", right under the heading." },
  ],
  tokens: ["--surface-padding","--border","--surface-radius","--gutter","--text-title","--line-title"],
  colors: ["--color-line","--color-bench","--color-ink","--color-muted","--color-bad"],
  properties: [
    { name: "--pattern-alert-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))" },
    { name: "--pattern-alert-radius", default: "var(--surface-radius, 1.0625em)" },
    { name: "--pattern-alert-gap", default: "var(--gutter, 0.4375em)" },
    { name: "--pattern-alert-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-alert-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-alert-bg", default: "var(--color-bench, white)" },
    { name: "--pattern-alert-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-alert-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--pattern-alert-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--pattern-alert-heading-font-weight", default: "600" },
    { name: "--pattern-alert-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-alert-bad-border-color", default: "var(--color-bad, crimson)" },
    { name: "--pattern-alert-bad-fg", default: "var(--color-bad, crimson)" },
  ],
  a11y: { role: "alert", name: "Its own text. Write role=\"alert\" for an urgent message, role=\"status\" for a polite one; neither takes focus.", keys: [] },
  example: "<div class=\"alert\" role=\"status\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Saved</h3><p data-part=\"description\">Your changes are in.</p></div></div>",
  examples: [
    { title: "Bad", markup: "<div class=\"alert\" data-tone=\"bad\" role=\"alert\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Not saved</h3><p data-part=\"description\">The server did not answer.</p></div></div>" },
  ],
  notes: [
    "An alert has the neutral look and data-tone=\"bad\" only: status colours (success, warning, info) beyond the 11 roles are the user's to choose (docs/loops/parity/plan.md, For the register).",
    "The role is the author's: an alert that is on the page when it loads is not announced; one added later is."
  ],
});
