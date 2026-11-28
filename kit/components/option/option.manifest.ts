import { defineComponent } from '../../manifest.ts';

/** <ui-option>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "option",
  tag: "ui-option",
  class: "UIOption",
  base: "UIElement",
  file: "option.js",
  css: "option.css",
  kinds: ["option", "part"],
  summary: "One choice in the list of a ui-select or in a ui-listbox. Selected is whether the list's value names it; active is whether the list names it as the active option.",
  use: "One choice in the list of a ui-select or in a ui-listbox.",
  status: "stable",
  props: [
    { name: "value", type: "string", default: "", note: "What the select's or listbox's value becomes when this option is picked or selected. Without a value attribute it is the option's trimmed text, as a native option's is, and follows the text; write value=\"\" for an empty value.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Cannot be picked, selected by a key or a click, or made active, and is muted. The select's choice of a first or fallback option skips it; one that is chosen or selected and then disabled stays so.", purpose: "state" },
  ],
  within: ["ui-select > [data-part=list]", "ui-listbox", "ui-combobox > [data-part=list]"],
  children: [
    { part: "", by: "author", what: "The label: text, optionally with one leading ui-icon. A select shows this text in its box when the option is chosen; typeahead in either list matches it.", accepts: ["text", "icon"], count: "many" },
    { part: "label", by: "author", what: "Optional, before the end part: a span holding the label text, so that the label ends in an ellipsis before the end part, which keeps its whole width at the row's end. Write it whenever the row has an end part; a row with no end part needs none. `label` and the value taken from the text read it.", accepts: ["text"] },
    { part: "end", by: "author", what: "Optional, last: a span at the row's end, after the label, holding a shortcut (kbd.kbd elements) or a note, in the option's own colour (block-command mutes it). It is not the label: the option's value taken from its text, its `label` and a combobox's filter leave it out, and the option writes aria-hidden=\"true\" on it unless the author wrote aria-hidden, so the option is named by its label alone. Made for a combobox's list (the command palette); a select's box and typeahead and a listbox's typeahead leave it out too.", accepts: ["text"] },
  ],
  effects: [],
  events: [],
  states: [
    { name: "selected", means: "The list's value names it: in a select the first of two options with the same value, in a listbox both. Its text is weight 500; a select shows it in its box, a listbox gives the row its selected ground.", reach: "the list's value: in a select a pick, a write, or, with no value and no placeholder, being the first enabled option; in a listbox a key, a click, a write or the value attribute" },
    { name: "active", means: "It is the option the list names as active, the one aria-activedescendant points at: in a select the row is tinted, in a listbox it is ringed.", reach: "in a select only while the list is open: opening starts on the chosen option, or on none, then the keys or a pointer moving over it; in a listbox only while it has focus: focus starts on the selected option, else the first, then the keys or a click" },
    { name: "disabled", means: "Cannot be picked or made active; its text is muted.", reach: "the disabled attribute" },
  ],
  provides: [],
  consumes: ["SelectContext"],
  tokens: ["--control-height", "--gutter", "--margin", "--nested-radius", "--slot"],
  colors: ["--color-ink", "--color-muted", "--color-tint"],
  properties: [
    { name: "--option-height", default: "var(--control-height, 2.375em)" },
    { name: "--option-gap", default: "var(--gutter, 0.4375em)", note: "Between an icon and the text, and between the label and an end part." },
    { name: "--option-end-gap", default: "calc(var(--margin, 0.4375em) / 2)", note: "Between the items of an end part (the key caps of a shortcut), which are centred on the row's middle." },
    { name: "--option-padding-inline", default: "var(--margin, 0.4375em)" },
    { name: "--option-radius", default: "var(--nested-radius, 0.1875em)" },
    { name: "--option-fg", default: "var(--color-ink, black)" },
    { name: "--option-active-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--option-disabled-fg", default: "var(--color-muted, dimgray)" },
    { name: "--option-selected-font-weight", default: "500" },
    { name: "--option-icon-size", default: "var(--slot, 1.5em)", note: "The room the leading ui-icon takes before the text: its box. Set it with the icon's own --icon-box-size." },
  ],
  a11y: { role: "option (on the element, with aria-selected and aria-disabled)", name: "Its text.", keys: ["None of its own: the select handles the keys"] },
  example: "<ui-option value=\"eu\">Europe</ui-option>",
  examples: [
    { title: "Options with an end part: a shortcut and a note, in a combobox's list", markup: "<ui-combobox aria-label=\"Command\"><div data-part=\"list\"><ui-option value=\"save\"><span data-part=\"label\">Save</span><span data-part=\"end\"><kbd class=\"kbd\">Ctrl</kbd> <kbd class=\"kbd\">S</kbd></span></ui-option><ui-option value=\"report\"><span data-part=\"label\">Quarterly report</span><span data-part=\"end\">Finance</span></ui-option></div></ui-combobox>" },
    { title: "A disabled option, and one with an icon", markup: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\"><ui-icon name=\"globe\"></ui-icon>Europe</ui-option><ui-option value=\"us\" disabled>United States</ui-option></div></ui-select>" },
  ],
  rules: [
    { id: "needs-text", text: "An option is named by its text alone: write the label inside it." },
  ],
  counterExamples: [
    { title: "An option outside a select's list", markup: "<div><ui-option value=\"eu\">Europe</ui-option></div>", breaks: "within", fix: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\">Europe</ui-option></div></ui-select>" },
    { title: "An option with no text", markup: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\"></ui-option></div></ui-select>", breaks: "needs-text", fix: "<ui-select aria-label=\"Region\"><div data-part=\"list\"><ui-option value=\"eu\">Europe</ui-option></div></ui-select>" },
  ],
  behaviour: [
    "Write it inside the select's list part or inside a ui-listbox, at any depth. It has an id if you gave none: the list's aria-activedescendant names it.",
    "The row is one control tall with its text one margin in, so the list's text lines up with the box's text. The corner is the nested radius. The active row is tinted and the selected row is weight 500. Text longer than the list is cut with an ellipsis on its one line; its value, name and the text a select shows stay whole.",
    "With a leading ui-icon the row's text sits after the icon and a gutter (35 at 14px), where a box with an icon has its text at 30: the two do not line up.",
    "An end part sits at the row's end, one gap after the label, in the option's colour, whole and fixed at the end edge. The row is then a flex row, whose bare text is an anonymous item that no ellipsis reaches: write the label in a span marked data-part=\"label\", which shrinks and ends in an ellipsis, so the end part never covers it. Text outside a label part in such a row is clipped at the row's padding. `label` (a property) is the label part's text, or the text less the end part's; a select's box and typeahead, a listbox's typeahead, a combobox's filter and the value taken from the text all leave the end part out; with no value attribute the value is the label.",
    "A mouse makes a row active only when it moves: a list that scrolls under a still mouse does not. A touch or pen event makes it active when its coordinates changed. In a select one option at most is selected, the one its value names, and of two options with the same value the first; in a listbox every option whose value is selected reads selected, two with the same value both. In a listbox a mouse moving over a row changes nothing.",
  ],
});
