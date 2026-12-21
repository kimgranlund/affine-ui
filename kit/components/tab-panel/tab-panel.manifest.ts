import { defineComponent } from '../../manifest.ts';

const example = "<ui-tabs aria-label=\"Settings\" value=\"general\"><div data-part=\"list\"><ui-tab value=\"general\">General</ui-tab><ui-tab value=\"privacy\">Privacy</ui-tab></div><ui-tab-panel value=\"general\"><p>Name and language.</p></ui-tab-panel><ui-tab-panel value=\"privacy\"><p>Who sees your profile.</p></ui-tab-panel></ui-tabs>";

/** <ui-tab-panel>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tab-panel",
  tag: "ui-tab-panel",
  class: "UITabPanel",
  base: "UIElement",
  file: "tab-panel.js",
  css: "tab-panel.css",
  kinds: ["part"],
  summary: "The content of one tab of a ui-tabs: shown while the tab with its value is selected.",
  use: "As a direct child of a ui-tabs, after its list, one per tab.",
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "The value of its tab.", purpose: "id", required: true },
  ],
  children: [
    { part: "", by: "author", what: "Its content." },
  ],
  within: ["ui-tabs"],
  effects: [],
  events: [],
  states: [
    { name: "shown", means: "Its tab is selected and it is drawn; every other panel is hidden.", reach: "the tabs element's selected tab", drive: { start: "ui-tab", keys: ["Tab"] } },
  ],
  provides: [],
  consumes: ["TabsContext"],
  tokens: ["--radius-control"],
  colors: [],
  properties: [
    { name: "--tab-panel-radius", default: "var(--radius-control, 0.625em)", note: "The corner of its focus ring." },
    { name: "--tab-panel-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--tab-panel-focus-offset", default: "0px" },
  ],
  a11y: {
    role: "tabpanel (on the element)",
    name: "Its tab, through aria-labelledby, which the tabs element writes.",
    keys: [],
    apgPattern: { name: "Tabs", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" },
    tabStops: 2,
  },
  example,
  examples: [],
  rules: [],
  counterExamples: [
    { title: "A panel outside a ui-tabs", markup: "<ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel>", breaks: "within", fix: "<ui-tabs aria-label=\"Views\"><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs>" },
  ],
  behaviour: [
    "The tabs element writes its hidden attribute: a page does not hide or show a panel itself.",
    "It is a tab stop (tabindex 0, unless the author wrote one), as the APG pattern asks of a panel whose first content does not take focus.",
    "Where scripting is on, only the first panel is drawn before the script runs; a page without scripting shows every panel.",
  ],
});
