import { defineComponent } from '../../manifest.ts';

/** <ui-icon>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "icon",
  tag: "ui-icon",
  class: "UIIcon",
  base: "UIElement",
  file: "icon.js",
  css: "icon.css",
  kinds: ["icon", "part"],
  summary: "One icon in a slot-sized box, in the weight of its size. A name is a Phosphor icon name, loaded once from a CDN, or from the @affine-ui/icons package's modules with setIconSource('module'); registerIcons() adds your own or makes one available offline.",
  use: "A symbol beside text or inside a button, input or option: a Phosphor icon by name, or the author's own svg.",
  status: "stable",
  requires: { network: [{ host: "cdn.jsdelivr.net", what: "Fetches a Phosphor icon that is not registered on the page (registerIcons), once per name and weight; with setIconSource('module') (both functions are exports of @affine-ui/kit/components/icon/icon.js) it imports @affine-ui/icons/<weight>/<name>.js instead, from what the page's import map names, else from the folder beside the kit at its version, the kit's own host (script-src governs that, not connect-src). With the default source, a CSP whose connect-src leaves the host out, or no network, leaves the element empty: set the module source or register the icons the page uses." }] },
  props: [
    { name: "name", type: "string", default: "", note: "A registered icon, else a Phosphor icon name such as magnifying-glass (the names are those of @affine-ui/icons' registry.json). With none, or one that cannot be loaded, the element draws nothing and leaves its children alone.", purpose: "id" },
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"], note: "The glyph: F, between F and S, or S, and its weight: bold, regular or light. The box is always S.", purpose: "config", valueNotes: {
      sm: "Beside text or in a dense control, where the glyph is as tall as the text: F, bold.",
      md: "The usual size, beside body text or inside a control: a glyph between F and S, regular.",
      lg: "On its own, or where the glyph fills its box: S, light.",
    } },
  ],
  children: [
    { part: "glyph", by: "element", what: "The svg it draws a registered icon in." },
    { part: "", by: "author", what: "With no name: an svg of the author's own.", accepts: ["svg"], count: "optional" },
  ],
  effects: [],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-icon-lg", "--control-icon-md", "--control-icon-sm", "--control-slot"],
  colors: [],
  properties: [
    { name: "--icon-box-size", default: "var(--control-slot, 1.5em)", note: "The side of the box. Inside a small ui-button none of the four has an effect: the button sizes its icons' box and glyph itself (--button-sm-cell-width, --button-sm-icon-glyph-size)." },
    { name: "--icon-glyph-size", default: "var(--control-icon-md, 1.25em)", note: "The side of the glyph at size md." },
    { name: "--icon-sm-glyph-size", default: "var(--control-icon-sm, 1em)", note: "The side of the glyph at size sm." },
    { name: "--icon-lg-glyph-size", default: "var(--control-icon-lg, 1.5em)", note: "The side of the glyph at size lg." },
  ],
  a11y: { role: null, name: "None: the glyph is hidden from assistive technology, and so is the element, unless something can name it or reach it: text, an img with alt, an svg title or text, an aria-label, aria-labelledby or title on it or inside it, a tabindex, a link, a button or an input inside it, or on the element a role, aria-describedby or aria-description (the glyph the element draws does not count). An aria-hidden the element did not write is the page's, in any order, and is never overwritten or removed; a page that removes it from an unnamed icon gets the element's own back. Limits: content a stylesheet generates (::before, ::after) is not seen, so an icon named only by it stays hidden; an aria-hidden=\"true\" the page writes over the element's own while the icon is out of the document is not told from it; a copy of an upgraded icon (cloneNode) carries the element's aria-hidden with no memory of it, so the copy reads it as the page's and naming the copy does not expose it. Name the control the icon sits in.", keys: [] },
  example: "<ui-icon name=\"user\"></ui-icon>",
  examples: [
    { title: "A larger icon", markup: "<ui-icon name=\"magnifying-glass\" size=\"lg\"></ui-icon>" },
    { title: "The author's own svg, with no name", markup: "<ui-icon><svg viewBox=\"0 0 256 256\" aria-hidden=\"true\"><path d=\"M128 24a104 104 0 1 0 104 104A104 104 0 0 0 128 24Z\"/></svg></ui-icon>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A size that is not one of the three", markup: "<ui-icon name=\"user\" size=\"xl\"></ui-icon>", breaks: "enum-value", fix: "<ui-icon name=\"user\" size=\"lg\"></ui-icon>" },
  ],
  behaviour: [
    "The weight follows the size attribute (WEIGHTS in icon.js): sm bold, md regular, lg light. It is read from the attribute, not from the drawn size, so an icon of size md inside a small ui-button, which draws it at the label size, is regular; write size=\"sm\" there for bold. A change of size redraws the glyph in its weight.",
    "An unregistered name is fetched once per page and weight from jsDelivr, at @phosphor-icons/core 2.1.1 (assets/bold/<name>-bold.svg, assets/regular/<name>.svg, assets/light/<name>-light.svg). Every viewer's browser makes that request, and offline the icon is blank: the box keeps its size. `settled` does not wait for an icon file.",
    "registerIcons({ name: pathData }, weight) draws a name at once with no request, at the sizes whose weight it is; registerIcons({ name: pathData }) with no weight draws it at every size, and a weight's own path wins. Path data is on a 256 grid. A page that registers its icons and turns the source off registers each weight its icons' sizes ask for, or the others draw nothing.",
    "setIconSource(base) loads <name>.svg from your own host, one file for every weight; setIconSource((name, weight) => url) for files per weight; setIconSource(null) loads nothing. `import { PHOSPHOR } from \"…/icon.js\"` is the default source, a function from a name and a weight to its file: setIconSource(PHOSPHOR) restores it.",
    "setIconSource('module') loads the module @affine-ui/icons/<weight>/<name>.js by import(), once per weight and name, and registers its exported d (only a non-empty string, and only if the name was not registered meanwhile); the page's import map or a bundler resolves the specifier where either can, else it is read from the folder beside the kit at its version (iconsBeside: @affine-ui/kit@<v> on a CDN reads @affine-ui/icons@<v>, node_modules/@affine-ui/kit the icons beside it), so a CDN page needs no import map entry for it; it makes no fetch. A failed import is not retried and draws nothing. A change of source asks again for every icon not yet drawn; a drawn icon keeps its drawing.",
    "Only the path data of a fetched file is used; its markup is never inserted. Names are lowercase letters, digits and hyphens.",
  ],
  decisions: {
    "requires.network.cdn.jsdelivr.net": ["D231"],
    "behaviour.setIconSource('module') loads the": ["D231"],
  },
});
