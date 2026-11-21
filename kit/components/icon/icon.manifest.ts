import { defineComponent } from '../../manifest.ts';

/** <ui-icon>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "icon",
  tag: "ui-icon",
  class: "UIIcon",
  base: "UIElement",
  file: "icon.js",
  level: "part",
  summary: "One icon in a slot-sized box. The box is always S square; the glyph is sm (F), md or lg (S).",
  props: [
    { name: "name", type: "string", default: "", note: "A name registered with registerIcons()." },
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"] },
  ],
  slots: [
  ],
  events: [
  ],
  states: [],
  parts: [],
  provides: [],
  consumes: [],
  tokens: ["--icon-lg", "--icon-md", "--icon-sm", "--slot"],
  colors: [],
  a11y: { role: null, name: "Decorative: the svg is aria-hidden. Name the control that holds it.", keys: [] },
  example: "<ui-icon name=\"user\" size=\"md\"></ui-icon>",
  notes: ["Register icons once: registerIcons(phosphor), or your own { name: pathData } on a 256 grid."],
});
