import { defineComponent } from '../../manifest.ts';

const tab = (v: string, t: string, extra = '') => `<ui-tab value="${v}"${extra}>${t}</ui-tab>`;
const panel = (v: string, t: string) => `<ui-tab-panel value="${v}"><p>${t}</p></ui-tab-panel>`;
const tabs = (attrs = '', privacy = '') => `<ui-tabs aria-label="Settings" value="general"${attrs}><div data-part="list">${tab('general', 'General')}${tab('privacy', 'Privacy', privacy)}${tab('billing', 'Billing')}</div>${panel('general', 'Name and language.')}${panel('privacy', 'Who sees your profile.')}${panel('billing', 'Plan and invoices.')}</ui-tabs>`;
const example = tabs();
const at = (v: string) => `ui-tab[value=${v}]`;
const picked = (v: string) => ({ [at(v)]: { "aria-selected": "true" }, [`ui-tab-panel[value=${v}]`]: { hidden: null } });

const VERTICAL = "With orientation vertical, Down and Up move in place of Right and Left, wrapping, and Home and End go to the ends";
const MANUAL = "With activation manual, Right, Left, Home and End move focus alone, and Tab goes on to the shown panel";

/** <ui-tabs>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tabs",
  tag: "ui-tabs",
  class: "UITabs",
  base: "UIElement",
  file: "tabs.js",
  css: "tabs.css",
  kinds: ["control"],
  summary: "A row of ui-tab over the ui-tab-panel of the selected one, or a column beside it, one tab stop: the WAI-ARIA tabs pattern, with automatic or manual activation.",
  use: "Several views of one subject, one shown at a time, where a person switches between them often: the sections of a settings page, the formats of one result.",
  avoid: [
    { when: "The person compares the views side by side", instead: "ul.grid", why: "Tabs show one panel at a time, so two views are never in sight together." },
    { when: "The pick is one answer, held as a value of a form, and shows no panel of its own", instead: "ui-radio-group", why: "Tabs hold no form value: each tab shows its panel, and the rest are hidden." },
  ],
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "The value of the selected tab. Reads the selected tab's value: when no drawn, enabled tab has the value written, the first drawn, enabled tab is selected, and the written value is kept for a tab that later matches.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "No tab stop among its tabs; nothing moves or selects, and every tab reads as disabled. The shown panel stays.", purpose: "state" },
    { name: "activation", type: "enum", default: "automatic", values: ["automatic", "manual"], note: "Whether the arrow keys, Home and End select the tab they reach, or only move focus to it.", purpose: "config", valueNotes: {
      automatic: "A move selects: the panel follows the keys. For panels that are already on the page.",
      manual: "A move only moves focus, and Enter, Space or a click selects: for a panel that is fetched or slow to draw, so that passing over a tab asks for nothing.",
    } },
    { name: "orientation", type: "enum", default: "horizontal", values: ["horizontal", "vertical"], note: "Where the list is and which arrow keys move in it. Vertical also writes aria-orientation on the list.", purpose: "config", valueNotes: {
      horizontal: "A row over the panel, which scrolls sideways when the tabs do not fit: Right and Left move.",
      vertical: "A column at the inline start, as wide as its longest tab, with the panel beside it: Down and Up move. For 6 tabs or more, or labels of 3 words or more, as on a settings page. The column stays at every width: at 22px text a label of 7 characters makes it 158px wide and one of 17 characters 250px.",
    } },
  ],
  children: [
    { part: "list", by: "author", what: "The row of ui-tab elements, first. It gets role tablist (unless it has a role) and the element's aria-label or aria-labelledby (unless it has its own).", accepts: ["option"], count: "many", order: "first" },
    { part: "", by: "author", what: "The ui-tab-panel elements, after the list: each belongs to the tab with its value.", accepts: ["part"], count: "many" },
  ],
  effects: [
    { on: "option", does: "Selects one drawn, enabled tab (aria-selected, :state(selected)), gives it the one tab stop, and writes aria-controls on each tab with a panel; makes ids where there are none." },
    { on: "part", does: "Shows the selected tab's panel and hides every other (their hidden attribute), and writes aria-labelledby on each panel, naming its tab." },
  ],
  events: [
    { name: "beforechange", when: "Before each new value from a key, a click or an action. `detail: { key, value, previous, reason, source, event }`, key `value`, reason `list-navigation` (Left, Right, Home, End; none with activation manual, where they propose nothing), `item-press` (a click on a tab, or Enter or Space on one) or `imperative` (select, setValue). Cancel it to refuse: the selected tab, its panel and the tab stop stay; after a key, focus stays on the tab the key moved to. Never for a property write.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When a tab is selected by a person, select(), setValue() or an agent; and when the selected tab is removed, hidden, disabled or given another value and another tab is selected (no beforechange: the tab is gone, so it cannot be refused)." },
    { name: "change", when: "As input, after it." },
  ],
  states: [
    { name: "disabled", means: "Takes no key or click; every tab reads as disabled.", reach: "the disabled attribute" },
  ],
  provides: ["TabsContext"],
  consumes: [],
  tokens: ["--control-border", "--control-gutter", "--control-margin"],
  colors: ["--color-line"],
  properties: [
    { name: "--tabs-gap", default: "var(--control-margin, 0.4375em)", note: "Between the list and the shown panel." },
    { name: "--tabs-list-gap", default: "var(--control-gutter, 0.4375em)", note: "Between two tabs." },
    { name: "--tabs-list-padding-block-end", default: "var(--control-margin, 0.4375em)", note: "Between the tabs and the line under them, at least --tabs-list-ring-room." },
    { name: "--tabs-list-border-width", default: "var(--control-border, 1px)", note: "The line under the list." },
    { name: "--tabs-list-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--tabs-list-ring-room", default: "2px", note: "The list's padding at its start and sides, and the least at its end: the focus ring's width, so a tab's ring at no offset is whole inside the list, which scrolls sideways. Not a derived length." },
  ],
  a11y: {
    role: "tablist (on the list part); the element itself has none and passes its name to the list",
    name: "aria-label or aria-labelledby on the element, copied to the list; each tab is named by its text, each panel by its tab.",
    keys: [
      "Right and Left move to the next and previous enabled tab, wrapping, and select it",
      "Under right-to-left, Left moves to the next tab and Right to the previous",
      "Home and End move to the first and last enabled tab and select it",
      "Tab moves from the selected tab into its panel",
      "Enter and Space select a focused tab that is not selected",
      MANUAL,
      VERTICAL,
    ],
    apgPattern: { name: "Tabs", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" },
    tabStops: 2,
    keymap: [
      { says: "Right and Left move to the next and previous enabled tab, wrapping, and select it", start: "tab", keys: ["ArrowRight"], expect: { focus: at('privacy'), attrs: { ...picked('privacy'), "ui-tab-panel[value=general]": { hidden: "" } }, changes: 1 } },
      { says: "Right and Left move to the next and previous enabled tab, wrapping, and select it", start: "tab", keys: ["ArrowLeft"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      { says: "Right and Left move to the next and previous enabled tab, wrapping, and select it", start: "tab", before: ["ArrowLeft"], keys: ["ArrowRight"], expect: { focus: at('general'), attrs: picked('general'), changes: 1 } },
      { says: "Right and Left move to the next and previous enabled tab, wrapping, and select it", markup: tabs('', ' disabled'), start: "tab", keys: ["ArrowRight"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      { says: "Under right-to-left, Left moves to the next tab and Right to the previous", markup: tabs(' dir="rtl"'), start: "tab", keys: ["ArrowLeft"], expect: { focus: at('privacy'), attrs: picked('privacy'), changes: 1 } },
      { says: "Under right-to-left, Left moves to the next tab and Right to the previous", markup: tabs(' dir="rtl"'), start: "tab", keys: ["ArrowRight"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      { says: "Home and End move to the first and last enabled tab and select it", start: "tab", keys: ["End"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      { says: "Home and End move to the first and last enabled tab and select it", start: "tab", before: ["End"], keys: ["Home"], expect: { focus: at('general'), attrs: picked('general'), changes: 1 } },
      { says: "Tab moves from the selected tab into its panel", start: "tab", before: ["ArrowRight"], keys: ["Tab"], expect: { focus: "ui-tab-panel[value=privacy]", changes: 0 } },
      { says: "Enter and Space select a focused tab that is not selected", start: at('privacy'), keys: ["Enter"], expect: { focus: at('privacy'), attrs: picked('privacy'), changes: 1 } },
      { says: "Enter and Space select a focused tab that is not selected", start: at('billing'), keys: ["Space"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      ...([["ArrowRight", 'privacy'], ["ArrowLeft", 'billing'], ["End", 'billing']] as const).map(([key, to]) => ({ says: MANUAL, markup: tabs(' activation="manual"'), start: "tab", keys: [key], expect: { focus: at(to), attrs: picked('general'), changes: 0 } })),
      { says: MANUAL, markup: tabs(' activation="manual"'), start: "tab", before: ["End"], keys: ["Home"], expect: { focus: at('general'), attrs: picked('general'), changes: 0 } },
      { says: MANUAL, markup: tabs(' activation="manual"').replace('value="general"', 'value="billing"'), start: "tab", before: ["Home"], keys: ["Tab"], expect: { focus: "ui-tab-panel[value=billing]", changes: 0 } },
      { says: "Enter and Space select a focused tab that is not selected", markup: tabs(' activation="manual"'), start: "tab", before: ["ArrowRight"], keys: ["Enter"], expect: { focus: at('privacy'), attrs: picked('privacy'), changes: 1 } },
      { says: "Enter and Space select a focused tab that is not selected", markup: tabs(' activation="manual"'), start: "tab", before: ["End"], keys: ["Space"], expect: { focus: at('billing'), attrs: picked('billing'), changes: 1 } },
      ...([["ArrowDown", 'privacy'], ["ArrowUp", 'billing'], ["End", 'billing']] as const).map(([key, to]) => ({ says: VERTICAL, markup: tabs(' orientation="vertical"'), start: "tab", keys: [key], expect: { focus: at(to), attrs: picked(to), changes: 1 } })),
      { says: VERTICAL, markup: tabs(' orientation="vertical"'), start: "tab", before: ["End"], keys: ["Home"], expect: { focus: at('general'), attrs: picked('general'), changes: 1 } },
    ],
  },
  example,
  examples: [
    { title: "A disabled tab", markup: tabs('', ' disabled') },
    { title: "The whole set disabled", markup: tabs(' disabled') },
    { title: "Each panel is fetched: the keys move, Enter or Space selects", markup: tabs(' activation="manual"') },
    { title: "Beside the panel: a column of tabs", markup: tabs(' orientation="vertical"') },
  ],
  rules: [
    { id: "needs-name", text: "A set of tabs has no name of its own: give the element aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "Tabs with no name", markup: "<ui-tabs><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs>", breaks: "needs-name", fix: "<ui-tabs aria-label=\"Views\"><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs>" },
    { title: "A button in the list", markup: "<ui-tabs aria-label=\"Views\"><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab><ui-button>More</ui-button></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs>", breaks: "accepts", fix: "<ui-tabs aria-label=\"Views\"><div data-part=\"list\"><ui-tab value=\"a\">A</ui-tab></div><ui-tab-panel value=\"a\"><p>A.</p></ui-tab-panel></ui-tabs><ui-button>More</ui-button>" },
  ],
  behaviour: [
    "With orientation vertical the list is a column at max-content at the inline start of the panel (the right under rtl), one --tabs-gap from it, with its line on its inside edge; the selected tab has its tint, as in a row. It does not scroll or fold: it stays a column at every width, and the panel takes the rest. The column is as wide as its longest label and does not shrink: in a box 256px wide at 22px text a label of 17 characters made the column 250px, left the panel nothing and made the page scroll sideways; one of 7 made it 158px and left the panel 85px. A vertical list taller than its page can leave the shown panel out of view above, so use it where every tab and the panel's start fit one screen.",
    "Automatic activation, the default: a key that moves focus selects the tab it lands on. Enter and Space select a focused tab that is not selected (after a refused move, or a script's focus()), as a click does, reason `item-press`.",
    "Only drawn tabs are reached: a tab that is hidden, or inside a hidden element in the list, is never focused or selected, and its panel is not shown. A disabled tab is skipped by the keys and the actions, and a click on it neither focuses nor selects it.",
    "Tabs and panels added, removed, hidden, disabled or given another value after connect move the selection by the same rule when the element's settled resolves; the tab stop follows. When the selected tab is the one that went, another is selected and input then change fire, as for a pick; where the value named the tab that went it now names the new one, so that tab coming back does not take the selection again. A tab added, and a value that names no tab (it waits until one has it), move the selection silently.",
    "Every way the selected tab changes (a key, a click, an action, a property write, a tab removed) scrolls it into view inside the list, by the least that shows it and room for its focus ring; the element itself never scrolls the page (a key move's focus() may, as the browser does for any focus). A pointer press focuses the tab without the browser's scroll.",
    "The list scrolls sideways when the tabs do not fit; the focus ring sits just inside the tab, so the scroll does not cut it.",
    "Where scripting is on, only the first panel is drawn before the script runs, whatever value says; a page without scripting shows every panel.",
    "Manual activation: Right, Left, Home and End move focus and propose nothing (no beforechange); Enter or Space on the focused tab, or a click, selects it, reason `item-press`. The one tab stop is the tab that holds focus while one does, so Tab goes on to the shown panel, and otherwise the selected tab, so Tab comes back in on it.",
    "The APG pattern's optional Delete is not built.",
  ],
  decisions: {
    "properties.--tabs-list-ring-room": ["D66", "L-038: a pick"],
  },
});
