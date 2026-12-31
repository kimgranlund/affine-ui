import { defineBlock } from '../../manifest.ts';

/** <block-jig>, the tuning jig. Consuming and authoring rules: ../CONTEXT.md; the jig's own contract: jig/CONTEXT.md. */
export default defineBlock({
  id: "jig",
  tag: "block-jig",
  class: "BlockJig",
  base: "UIElement",
  file: "jig.js",
  view: "jig.view.js",
  css: "jig.css",
  level: "page",
  summary: "The live panel that tunes the system's constants against the real components and hands back a change set.",
  use: "For the page that tunes the system's constants against the real components and hands back a change set: the jig, and the site's Tune.",
  status: "experimental",
  props: [
    { name: "sha256", type: "string", default: "", note: "The hash of the host tokens: the base a change set is made against. The build stamps it." },
    { name: "version", type: "string", default: "", note: "The package version of that base. The build stamps it." },
  ],
  children: [
    { part: "panel", by: "author", what: "The panel: an aside with data-jig=\"system\" holding the dials, read-outs, Solve and the change-set menu, by the ids the script looks up." },
    { part: "stage", by: "author", what: "The stage: a main holding <div id=\"host\" data-jig-canvas>, which the block fills with the canvas." },
    { part: "homes", by: "author", what: "A <script type=\"application/json\">: which stylesheet declares each constant, by its custom property." },
    { part: "themes", by: "author", what: "A <script type=\"application/json\">: the registry's themes, Affine first, each { id, name, sentence, attrs }: the options of the theme picker. The build stamps it." },
  ],
  regions: [
    { part: "panel", required: true, what: "The panel markup (jig/jig.src.html): data-jig=\"system\", the dials' containers, the Solve ui-select and ui-number, the menu." },
    { part: "stage", required: true, what: "Holds the canvas, <div id=\"host\" data-jig-canvas>; the block writes everything inside it." },
    { part: "homes", required: true, what: "JSON, { \"--prop\": \"tokens/<group>/<file>\" }: the home of each change. Missing or invalid, every home reads tokens/." },
    { part: "themes", required: false, what: "JSON, [{ id, name, sentence, attrs }]: the themes the picker lists. The page's stylesheet carries each theme's file under .host[data-affine-theme] and the root (the build writes both). Missing or invalid, the picker lists none. Affine is a theme without it, so the block always accepts its own export. Under another theme a change set names it and applies to its file." },
  ],
  uses: {
    components: ["button", "card", "checkbox", "field", "icon", "input", "join", "number", "option", "radio", "radio-group", "select", "slider", "stack", "switch", "textarea"],
    patterns: [],
  },
  private: [],
  events: [
    { name: "copied", when: "The change set is on the clipboard, by Copy as prompt or Copy JSON. Bubbles, composed, cancelable (this.emit; cancelling changes nothing); no detail." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [],
  a11y: { role: null, name: "None: the panel is an aside the page names, the stage a main.", keys: ["Ctrl or Cmd Z, and with Shift, undo and redo a dial, except while typing in a ui-input or ui-textarea; in a number box they undo the dial"] },
  example: "<block-jig sha256=\"…\" version=\"…\"><aside data-part=\"panel\" class=\"jig\" data-jig=\"system\">…</aside><main data-part=\"stage\" class=\"stage\"><div id=\"host\" data-jig-canvas></div></main><script type=\"application/json\" data-part=\"homes\">{}</script></block-jig>",
  notes: [
    "The theme picker applies a theme as a page would, data-affine-theme on the root and on the canvas (and its material on the canvas): the dials start from that theme's constants, and picking one keeps a dial the user moved and the overrides, gives an unmoved dial the new theme's value, and is one step Undo reverses. A change set's context.theme names it; an unknown id is refused. Faces are not applied (no request). The theme's colour reaches the whole page, panel included, since the roles are declared on the root.",
    "It sets window.jig = { changeSet, importSet } on connect; jig/CONTEXT.md states what they return.",
    "With no panel or no stage it does nothing: no icons registered, no window.jig, no listener.",
    "Its look is its page's: jig.css is display: contents, so the regions are the page's grid items; the palette, faces and panel CSS stay in jig/jig.src.html.",
    "It looks its parts up by id in the document, so a page holds one block-jig.",
    "A reconnect (the block out of the document for a task or longer, then back) starts again from the base: the dials, the history, the change set, the view, the note, the label and the Solve target begin anew. A typed Solve goal, the status line and the import box keep what they held. A remove and insert within one task is a move and restarts nothing. The collapsed panel and the open tab are read back from localStorage and the hash.",
    "It writes the panel's collapsed state on body (class jig-off) and in localStorage, and the open tab in location.hash, as the page did.",
  ],
  decisions: {
    "regions.themes": ["D101"],
  },
});
