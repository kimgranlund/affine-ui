import { defineComponent } from '../../manifest.ts';

const words = "Updated 2 minutes ago";
const as = (v: string) => `<ui-text variant="${v}">${words}</ui-text>`;

/** <ui-text>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "text",
  tag: "ui-text",
  class: "UIText",
  base: "UIElement",
  file: "text.js",
  css: "text.css",
  kinds: ["part"],
  summary: "Text in one of the kit's type roles, picked by variant: body, caption, label, title, subheading, heading or display.",
  use: "Words that are not a control and not in a component that sets its own role: a line under a figure, a note, a heading in a block an agent builds. The kit sets the size, the line height, the weight and the colour; the text is the author's, as written.",
  avoid: [
    { when: "The text is a heading of the page or of a section, which a person using a screen reader jumps between", instead: "a native <h2 class=\"ty t-heading\">", why: "The element has no role, so a variant of heading is drawn as a heading and is not one; a native h1 to h6 is in the page's outline." },
    { when: "Many paragraphs of rich text: lists, headings, links, inline code, a quote, a code block or a table", instead: "a native <div class=\"prose\">", why: "A ui-text is one element in one type role; prose styles a container of plain elements with their rhythm." },
  ],
  status: "experimental",
  props: [
    { name: "variant", type: "enum", default: "body", values: ["body", "caption", "label", "title", "subheading", "heading", "display"], note: "The type role. A2UI's variant, which has body and caption; the others are the kit's roles of the same names.", purpose: "config", valueNotes: {
      body: "Running text: the body size and line.",
      caption: "A note under or beside something: the label size, in the muted colour. A2UI's caption (smaller and lighter).",
      label: "The label size in the page's text colour: a name beside a value.",
      title: "A card's or a dialog's title: the body size plus a step, semibold.",
      subheading: "A heading one level under a heading: semibold.",
      heading: "A section's heading, S in size (2F − 8): semibold.",
      display: "The largest: the one role a tier multiplies, semibold, tightened.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "Text, and inline elements such as a link, code or emphasis. It is never moved, wrapped or parsed: no Markdown.", accepts: ["text"] },
  ],
  effects: [],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--type-body", "--type-label", "--type-title", "--type-subheading", "--type-heading", "--type-display", "--type-line-body", "--type-line-label", "--type-line-title", "--type-leading"],
  colors: ["--color-strong", "--color-muted"],
  properties: [
    { name: "--text-body-size", default: "var(--type-body, 1em)", note: "The size of the body variant." },
    { name: "--text-body-line-height", default: "var(--type-line-body, 1.5em)", note: "Its line height." },
    { name: "--text-caption-size", default: "var(--type-label, 0.875em)", note: "The size of the caption variant: the label role." },
    { name: "--text-caption-line-height", default: "var(--type-line-label, calc(22em / 14))", note: "Its line height." },
    { name: "--text-caption-color", default: "var(--color-muted, dimgray)", note: "Its colour: the muted role." },
    { name: "--text-heading-color", default: "var(--color-strong, black)", note: "The colour of the title, subheading, heading and display variants: the strong text role." },
    { name: "--text-label-size", default: "var(--type-label, 0.875em)", note: "The size of the label variant." },
    { name: "--text-label-line-height", default: "var(--type-line-label, calc(22em / 14))", note: "Its line height." },
    { name: "--text-title-size", default: "var(--type-title, 1.125em)", note: "The size of the title variant." },
    { name: "--text-title-line-height", default: "var(--type-line-title, calc(26em / 18))", note: "Its line height." },
    { name: "--text-title-weight", default: "600", note: "Its weight: semibold, as the type roles." },
    { name: "--text-subheading-size", default: "var(--type-subheading, calc(11em / 8))", note: "The size of the subheading variant." },
    { name: "--text-subheading-line-height", default: "calc(var(--type-subheading, 1em) + var(--type-leading, calc(4em / 11)))", note: "Its line height: its size plus the leading, as the type roles. The fallback is written over the element's own size." },
    { name: "--text-subheading-weight", default: "600", note: "Its weight." },
    { name: "--text-heading-size", default: "var(--type-heading, 1.5em)", note: "The size of the heading variant." },
    { name: "--text-heading-line-height", default: "calc(var(--type-heading, 1em) + var(--type-leading, calc(1em / 3)))", note: "Its line height: its size plus the leading. The fallback is written over the element's own size." },
    { name: "--text-heading-weight", default: "600", note: "Its weight." },
    { name: "--text-display-size", default: "var(--type-display, calc(19em / 8))", note: "The size of the display variant." },
    { name: "--text-display-line-height", default: "calc(var(--type-display, 1em) + var(--type-leading, calc(4em / 19)))", note: "Its line height: its size plus the leading. The fallback is written over the element's own size." },
    { name: "--text-display-weight", default: "600", note: "Its weight." },
    { name: "--text-display-tracking", default: "-0.01em", note: "Its letter spacing, as the display role." },
  ],
  a11y: {
    role: null,
    name: "None: it has no role and no name. The text is read as any text of the page; a variant of heading does not make it a heading.",
    keys: [],
    apgPattern: null,
    tabStops: 0,
  },
  example: as("caption"),
  examples: [
    { title: "The variants", markup: ["body", "caption", "label", "title", "subheading", "heading", "display"].map(as).join("") },
  ],
  rules: [],
  counterExamples: [
    { title: "A variant that is not a role", markup: `<ui-text variant="h1">${words}</ui-text>`, breaks: "enum-value", fix: `<ui-text variant="heading">${words}</ui-text>` },
  ],
  behaviour: [
    "The variant sets the role and nothing else: the size and the line height from the type tokens, the weight, the muted colour of a caption. It scales with the scope's text size, and a display with its tier.",
    "The kit renders the text as written. It has no Markdown: a renderer that receives Markdown parses it itself and writes the elements (emphasis, links, code) inside it.",
    "It has no role, so a screen reader reads it as text. For a heading a person jumps to, write a native h1 to h6 with the role's classes (class=\"ty t-heading\").",
  ],
  decisions: {
    "properties.--text-heading-color": ["D113"],
  },
});
