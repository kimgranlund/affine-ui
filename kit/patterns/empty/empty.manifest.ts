import { definePattern } from '../../manifest.ts';

/** <div class="empty">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "empty",
  summary: "What a list or a page shows when it has nothing yet: a dashed box, centred, with a heading, a line of help and the way to fill it.",
  use: "For a list, a table or a page that has nothing to show yet: say why, and give the action that fills it.",
  avoid: [
    { when: "The content is on its way", instead: "div.skeleton", why: "A skeleton holds the content's place while it loads." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.empty",
  css: "empty.css",
  script: null,
  exports: [],
  children: [
    { part: "media", by: "author", what: "An icon marked data-part=\"media\", first. Optional." },
    { part: "head", by: "author", what: "A div marked data-part=\"head\": the title and its sentence, with no gap between them. It holds the heading and, optionally, the description. A head that holds no drawn element is not drawn." },
    { part: "heading", by: "author", what: "Inside the head, first: an h2 or h3 marked data-part=\"heading\"." },
    { part: "description", by: "author", what: "Inside the head, right under the heading: a p marked data-part=\"description\". Optional." },
    { part: "actions", by: "author", what: "A div marked data-part=\"actions\", last, holding ui-button elements in a row. Optional." },
  ],
  uses: { components: ["icon"] },
  tokens: ["--levels-dialog-padding", "--control-border", "--levels-surface-padding", "--radius-surface", "--type-title", "--type-line-title", "--control-row-gap", "--materials-relief-lifted-ground", "--materials-relief-lifted-edge", "--materials-relief-lifted-shadow", "--materials-relief-lifted-filter", "--control-height", "--materials-relief-lifted-lit", "--materials-relief-lifted-blend", "--materials-relief-lifted-shade"],
  colors: ["--color-strong", "--color-line", "--color-over-1", "--color-ink", "--color-muted", "--color-over-2", "--color-mid"],
  properties: [
    { name: "--pattern-empty-padding", default: "calc(var(--levels-dialog-padding, 2.375em) - var(--control-border, 1px))" },
    { name: "--pattern-empty-gap", default: "var(--levels-surface-padding, 1.5em)", note: "The one gap between the drawn children, bare text and a display: contents wrapper's children included. The heading and its description sit together in the head part, with none between them." },
    { name: "--pattern-empty-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--pattern-empty-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-empty-border-color", default: "var(--materials-relief-lifted-edge, var(--color-line, gainsboro))" },
    { name: "--pattern-empty-bg", default: "var(--materials-relief-lifted-ground, var(--color-over-1, white))" },
    { name: "--pattern-empty-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-empty-heading-font-size", default: "var(--type-title, 1.125em)" },
    { name: "--pattern-empty-heading-line-height", default: "var(--type-line-title, calc(26em / 18))" },
    { name: "--pattern-empty-heading-font-weight", default: "600" },
    { name: "--pattern-empty-heading-fg", default: "var(--color-strong, black)", note: "The heading's colour: the strong text role. A tone on an alert's heading wins over it." },
    { name: "--pattern-empty-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-empty-actions-gap", default: "var(--control-row-gap, 0.875em)" },
    { name: "--pattern-empty-shadow", default: "var(--materials-relief-lifted-shadow, none)", note: "Its shadow: the lifted relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--pattern-empty-filter", default: "var(--materials-relief-lifted-filter, none)", note: "Its backdrop filter: the lifted relief's under a glass material, none otherwise." },
    { name: "--pattern-empty-rim", default: "linear-gradient(to bottom right, var(--materials-relief-lifted-lit) calc(50% - var(--materials-relief-lifted-blend) * calc(var(--_pattern-empty-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_pattern-empty-radius))))), var(--materials-relief-lifted-shade) calc(50% + var(--materials-relief-lifted-blend) * calc(var(--_pattern-empty-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_pattern-empty-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
    { name: "--pattern-empty-media-size", default: "calc(2 * var(--control-height, 2.375em))", note: "The media icon's box and glyph, two control heights (2H: 60px at 14px text): a display icon that marks the empty place, where an icon's own default is a row's 1.25em." },
    { name: "--pattern-empty-media-fg", default: "var(--color-muted, dimgray)", note: "The media icon's colour, quieter than the heading." },
  ],
  a11y: { role: null, name: "None. Its heading names it for a reader.", keys: [] },
  example: "<div class=\"empty\"><ui-icon data-part=\"media\" name=\"tray\"></ui-icon><div data-part=\"head\"><h3 data-part=\"heading\">No builds yet</h3><p data-part=\"description\">Builds you start appear here.</p></div><div data-part=\"actions\"><ui-button variant=\"primary\">Start a build</ui-button></div></div>",
  rules: [
    { id: "head-holds-title", text: "The heading and its description sit inside the head part, never directly in the empty state: there they stand one gap apart instead of together." },
  ],
  counterExamples: [
    { title: "A heading directly in the empty state", markup: "<div class=\"empty\"><h3 data-part=\"heading\">No builds yet</h3><div data-part=\"actions\"><ui-button variant=\"primary\">Start a build</ui-button></div></div>", breaks: "head-holds-title", fix: "<div class=\"empty\"><div data-part=\"head\"><h3 data-part=\"heading\">No builds yet</h3></div><div data-part=\"actions\"><ui-button variant=\"primary\">Start a build</ui-button></div></div>" },
  ],
  notes: [
    "A column with one gap, as the dialog pattern: the media, the head and the actions are one gap apart. A heading or a description written directly in the box, outside the head, stands one gap from its neighbours and takes no title look. The validator refuses that markup (head-holds-title).",
  ],
  decisions: {
    "properties.--pattern-empty-media-size": ["L-070: the user, 2026-11-27: \"Icons are way too small\""],
    "properties.--pattern-empty-heading-fg": ["D113"],
    "properties.--pattern-empty-rim": ["D90"],
    "notes.A column with": ["D51", "D55"],
  },
});
