import { defineComponent } from '../../manifest.ts';

const files = "<ui-tree aria-label=\"Files\" value=\"docs\"><ui-tree-item value=\"docs\">Docs<div data-part=\"group\"><ui-tree-item value=\"guide\">Guide</ui-tree-item><ui-tree-item value=\"api\">API</ui-tree-item></div></ui-tree-item><ui-tree-item value=\"readme\">Readme</ui-tree-item></ui-tree>";

/** <ui-tree-item>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "tree-item",
  tag: "ui-tree-item",
  class: "UITreeItem",
  base: "UIElement",
  file: "tree-item.js",
  css: "tree-item.css",
  kinds: ["part"],
  summary: "One item of a ui-tree: a row with its label, and, when it is a parent, its child items in a group part shown while it is expanded.",
  use: "An item in a ui-tree; it is a parent when it holds a group part of further items.",
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "What the tree's value becomes when this item is selected. It is selected while the tree's value equals it.", role: "id", required: true },
    { name: "expanded", type: "boolean", default: false, note: "A parent's group is shown. On a leaf it has no effect.", role: "state" },
    { name: "disabled", type: "boolean", default: false, note: "Skipped by the keys, never selected or opened, and drawn in the muted colour; its child items are not disabled.", role: "state" },
  ],
  children: [
    { part: "toggle", by: "element", what: "A slot-sized box at the start: a caret on a parent, empty on a leaf. A click on it opens or closes the item." },
    { part: "", by: "author", what: "The label.", accepts: ["text", "icon"], count: "many" },
    { part: "group", by: "author", what: "The child items; the element gives it role group when it has none.", accepts: ["part"], count: "many", order: "last" },
  ],
  within: ["ui-tree"],
  effects: [],
  events: [
    { name: "beforechange", when: "Before `expanded` changes from a gesture or an action, with reason `press` (the tree's Right or Left, a click on the toggle part) or `imperative` (toggle, expand, collapse). Cancel it to refuse. It bubbles through its parent items and the tree.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When it opens or closes, from a person, an action or an agent." },
    { name: "change", when: "As input." },
  ],
  states: [
    { name: "expanded", means: "A parent that is open: its group is shown and its caret turned.", reach: "the expanded attribute, the tree's Right and Left, or a click on the toggle part" },
    { name: "selected", means: "The tree's value equals its value: the row takes the tint.", reach: "the tree's value: Enter, Space or a click on the row, or the value written" },
    { name: "active", means: "The tree's active item, which aria-activedescendant names; with the tree's visible focus, its row has the focus ring.", reach: "the tree's keys, a click, or the tree's selected item" },
    { name: "disabled", means: "Skipped by the keys and never selected or opened; drawn in the muted colour.", reach: "the disabled attribute, or a disabled tree" },
  ],
  provides: [],
  consumes: ["TreeContext"],
  tokens: ["--control-height", "--control-radius", "--gutter", "--icon-sm", "--margin", "--slot"],
  colors: ["--color-ink", "--color-muted", "--color-tint"],
  properties: [
    { name: "--tree-item-min-height", default: "var(--control-height, 2.375em)", note: "The row's height, and its ground's." },
    { name: "--tree-item-line-height", default: "1", note: "The label's line: the toggle's box, not the text, sets the row's height." },
    { name: "--tree-item-fg", default: "var(--color-ink, black)" },
    { name: "--tree-item-radius", default: "var(--control-radius, 0.625em)", note: "The corner of the row's ground." },
    { name: "--tree-item-indent", default: "calc(var(--slot, 1.5em) + var(--gutter, 0.4375em))", note: "How far the group sits in: one level." },
    { name: "--tree-item-toggle-size", default: "var(--slot, 1.5em)" },
    { name: "--tree-item-toggle-margin", default: "var(--margin, 0.4375em)", note: "Around the toggle box: one margin from the start edge, and from the label." },
    { name: "--tree-item-caret-size", default: "var(--icon-sm, 1em)" },
    { name: "--tree-item-caret-color", default: "var(--color-muted, dimgray)" },
    { name: "--tree-item-expanded-caret-rotate", default: "90deg" },
    { name: "--tree-item-selected-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--tree-item-selected-fg", default: "var(--color-ink, black)" },
    { name: "--tree-item-disabled-fg", default: "var(--color-muted, dimgray)" },
  ],
  a11y: {
    role: "treeitem (on the element)",
    name: "Its label text.",
    keys: [
      "Right opens it when it is closed",
      "Left closes it when it is open",
    ],
    pattern: { name: "Tree View", url: "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/" },
    tabStops: 1,
    keymap: [
      { says: "Right opens it when it is closed", start: "tab", keys: ["ArrowRight"], expect: { attrs: { "ui-tree-item[value=docs]": { "aria-expanded": "true" } }, states: { "ui-tree-item[value=docs]:state(expanded)": true }, changes: 1 } },
      { says: "Left closes it when it is open", start: "tab", before: ["ArrowRight"], keys: ["ArrowLeft"], expect: { attrs: { "ui-tree-item[value=docs]": { "aria-expanded": "false" } }, changes: 1 } },
    ],
  },
  example: files,
  examples: [
    { title: "An open parent, with a disabled child", markup: files.replace('<ui-tree-item value="docs">', '<ui-tree-item value="docs" expanded>').replace('<ui-tree-item value="api">', '<ui-tree-item value="api" disabled>') },
  ],
  rules: [],
  counterExamples: [
    { title: "A tree item outside a tree", markup: "<ui-tree-item value=\"a\">A</ui-tree-item>", breaks: "within", fix: "<ui-tree aria-label=\"Files\"><ui-tree-item value=\"a\">A</ui-tree-item></ui-tree>" },
  ],
  behaviour: [
    "A parent is an item with a group part; only a parent carries aria-expanded and :state(expanded). The tree writes aria-level, aria-setsize and aria-posinset on it.",
    "The row's tint and focus ring are drawn on a ::before as tall as the row, so they never cover the child items; the group is indented by one --tree-item-indent per level.",
    "Its accessible name comes from its content, which includes the text of its child items; no test reads the name a screen reader gives a parent.",
  ],
});
