import { defineComponent } from '../../manifest.ts';

/** <ui-select>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "select",
  tag: "ui-select",
  class: "UISelect",
  base: "UIElement",
  file: "select.js",
  css: "select.css",
  level: "control",
  summary: "The box around a native select the author writes: an optional leading icon, the chosen option, and a chevron. The select covers the box, so picking, keys and the open list are the browser's own.",
  props: [],
  children: [
    { part: "input", by: "author", what: "A native select marked data-part=\"input\". It is the author's native control: it carries the name, the options, the value and every constraint, and takes part in the form by itself." },
    { part: "", by: "author", what: "Before the select: one ui-icon, which says what kind of value it is." },
    { part: "chevron", by: "element", what: "A span holding a caret-up-down svg (Phosphor), at the end, aria-hidden. An author may write their own instead." },
  ],
  events: [
    { name: "input", when: "The native select's own." },
    { name: "change", when: "The native select's own." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--icon-md", "--inset", "--margin", "--slot", "--text-edge"],
  colors: ["--color-bad", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "combobox (the native select)", name: "A ui-field around it, a label element, or aria-label on the select.", keys: ["The browser's own for a select"] },
  example: "<ui-select><ui-icon name=\"house\"></ui-icon><select data-part=\"input\" name=\"region\" required><option value=\"\" disabled selected>Choose a region</option><option value=\"eu\">Europe</option><option value=\"us\">United States</option></select></ui-select>",
  notes: [
    "The box reads the select's own state: :disabled, :user-invalid and focus. Disable or constrain the select, not the box.",
    "The select covers the box inside the border. The icon is under it and the chevron takes no pointer events, so a press anywhere in the box opens the list.",
    "Text sits two margins from the start, or M + S + G after an icon. The chevron is a slot box with an md glyph, one margin from the end, and text stops one gutter before it.",
    "A placeholder is the select's first option with an empty value: write it disabled and selected. While it is chosen the text is muted. With required, choosing it is valueMissing, as the browser defines. A disabled option is not submitted.",
    "The options in the open list are ink, not muted. The list itself is the browser's and is not styled.",
    "No multiple and no size: a list box is a different control.",
    "Not in ui-join yet: join.css does not let it grow, and its corners do not read --radius-start or --radius-end.",
  ],
});
