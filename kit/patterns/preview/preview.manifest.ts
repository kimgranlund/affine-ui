import { definePattern } from '../../manifest.ts';

/** <div class="preview">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "preview",
  summary: "A live specimen of a row, alone or under a caption: nine controls wide, on the over-2 rung with an edge line, the surface radius and padding, and no shadow under Flat. In flow it stands where it is put (block-index's stage); as a manual popover anchored to a row it sits to the right of the row (to the left under rtl; its bottom on the row's when the room below is short), else under or over the row at its end side, over the rows.",
  use: "For a live specimen shown with the row that names it: in flow on block-index's stage, or as a popover anchored to the row.",
  avoid: [
    { when: "The exhibits are the page's own subject", instead: "div.specimens", why: "Specimens stand on the sheet's columns, not beside a row." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.preview",
  css: "preview.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "What the preview shows: a live specimen (components that can be operated) and a line of text. block-index fills it from a row's template and empties it on close, so inside block-index the author writes it empty." },
    { part: "caption", by: "author", what: "Optional, first: a div of paragraphs about what the card shows; the first is muted at the text's size, the others muted at the label size. With it or a card the preview is a bare group and the card takes the look. block-index makes it on its stage from a row's other cells." },
    { part: "card", by: "author", what: "Optional, after the caption: a div holding the specimen, with the preview's edge, radius, ground and padding. block-index makes it on its stage around a row's template." },
  ],
  tokens: ["--border", "--control-height", "--margin", "--grid-inset", "--surface-radius", "--text-label", "--line-label", "--relief-floating-ground", "--relief-floating-edge", "--relief-floating-shadow", "--relief-floating-filter"],
  colors: ["--color-over-1", "--color-edge", "--color-ink", "--color-muted", "--color-over-2"],
  properties: [
    { name: "--pattern-preview-width", default: "calc(9 * var(--control-height, 2.375em))", note: "9H: 126, 270 and 558px at F = 10, 14 and 22. A starting value of the pages plan." },
    { name: "--pattern-preview-max-width", default: "calc(100vw - 2 * var(--margin, 0.4375em))", note: "The viewport less a margin at each side." },
    { name: "--pattern-preview-max-height", default: "calc(100vh - 2 * var(--margin, 0.4375em))", note: "Past it the preview scrolls inside itself." },
    { name: "--pattern-preview-gap", default: "var(--margin, 0.4375em)", note: "As a popover, from the anchor: to its right, or below or above it; and, where the anchor runs past the viewport's end, from that end. In flow, the space above it." },
    { name: "--pattern-preview-padding", default: "calc(var(--grid-inset, 0.4375em) - var(--border, 1px))", note: "The grid inset less the border, which is inside it: the content starts one inset inside the box, as everything placed on the grid pads itself." },
    { name: "--pattern-preview-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-preview-border-color", default: "var(--relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--pattern-preview-radius", default: "var(--surface-radius, 1.1875em)" },
    { name: "--pattern-preview-bg", default: "var(--relief-floating-ground, var(--color-over-2, white))" },
    { name: "--pattern-preview-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-preview-caption-fg", default: "var(--color-muted, dimgray)", note: "The caption's first line, a sentence that is read: muted." },
    { name: "--pattern-preview-caption-note-fg", default: "var(--color-muted, dimgray)", note: "The caption's other lines (a status, a value): muted, a table's secondary column's role; not quiet, which the colour manifest keeps from values." },
    { name: "--pattern-preview-caption-note-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--pattern-preview-caption-note-line-height", default: "var(--line-label, calc(22em / 14))", note: "Over the line's own label size: 22px at 16px." },
    { name: "--pattern-preview-shadow", default: "var(--relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--pattern-preview-filter", default: "var(--relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
  ],
  a11y: { role: null, name: "None of its own: it is a group of what it holds, reached by Tab from the row before it.", keys: [] },
  example: "<div class=\"preview\"><p>A live specimen of the row, and a line about it.</p></div>",
  examples: [
    { title: "a caption over a card", markup: "<div class=\"preview\"><div data-part=\"caption\"><p>A select.</p><p>stable</p></div><div data-part=\"card\"><p>A live specimen of the row.</p></div></div>" },
  ],
  notes: [
    "No shadow under Flat: the 1px edge line, the gap and the over-2 ground separate it from the page under it.",
    "As a popover it must be popover=\"manual\" and anchored by anchorPopup (kit/core/popup.js); block-index does both. It is placed by CSS only, by anchor() insets and never position-area (an area reaches as far as its anchor, past the viewport where a table scrolls sideways, and WebKit misplaces a fallback that sets position-area to none): beside the anchor, its top on the anchor's; then four @position-try fallbacks: beside with its bottom on the anchor's, under the anchor and above it, each with its end edge on the anchor's or one gap inside the viewport's end where the anchor runs past it; then the same two filling the room to the viewport's edge and scrolling inside, reached only when the content is taller than that room. So it never covers its anchor while the viewport has room above or below it for its border and padding. Under dir=\"rtl\" all of it is mirrored (to the left of the anchor, its left edge on the anchor's under or over it), by a second set of rules with one anchor() inset per inline axis (core/popup.js).",
    "Under or over its anchor it floats over the rows there, at their end side, so a pointer moving down the names at their start reaches the next row; it does not push them (L-036, the user's \"Float over the rows\").",
    "Without a popover attribute it is an ordinary block, nine controls wide, drawn in flow one gap under what precedes it.",
    "With a caption or a card part it is a bare group (no edge, ground or padding of its own): the caption over the card, one gap apart, and the card takes the look. The caption adds nothing to the group's width (contain: inline-size), so the group is as wide as the card's content wants and the caption wraps inside it. block-index's stage fills it so, and sets its width (L-037; the caption's roles are a pick, not confirmed).",
  ],
});
