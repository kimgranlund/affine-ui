import { defineComponent } from '../../manifest.ts';

/** <ui-icon>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "icon",
  tag: "ui-icon",
  class: "UIIcon",
  base: "UIElement",
  file: "icon.js",
  css: "icon.css",
  level: "part",
  summary: "One icon in a slot-sized box. Icons are registered once with registerIcons().",
  props: [
    { name: "name", type: "string", default: "", note: "A registered icon. With none, the element draws nothing and leaves its children alone." },
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"], note: "The glyph: F, between F and S, or S. The box is always S." },
  ],
  children: [
    { part: "glyph", by: "element", what: "The svg it draws a registered icon in." },
    { part: "", by: "author", what: "With no name: an svg of the author's own." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--icon-lg", "--icon-md", "--icon-sm", "--slot"],
  colors: [],
  a11y: { role: null, name: "None: the glyph is hidden from assistive technology. Name the control the icon sits in.", keys: [] },
  example: "<ui-icon name=\"user\"></ui-icon>",
  notes: [],
});
