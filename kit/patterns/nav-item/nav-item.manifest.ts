import { definePattern } from '../../manifest.ts';

const row = (current: boolean, rail: boolean) => `<a class="nav-item" href="#chats"${current ? ' aria-current="page"' : ''}><ui-icon data-part="icon" name="file"></ui-icon><span data-part="label"${rail ? ' data-rail="hide"' : ''}>Planning the launch</span><span data-part="meta"${rail ? ' data-rail="hide"' : ''}>2h</span></a>`;

/** <a class="nav-item">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "nav-item",
  summary: "A link row one control height tall: an icon in a cell H square, a label that ellipsizes at one line, and a meta at the inline end. The current page takes the selected row's tint; in the App Shell's rail only the icon shows.",
  use: "For a place in a navigation list that has a name and sometimes a time or a count: a chat, a page, a project in a sidebar.",
  avoid: [
    { when: "It does something here: submit, open, toggle, delete", instead: "ui-button", why: "A nav row is a link to a place; a button holds one centred line and has no meta." },
    { when: "The places are panes of one page, switched in place", instead: "ui-tabs", why: "Tabs switch panels without leaving the page; a nav row follows an href." },
  ],
  status: "experimental",
  element: "a",
  selector: "a.nav-item",
  css: "nav-item.css",
  script: null,
  exports: [],
  children: [
    { part: "icon", by: "author", what: "A ui-icon marked data-part=\"icon\", first. Optional." },
    { part: "label", by: "author", what: "A span marked data-part=\"label\": the name of the place, one line. In the rail, add data-rail=\"hide\"." },
    { part: "meta", by: "author", what: "A span marked data-part=\"meta\", last: a time or a count, muted, never shrinking. Optional. In the rail, add data-rail=\"hide\"." },
  ],
  tokens: ["--control-height", "--control-margin", "--radius-control"],
  colors: ["--color-ink", "--color-muted", "--color-hover", "--color-press", "--color-tint"],
  properties: [
    { name: "--pattern-nav-item-height", default: "var(--control-height, 2.375em)" },
    { name: "--pattern-nav-item-end-width", default: "var(--control-margin, 0.4375em)", note: "An empty end of the row, one margin, as a listbox's option." },
    { name: "--pattern-nav-item-cell-width", default: "var(--_pattern-nav-item-height)", note: "The icon's cell, as wide as the row is tall." },
    { name: "--pattern-nav-item-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--pattern-nav-item-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-nav-item-meta-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-nav-item-hover-bg", default: "var(--color-hover, gainsboro)" },
    { name: "--pattern-nav-item-press-bg", default: "var(--color-press, silver)" },
    { name: "--pattern-nav-item-current-bg", default: "var(--color-tint, paleturquoise)", note: "The ground of the current page, the selected row's tint." },
    { name: "--pattern-nav-item-current-font-weight", default: "500" },
    { name: "--pattern-nav-item-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--pattern-nav-item-focus-offset", default: "0px", note: "The ring on the row's edge; a scrolling nav pads itself so it clips none." },
  ],
  a11y: { role: "link", name: "Its own text, the label. In the rail the label is hidden visually only, so the name stays.", keys: ["Tab (the browser's: each row is a stop)", "Enter follows the link"] },
  example: row(false, false),
  examples: [
    { title: "The current page", markup: row(true, false) },
    { title: "Hover", markup: row(false, false), state: "hover" },
    { title: "Keyboard focus", markup: row(false, false), state: "focus-visible" },
    { title: "In the sidebar's rail", markup: `<shell-app-sidebar style="width:calc(var(--control-height) + 2 * var(--levels-region-padding))"><nav data-part="body" aria-label="Chats">${row(false, true)}</nav></shell-app-sidebar>` },
  ],
  notes: [
    "Write aria-current=\"page\" on the row of the page the person is on.",
    "Under forced colours the current page has a 2px line along its top and its bottom.",
  ],
  decisions: {
    "properties.--pattern-nav-item-end-width": ["D112"],
    "properties.--pattern-nav-item-current-bg": ["D113"],
    "properties.--pattern-nav-item-focus-offset": ["D66"],
  },
});
