import { definePattern } from '../../manifest.ts';

/** <div class="preview">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "preview",
  summary: "A live specimen beside the row it belongs to: nine controls wide, on the bench ground with an edge line, the surface radius and padding, and no shadow. As a manual popover anchored to a row it sits to the right of the row (its bottom on the row's when the room below is short) and folds under it when it does not fit.",
  element: "div",
  selector: "div.preview",
  css: "preview.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "What the preview shows: a live specimen (components that can be operated) and a line of text. block-index fills it from a row's template and empties it on close, so inside block-index the author writes it empty." },
  ],
  tokens: ["--border", "--control-height", "--margin", "--grid-inset", "--surface-radius"],
  colors: ["--color-bench", "--color-edge", "--color-ink"],
  properties: [
    { name: "--pattern-preview-width", default: "calc(9 * var(--control-height, 2.375em))", note: "9H: 126, 270 and 558px at F = 10, 14 and 22. A starting value of the pages plan." },
    { name: "--pattern-preview-max-width", default: "calc(100vw - 2 * var(--margin, 0.4375em))", note: "The viewport less a margin at each side." },
    { name: "--pattern-preview-max-height", default: "calc(100vh - 2 * var(--margin, 0.4375em))", note: "Past it the preview scrolls inside itself." },
    { name: "--pattern-preview-gap", default: "var(--margin, 0.4375em)", note: "As a popover, from the anchor: to its right, or below it when folded. In flow, the space above it. The site sets it to 0 where the preview sits in columns the index kept free, so its box starts on a column line." },
    { name: "--pattern-preview-padding", default: "calc(var(--grid-inset, 0.4375em) - var(--border, 1px))", note: "The grid inset less the border, which is inside it: the content starts one inset inside the box, as everything placed on the grid pads itself." },
    { name: "--pattern-preview-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-preview-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-preview-radius", default: "var(--surface-radius, 1.0625em)" },
    { name: "--pattern-preview-bg", default: "var(--color-bench, white)" },
    { name: "--pattern-preview-fg", default: "var(--color-ink, black)" },
  ],
  a11y: { role: null, name: "None of its own: it is a group of what it holds, reached by Tab from the row before it.", keys: [] },
  example: "<div class=\"preview\"><p>A live specimen of the row, and a line about it.</p></div>",
  notes: [
    "No shadow, no elevation: the 1px edge line, the gap and the bench ground separate it from the page under it.",
    "As a popover it must be popover=\"manual\" and anchored by anchorPopup (kit/core/popup.js); block-index does both. It is placed by CSS only: position-area right span-bottom; then five @position-try fallbacks: beside it with its bottom on the anchor's (right span-top), under the anchor (bottom span-right, the gap above), above it (top span-right, the gap below), each at most as wide as the room from the anchor's start edge to the viewport's end; then the same two at most as tall as the room, scrolling inside. So it never covers its anchor while the viewport has room above or below it for its border and padding. Not flip-start, which swaps width and height as well as the margins.",

    "Folded, it covers the rows below or above its anchor rather than pushing them: it is in the top layer. block-index does not leave it there: with no room beside the row it puts the preview in flow under the row.",
    "Without a popover attribute it is an ordinary block, nine controls wide, drawn in flow one gap under what precedes it.",
  ],
});
