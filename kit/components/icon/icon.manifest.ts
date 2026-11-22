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
  summary: "One icon in a slot-sized box. A name is a Phosphor icon name, loaded once from a CDN; registerIcons() adds your own or makes one available offline.",
  props: [
    { name: "name", type: "string", default: "", note: "A registered icon, else a Phosphor icon name such as magnifying-glass. With none, or one that cannot be loaded, the element draws nothing and leaves its children alone." },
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
  properties: [
    { name: "--icon-box-size", default: "var(--slot, 1.5em)", note: "The side of the box. Inside a small ui-button none of the four has an effect: the button sizes its icons' box and glyph itself (--button-sm-icon-box-size, --button-sm-icon-glyph-size)." },
    { name: "--icon-glyph-size", default: "var(--icon-md, 1.25em)", note: "The side of the glyph at size md." },
    { name: "--icon-sm-glyph-size", default: "var(--icon-sm, 1em)", note: "The side of the glyph at size sm." },
    { name: "--icon-lg-glyph-size", default: "var(--icon-lg, 1.5em)", note: "The side of the glyph at size lg." },
  ],
  a11y: { role: null, name: "None: the glyph is hidden from assistive technology. Name the control the icon sits in.", keys: [] },
  example: "<ui-icon name=\"user\"></ui-icon>",
  notes: [
    "An unregistered name is fetched once per page from jsDelivr, at @phosphor-icons/core 2.1.1, regular weight. Every viewer's browser makes that request, and offline the icon is blank: the box keeps its size. `settled` does not wait for an icon file.",
    "registerIcons({ name: pathData }) draws a name at once with no request. Path data is on a 256 grid.",
    "setIconSource(base) loads from your own host; setIconSource((name) => url) for a weight whose files carry a suffix; setIconSource(null) loads nothing.",
    "Only the path data of a fetched file is used; its markup is never inserted. Names are lowercase letters, digits and hyphens.",
  ],
});
