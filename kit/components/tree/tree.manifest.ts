import { defineComponent } from '../../manifest.ts';

const files = "<ui-tree aria-label=\"Files\" value=\"docs\"><ui-tree-item value=\"docs\">Docs<div data-part=\"group\"><ui-tree-item value=\"guide\">Guide</ui-tree-item><ui-tree-item value=\"api\">API</ui-tree-item></div></ui-tree-item><ui-tree-item value=\"readme\">Readme</ui-tree-item><ui-tree-item value=\"license\">License</ui-tree-item></ui-tree>";
const open = files.replace('<ui-tree-item value="docs">', '<ui-tree-item value="docs" expanded>');

/** <ui-tree>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tree",
  tag: "ui-tree",
  class: "UITree",
  base: "UIElement",
  file: "tree.js",
  css: "tree.css",
  kinds: ["control"],
  summary: "A hierarchy of ui-tree-item, one tab stop, from which one item is selected: the APG tree view, single-select.",
  use: "A hierarchy a person opens level by level and picks one item from: files, a table of contents, nested categories.",
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "The value of the selected item; empty selects none.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "No tab stop; nothing moves, opens or selects, and every item reads as disabled.", purpose: "state" },
  ],
  children: [
    { part: "", by: "author", what: "The top-level ui-tree-item elements; their children sit in each item's group part.", accepts: ["option"], count: "many" },
  ],
  effects: [
    { on: "part", does: "Writes aria-level, aria-setsize and aria-posinset on every item, selects the item whose value equals its own, and makes one item active (aria-activedescendant on the tree, :state(active) on the item)" },
  ],
  events: [
    { name: "beforechange", when: "Before each new value from a gesture or an action. `detail: { key, value, previous, reason, source, event }`, reason `item-press` (Enter, Space or a click) or `imperative` (select, setValue). Cancel it to refuse: the value stays and the active item stays where the key or click moved it. An item's own beforechange for `expanded` also bubbles through the tree: read event.target.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When an item is selected, by a person, select(), setValue() or an agent; also, bubbling from an item, when one opens or closes." },
    { name: "change", when: "As input." },
  ],
  states: [
    { name: "disabled", means: "Takes no key or click; every item reads as disabled.", reach: "the disabled attribute" },
    { name: "empty", means: "No item can be active (there is none, or none is enabled and visible): with visible focus the tree draws the focus ring on itself.", reach: "set by the element, from its items" },
  ],
  provides: ["TreeContext"],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [
    { name: "--tree-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn on the active item's row while the tree has visible focus." },
    { name: "--tree-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
  ],
  a11y: {
    role: "tree (on the element)",
    name: "aria-label or aria-labelledby on the element.",
    keys: [
      "Down and Up move to the next and previous visible item",
      "Home and End move to the first and last visible item",
      "Right opens a closed item, or moves to its first child",
      "Left closes an open item, or moves to its parent",
      "Enter and Space select the active item",
      "A letter moves to the first visible item whose label starts with what was typed; the same letter again steps to the next",
    ],
    apgPattern: { name: "Tree View", url: "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/" },
    tabStops: 1,
    keymap: [
      { says: "Down and Up move to the next and previous visible item", start: "tab", keys: ["ArrowDown"], expect: { active: "ui-tree-item[value=readme]", changes: 0 } },
      { says: "Down and Up move to the next and previous visible item", start: "tab", before: ["End"], keys: ["ArrowUp"], expect: { active: "ui-tree-item[value=readme]", changes: 0 } },
      { says: "Home and End move to the first and last visible item", start: "tab", keys: ["End"], expect: { active: "ui-tree-item[value=license]" } },
      { says: "Home and End move to the first and last visible item", start: "tab", before: ["End"], keys: ["Home"], expect: { active: "ui-tree-item[value=docs]" } },
      { says: "Right opens a closed item, or moves to its first child", start: "tab", keys: ["ArrowRight"], expect: { attrs: { "ui-tree-item[value=docs]": { "aria-expanded": "true" } }, changes: 1 } },
      { says: "Right opens a closed item, or moves to its first child", markup: open, start: "tab", keys: ["ArrowRight"], expect: { active: "ui-tree-item[value=guide]", changes: 0 } },
      { says: "Left closes an open item, or moves to its parent", markup: open, start: "tab", keys: ["ArrowLeft"], expect: { attrs: { "ui-tree-item[value=docs]": { "aria-expanded": "false" } }, changes: 1 } },
      { says: "Left closes an open item, or moves to its parent", markup: open, start: "tab", before: ["ArrowRight"], keys: ["ArrowLeft"], expect: { active: "ui-tree-item[value=docs]", attrs: { "ui-tree-item[value=docs]": { "aria-expanded": "true" } } } },
      { says: "Enter and Space select the active item", start: "tab", before: ["ArrowDown"], keys: ["Enter"], expect: { attrs: { "ui-tree-item[value=readme]": { "aria-selected": "true" }, "ui-tree-item[value=docs]": { "aria-selected": "false" } }, changes: 1 } },
      { says: "Enter and Space select the active item", start: "tab", before: ["End"], keys: ["Space"], expect: { attrs: { "ui-tree-item[value=license]": { "aria-selected": "true" } }, changes: 1 } },
      { says: "A letter moves to the first visible item whose label starts with what was typed; the same letter again steps to the next", start: "tab", keys: ["l"], expect: { active: "ui-tree-item[value=license]", changes: 0 } },
    ],
  },
  example: files,
  examples: [
    { title: "A tree with an open item and a disabled item", markup: open.replace('<ui-tree-item value="license">', '<ui-tree-item value="license" disabled>') },
  ],
  rules: [
    { id: "needs-name", text: "A tree has no name of its own: give it aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A tree inside a link", markup: "<a href=\"/files\"><ui-tree aria-label=\"Files\"><ui-tree-item value=\"a\">A</ui-tree-item></ui-tree></a>", breaks: "nested-interactive", fix: "<ui-tree aria-label=\"Files\"><ui-tree-item value=\"a\">A</ui-tree-item></ui-tree>" },
    { title: "A tree with no name", markup: "<ui-tree><ui-tree-item value=\"a\">A</ui-tree-item></ui-tree>", breaks: "needs-name", fix: "<ui-tree aria-label=\"Files\"><ui-tree-item value=\"a\">A</ui-tree-item></ui-tree>" },
  ],
  behaviour: [
    "Focus stays on the tree (roving in active mode, no wrap): the active item carries :state(active) and is named by aria-activedescendant; an item with no id is given one.",
    "Only visible items are reached: an item under a collapsed item, or hidden, or in a hidden group part, is skipped by the keys and by typeahead. When the active item is hidden or an item above it closes, its nearest visible ancestor is active; with none, the selected item, else the first enabled visible item.",
    "Every way the active item changes (a key, a letter, a click, select or setValue) scrolls its row into view: each scrolling box around it, then the page, by the least that shows it.",
    "A pointer's click is placed by its height: a click in a group's indent beside a child selects the child; a click on a leaf's empty toggle box selects the leaf.",
    "Selection does not follow the keys: Enter, Space or a click selects. A disabled item is skipped, never selected and never opened.",
    "Items added or removed after connect get their level, set size and position when the tree's settled resolves.",
  ],
  decisions: {
    "properties.--tree-focus-offset": ["D66"],
  },
});
