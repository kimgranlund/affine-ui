import { defineComponent } from '../../manifest.ts';

const example = "<ui-tabs aria-label=\"Settings\" value=\"general\"><div data-part=\"list\"><ui-tab value=\"general\">General</ui-tab><ui-tab value=\"privacy\">Privacy</ui-tab><ui-tab value=\"billing\">Billing</ui-tab></div><ui-tab-panel value=\"general\"><p>Name and language.</p></ui-tab-panel><ui-tab-panel value=\"privacy\"><p>Who sees your profile.</p></ui-tab-panel><ui-tab-panel value=\"billing\"><p>Plan and invoices.</p></ui-tab-panel></ui-tabs>";

/** <ui-tab>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tab",
  tag: "ui-tab",
  class: "UITab",
  base: "UIElement",
  file: "tab.js",
  css: "tab.css",
  kinds: ["option", "control"],
  summary: "One tab in the list of a ui-tabs: selected while the tabs element's value is its own.",
  use: "Inside the list part of a ui-tabs, one per panel.",
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "What the tabs element's value becomes when it is selected; its panel is the ui-tab-panel with the same value.", purpose: "id", required: true },
    { name: "disabled", type: "boolean", default: false, note: "Skipped by the keys, never selected or focused by a click, and dimmed.", purpose: "state" },
  ],
  children: [
    { part: "", by: "author", what: "Its label.", accepts: ["text", "icon"], count: "many" },
  ],
  within: ["ui-tabs > [data-part=list]"],
  effects: [],
  events: [],
  states: [
    { name: "selected", means: "The tabs element's selected tab: it takes the tint ground and the ink colour.", reach: "the tabs element's value: a key, a click, an action or the value written" },
    { name: "disabled", means: "Skipped and never selected; dimmed.", reach: "the disabled attribute, or a disabled ui-tabs" },
  ],
  provides: [],
  consumes: ["TabsContext"],
  tokens: ["--control-height", "--radius-control", "--control-disabled-opacity", "--type-line-body", "--type-body", "--control-text-edge"],
  colors: ["--color-hover", "--color-ink", "--color-muted", "--color-press", "--color-tint"],
  properties: [
    { name: "--tab-min-height", default: "var(--control-height, 2.375em)" },
    { name: "--tab-font-size", default: "var(--type-body, 1em)", note: "Its text size, its own, so the context around the tabs gives no size to it." },
    { name: "--tab-line-height", default: "var(--type-line-body, 1.5em)", note: "One line sits in the middle of the row." },
    { name: "--tab-padding-inline", default: "var(--control-text-edge, 0.875em)", note: "Two margins from each end to the text." },
    { name: "--tab-radius", default: "var(--radius-control, 0.625em)", note: "The corner of its ground and its focus ring." },
    { name: "--tab-fg", default: "var(--color-muted, dimgray)", note: "A tab that is not selected." },
    { name: "--tab-selected-fg", default: "var(--color-ink, black)" },
    { name: "--tab-selected-bg", default: "var(--color-tint, paleturquoise)" },
    { name: "--tab-hover-bg", default: "var(--color-hover, gainsboro)", note: "The ground under the pointer, where a pointer can hover (`@media (hover: hover)`); not while selected or disabled." },
    { name: "--tab-press-bg", default: "var(--color-press, silver)", note: "The ground while a pointer holds it (`:active`); not while selected or disabled." },
    { name: "--tab-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--tab-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--tab-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)" },
  ],
  a11y: {
    role: "tab (on the element), owned by the list part's tablist",
    name: "Its text.",
    keys: ["A tab a key moves to takes the selection and the one tab stop"],
    apgPattern: { name: "Tabs", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" },
    tabStops: 2,
    keymap: [
      { says: "A tab a key moves to takes the selection and the one tab stop", start: "tab", keys: ["ArrowRight"], expect: { attrs: { "ui-tab[value=privacy]": { "aria-selected": "true", tabindex: "0" }, "ui-tab[value=general]": { "aria-selected": "false", tabindex: "-1" } }, states: { "ui-tab[value=privacy]:state(selected)": true, "ui-tab[value=general]:state(selected)": false }, changes: 1 } },
    ],
  },
  example,
  examples: [
    { title: "A disabled tab", markup: example.replace('<ui-tab value="privacy">', '<ui-tab value="privacy" disabled>') },
  ],
  rules: [],
  counterExamples: [
    { title: "A tab outside a tabs list", markup: "<ui-tab value=\"a\">A</ui-tab>", breaks: "within", fix: "<ui-tabs aria-label=\"Views\"><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs>" },
  ],
  behaviour: [
    "It writes aria-selected (inside a ui-tabs) and aria-disabled; the tabs element writes its tabindex (roving), its id and aria-controls.",
    "A hidden tab is not drawn: it is never focused or selected.",
    "Under forced colours the selected tab has a line along its top and its bottom.",
  ],
  decisions: {
    "properties.--tab-focus-offset": ["D66"],
  },
});
