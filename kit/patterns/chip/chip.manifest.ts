import { definePattern } from '../../manifest.ts';

const media = (kind: 'icon' | 'img' | null) => kind === 'icon' ? '<ui-icon data-part="media" name="file"></ui-icon>' : kind === 'img' ? '<img data-part="media" alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">' : '';
const chip = (m: 'icon' | 'img' | null, meta: boolean, remove: boolean) => `<span class="chip">${media(m)}<span data-part="name">report.pdf</span>${meta ? '<span data-part="meta">2 MB</span>' : ''}${remove ? '<button type="button" data-part="remove" aria-label="Remove report.pdf"><ui-icon name="x"></ui-icon></button>' : ''}</span>`;

/** <span class="chip">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "chip",
  summary: "A quiet filled label for a thing, such as a file or a person, one control height tall: an optional media in a cell H square, a name that ellipsizes at one line, a muted meta that never shrinks, and an optional remove button in a cell H square at the inline end.",
  use: "For a thing the person has added or picked, named in one line, that can be taken away again: an attached file above a composer's text, a recipient.",
  avoid: [
    { when: "It states a status or a kind of an item, and is not taken away", instead: "span.badge", why: "A badge is a nested control tall and carries a tone; a chip is a whole control height with a cell for removing." },
    { when: "It is a name in the mono face inside a line of text", instead: "span.tag", why: "A tag is a line of the edge colour sized to sit inside a body line." },
    { when: "It does something when pressed", instead: "ui-button", why: "A chip is a label; only its remove button acts." },
  ],
  status: "experimental",
  element: "span",
  selector: "span.chip",
  css: "chip.css",
  script: null,
  exports: [],
  children: [
    { part: "media", by: "author", what: "A ui-icon or an img marked data-part=\"media\", first. Optional; an img is drawn one slot square in its cell. An img needs its alt, empty when the name says it." },
    { part: "name", by: "author", what: "A span marked data-part=\"name\": the name of the thing, one line, ellipsized when the chip is narrower than it." },
    { part: "meta", by: "author", what: "A span marked data-part=\"meta\", after the name: a size or a count, muted, never shrinking. Optional." },
    { part: "remove", by: "author", what: "A button type=\"button\" marked data-part=\"remove\", last, holding one ui-icon and an aria-label the page writes, such as \"Remove report.pdf\". Optional; the page wires it." },
  ],
  tokens: ["--control-height", "--control-margin", "--radius-control", "--control-slot"],
  colors: ["--color-track", "--color-ink", "--color-muted", "--color-press", "--color-line"],
  properties: [
    { name: "--pattern-chip-height", default: "var(--control-height, 2.375em)", note: "One control height, as a composer's row holds it. The combo box's chip keeps its nested height (--small-nested-height): a smaller size is that component's, not this pattern's." },
    { name: "--pattern-chip-end-width", default: "var(--control-margin, 0.4375em)", note: "An end with no cell, one margin, as a listbox's option." },
    { name: "--pattern-chip-cell-width", default: "var(--_pattern-chip-height)", note: "The media's and the remove button's cell, as wide as the chip is tall." },
    { name: "--pattern-chip-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--pattern-chip-bg", default: "var(--color-track, gainsboro)", note: "The ground a neutral badge has." },
    { name: "--pattern-chip-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-chip-meta-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-chip-remove-hover-bg", default: "var(--color-press, silver)", note: "One step above the chip's own ground." },
    { name: "--pattern-chip-remove-press-bg", default: "var(--color-line, gainsboro)", note: "One step above the hover ground." },
    { name: "--pattern-chip-remove-bg", default: "transparent", note: "The remove button's resting ground: the chip's own shows through." },
    { name: "--pattern-chip-media-size", default: "var(--control-slot, 1.5em)", note: "An image's drawn size inside its cell: one slot square." },
    { name: "--pattern-chip-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--pattern-chip-focus-offset", default: "0px", note: "The ring on the remove button's edge. A page that wants it inside the chip sets the negative of the ring's width." },
  ],
  a11y: { role: null, name: "Its own text, the name. The remove button's name is the page's aria-label, which names the thing, such as \"Remove report.pdf\"; an icon alone names nothing. After a removal the page moves focus to its next choice (the composer's attachments part does).", keys: ["Tab reaches the remove button (the browser's)", "Enter or Space on the remove button (the browser's)"] },
  example: chip(null, false, false),
  examples: [
    { title: "With a media and a meta", markup: chip('icon', true, false) },
    { title: "With an image", markup: chip('img', true, false) },
    { title: "With a remove button", markup: chip(null, false, true) },
    { title: "With everything", markup: chip('icon', true, true) },
    { title: "Hover on the remove button", markup: chip('icon', true, true), state: "hover" },
    { title: "Keyboard focus on the remove button", markup: chip('icon', true, true), state: "focus-visible" },
  ],
  notes: [
    "The pattern has no script: the page wires the remove button and keeps the chips' list.",
  ],
  decisions: {
    "properties.--pattern-chip-end-width": ["D112"],
    "properties.--pattern-chip-focus-offset": ["D66"],
  },
});
