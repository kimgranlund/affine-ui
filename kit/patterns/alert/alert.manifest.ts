import { definePattern } from '../../manifest.ts';

/** <div class="alert">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "alert",
  summary: "A bordered box with an optional icon and a body of heading and description, neutral or in a status tone (critical, warning, success, information). It carries role alert (urgent) or status (polite).",
  use: "For a message that stays in the page's flow until its cause is gone: an error summary over a form, a warning before an action, a notice about the page.",
  avoid: [
    { when: "The message reports what just happened and may go by itself", instead: "section.toasts", why: "A toast is shown over the page and moves nothing in it." },
  ],
  status: "experimental",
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
  colors: ["--color-line", "--color-over-1", "--color-ink", "--color-muted", "--color-critical", "--color-warning", "--color-success", "--color-information", "--color-over-2", "--color-mid"],
  properties: [
    { name: "--pattern-alert-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))" },
    { name: "--pattern-alert-radius", default: "var(--surface-radius, 1.0625em)" },
    { name: "--pattern-alert-gap", default: "var(--gutter, 0.4375em)" },
    { name: "--pattern-alert-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-alert-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-alert-bg", default: "var(--color-over-1, white)" },
    { name: "--pattern-alert-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-alert-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--pattern-alert-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--pattern-alert-heading-font-weight", default: "600" },
    { name: "--pattern-alert-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-alert-critical-border-color", default: "var(--color-critical, indianred)", note: "data-tone=\"critical\"." },
    { name: "--pattern-alert-critical-fg", default: "var(--color-critical, indianred)", note: "data-tone=\"critical\": the icon and the heading." },
    { name: "--pattern-alert-warning-border-color", default: "var(--color-warning, darkgoldenrod)", note: "data-tone=\"warning\"." },
    { name: "--pattern-alert-warning-fg", default: "var(--color-warning, darkgoldenrod)", note: "data-tone=\"warning\": the icon and the heading." },
    { name: "--pattern-alert-success-border-color", default: "var(--color-success, seagreen)", note: "data-tone=\"success\"." },
    { name: "--pattern-alert-success-fg", default: "var(--color-success, seagreen)", note: "data-tone=\"success\": the icon and the heading." },
    { name: "--pattern-alert-information-border-color", default: "var(--color-information, steelblue)", note: "data-tone=\"information\"." },
    { name: "--pattern-alert-information-fg", default: "var(--color-information, steelblue)", note: "data-tone=\"information\": the icon and the heading." },
  ],
  a11y: { role: "alert", name: "Its own text. Write role=\"alert\" for an urgent message, role=\"status\" for a polite one; neither takes focus.", keys: [] },
  example: "<div class=\"alert\" role=\"status\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Saved</h3><p data-part=\"description\">Your changes are in.</p></div></div>",
  examples: [
    { title: "Critical", markup: "<div class=\"alert\" data-tone=\"critical\" role=\"alert\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Not saved</h3><p data-part=\"description\">The server did not answer.</p></div></div>" },
    { title: "Warning", markup: "<div class=\"alert\" data-tone=\"warning\" role=\"status\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Storage nearly full</h3><p data-part=\"description\">Nine of ten gigabytes are used.</p></div></div>" },
    { title: "Success", markup: "<div class=\"alert\" data-tone=\"success\" role=\"status\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">Published</h3><p data-part=\"description\">The site is live.</p></div></div>" },
    { title: "Information", markup: "<div class=\"alert\" data-tone=\"information\" role=\"status\"><ui-icon data-part=\"icon\" name=\"info\"></ui-icon><div data-part=\"body\"><h3 data-part=\"heading\">New version</h3><p data-part=\"description\">Reload to use it.</p></div></div>" },
  ],
  notes: [
    "Neutral by default; data-tone=\"critical\", \"warning\", \"success\" or \"information\" draws that status role on the border, the icon and the heading, and the description stays muted. The colour is never the only carrier: the heading says what happened.",
    "The role is the author's: an alert that is on the page when it loads is not announced; one added later is."
  ],
});
