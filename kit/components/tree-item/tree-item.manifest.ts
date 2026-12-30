import { defineComponent } from '../../manifest.ts';

const files = "<ui-tree aria-label=\"Files\" value=\"docs\"><ui-tree-item value=\"docs\">Docs<div data-part=\"group\"><ui-tree-item value=\"guide\">Guide</ui-tree-item><ui-tree-item value=\"api\">API</ui-tree-item></div></ui-tree-item><ui-tree-item value=\"readme\">Readme</ui-tree-item></ui-tree>";

/** <ui-tree-item>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tree-item",
  tag: "ui-tree-item",
  class: "UITreeItem",
  base: "UIElement",
  file: "tree-item.js",
  css: "tree-item.css",
  kinds: ["option", "control"],
  summary: "One item of a ui-tree: a row with its label, and, when it is a parent, its child items in a group part shown while it is expanded.",
  use: "An item in a ui-tree; it is a parent when it holds a group part of further items.",
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "What the tree's value becomes when this item is selected. It is selected while the tree's value equals it.", purpose: "id", required: true },
    { name: "expanded", type: "boolean", default: false, note: "A parent's group is shown. On a leaf it has no effect.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "Skipped by the keys, never selected or opened, and drawn in the muted colour; its child items are not disabled.", purpose: "state" },
  ],
  children: [
    { part: "toggle", by: "element", what: "A slot-sized box at the start: a caret on a parent, empty on a leaf. A click on it opens or closes the item." },
    { part: "", by: "author", what: "The label.", accepts: ["text", "icon"], count: "many" },
    { part: "group", by: "author", what: "The child items; the element gives it role group when it has none.", accepts: ["option"], count: "many", order: "last" },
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
  tokens: ["--control-height", "--radius-control", "--control-gutter", "--control-icon-sm", "--control-margin", "--control-slot", "--control-disabled-opacity"],
  colors: ["--color-hover", "--color-ink", "--color-muted", "--color-press", "--color-tint", "--color-disabled"],
  properties: [
    { name: "--tree-item-min-height", default: "var(--control-height, 2.375em)", note: "The row's height; its ground is this less two --tree-item-ground-inset." },
    { name: "--tree-item-line-height", default: "var(--_tree-item-min-height)", note: "The label's one line, as tall as the row, so the text is centred in it." },
    { name: "--tree-item-fg", default: "var(--color-ink, black)" },
    { name: "--tree-item-radius", default: "var(--radius-control, 0.625em)", note: "The corner of the row: its ground's corner nests in it (0 at inset 0, else clamp(radius / 2, max(radius less the inset, the inset), radius)), so the ground and a ring on it follow the row's corner." },
    { name: "--tree-item-ground-inset", default: "2px", note: "How far the ground (the tint and the focus ring's box) sits in from each edge of the row: the focus ring's width, so a ring at no offset lies inside the row, which clips its label, and over no neighbour's ground. Not a derived length." },
    { name: "--tree-item-indent", default: "calc(var(--control-slot, 1.5em) + var(--control-gutter, 0.4375em))", note: "How far the group sits in: one level." },
    { name: "--tree-item-toggle-size", default: "var(--control-slot, 1.5em)" },
    { name: "--tree-item-toggle-margin", default: "var(--control-margin, 0.4375em)", note: "Between the toggle box and the row's start edge, top and bottom." },
    { name: "--tree-item-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the toggle box and the label." },
    { name: "--tree-item-label-start", default: "calc(var(--_tree-item-toggle-margin) + var(--_tree-item-toggle-size) + var(--_tree-item-gap))", note: "Where the label starts: a longer label is cut with an ellipsis at the row's end." },
    { name: "--tree-item-caret-size", default: "var(--control-icon-sm, 1em)" },
    { name: "--tree-item-caret-color", default: "var(--color-muted, dimgray)" },
    { name: "--tree-item-expanded-caret-rotate", default: "90deg" },
    { name: "--tree-item-hover-bg", default: "var(--color-hover, gainsboro)", note: "The row's ground under the pointer, where a pointer can hover; not a parent's row while one of its items is under the pointer, and not while selected or disabled." },
    { name: "--tree-item-press-bg", default: "var(--color-press, silver)", note: "The row's ground while a pointer holds it (`:active`); not while selected or disabled." },
    { name: "--tree-item-selected-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--tree-item-selected-fg", default: "var(--color-ink, black)" },
    { name: "--tree-item-disabled-fg", default: "var(--color-disabled, lightgray)" },
    { name: "--tree-item-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "Read under forced colours, where the disabled ink is replaced." },
  ],
  a11y: {
    role: "treeitem (on the element)",
    name: "Its label text.",
    keys: [
      "Right opens it when it is closed",
      "Left closes it when it is open",
    ],
    apgPattern: { name: "Tree View", url: "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/" },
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
    "The row's tint and focus ring are drawn on a ::before one --tree-item-ground-inset inside the row, so they never cover the child items and the ring is whole beside a tinted neighbour; the group is indented by one --tree-item-indent per level. Under `direction: rtl` the indent and the closed caret are mirrored.",
    "In Chromium's accessibility tree an open parent's name is its own label, without its child items' text (a reviewer's probe, once); Firefox's and WebKit's trees were not read, and no test reads it.",
    "A label wider than its row stays on one line and is cut with an ellipsis; the whole label is still its text and its name.",
    "Before the script runs, a group is drawn by the `expanded` attribute, and the toggle's room is kept.",
    "Under forced colours a disabled row's letters are drawn at the disabled opacity (--tree-item-disabled-opacity, 0.45) of the text's colour, its caret, icons and any other part of the row too, and a selected disabled row has no tint; the items under it are not dimmed by it.",
  ],
  decisions: {
    "properties.--tree-item-radius": ["D167"],
    "properties.--tree-item-ground-inset": ["D66", "L-038: a pick"],
  },
});
