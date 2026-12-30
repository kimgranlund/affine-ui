import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Space on a checkbox or radio item checks it and the menu stays open; Enter checks it and closes the menu",
  "Right, Enter or Space on an item with a submenu opens the submenu on its first item",
  "Left or Escape in a submenu closes it, focus back on its item",
];

// The keymap's mounts sit in a fieldset: the disabled pass of the gate sets `disabled` on the mount's outermost element, which then disables the trigger.
const view = (extra = '') => `<fieldset><ui-button id="k-view">View</ui-button><ui-menu for="k-view"><ui-menu-item type="checkbox" value="grid"${extra}>Grid</ui-menu-item><ui-menu-item type="checkbox" value="rulers" checked>Rulers</ui-menu-item><ui-menu-item value="zoom">Zoom<ui-menu><ui-menu-item value="in">Zoom in</ui-menu-item><ui-menu-item value="out">Zoom out</ui-menu-item><ui-menu-item value="fit">Fit</ui-menu-item></ui-menu></ui-menu-item></ui-menu></fieldset>`;
const V = view();
const R = `<fieldset><ui-button id="k-size">Size</ui-button><ui-menu for="k-size"><ui-menu-item type="radio" value="s">Small</ui-menu-item><ui-menu-item type="radio" value="m" checked>Medium</ui-menu-item><ui-menu-item type="radio" value="l">Large</ui-menu-item></ui-menu></fieldset>`;
const at = (v: string) => `ui-menu-item[value="${v}"]`;
const checked = (v: string) => `${at(v)}:state(checked)`;
const sub = 'ui-menu-item[value="zoom"] > ui-menu:state(open)';
const top = 'fieldset > ui-menu:state(open)';

/** <ui-menu-item>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "menu-item",
  tag: "ui-menu-item",
  class: "UIMenuItem",
  base: "UIElement",
  file: "menu-item.js",
  css: "menu-item.css",
  kinds: ["option", "control"],
  summary: "One row of a ui-menu: an action, a checkbox or a radio item, or the trigger of a submenu it holds. Its menu moves focus and closes; the item holds whether it is checked.",
  use: "One action or setting in a ui-menu.",
  status: "experimental",
  props: [
    { name: "type", type: "enum", default: "item", values: ["item", "checkbox", "radio"], note: "Its role.", purpose: "config",
      valueNotes: { item: "An action, role menuitem: a page listens for its click.", checkbox: "A setting that is on or off, role menuitemcheckbox: a click flips `checked`.", radio: "One of a set, role menuitemradio: the radio items with the same parent element (the menu, or a div role=group) are the set, and a click checks this one and unchecks the others." } },
    { name: "checked", type: "boolean", default: false, note: "For a checkbox or radio item: whether it is checked. Changed by a click through the change path (beforechange, then input and change); a property write fires nothing. A plain item ignores it.", purpose: "state" },
    { name: "indeterminate", type: "boolean", default: false, note: "For a checkbox item: some of what it stands for is on, such as Bold over a selection that is partly bold. A dash in place of the tick, read as mixed, whatever `checked` is. The page sets it; a press, or an action that changes `checked`, ends it, as on ui-checkbox. A plain or a radio item ignores it.", purpose: "state" },
    { name: "value", type: "string", default: "", note: "What a page tells the items apart by; items() of the menu reports it, or the label when it is empty.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Skipped by the keys and the pointer, a click does nothing and keeps the menu open; muted.", purpose: "state" },
  ],
  within: ["ui-menu", "ui-menubar"],
  children: [
    { part: "", by: "author", what: "The label: text, optionally with one leading ui-icon; and, last, at most one ui-menu, its submenu.", accepts: ["text", "icon", "control"], count: "many" },
    { part: "mark", by: "element", what: "A span at the start, aria-hidden, holding a tick svg for a checkbox (a dash while indeterminate), or a dot drawn in CSS for a radio, shown while checked; not shown on a plain item." },
    { part: "chevron", by: "element", what: "A span at the end, aria-hidden, holding a caret-right svg (Phosphor, bold), made while the item holds a submenu." },
  ],
  effects: [],
  events: [
    { name: "click", when: "The platform's: a real click, or the one its menu makes from Enter or Space. Activate the action here; preventDefault() keeps the menu open. A disabled item fires none to the page." },
    { name: "beforechange", when: "Before `checked` changes from a click on a checkbox or radio item (reason `item-press`, the click as its event) or setChecked() (reason `imperative`). `detail: { key, value, previous, reason, source, event }`, key `checked`. Cancel it to refuse: nothing changes, no input or change fires, and the menu still closes after Enter or a click. Never for a property write or a radio item that another one unchecked.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "`checked` changed by a click or setChecked()." },
    { name: "change", when: "`checked` changed by a click or setChecked()." },
  ],
  states: [
    { name: "active", means: "It holds focus: the row is tinted.", reach: "its menu's keys, typeahead, the pointer moving over it, or the menu opening on it", drive: { keys: ["ArrowDown"] } },
    { name: "checked", means: "A checkbox or radio item that is checked: its mark shows.", reach: "a click, Space or Enter on it, setChecked(true), or the checked attribute", drive: { attrs: { type: "checkbox", checked: "" } } },
    { name: "indeterminate", means: "A checkbox item that is mixed: a dash in the mark's cell, aria-checked mixed.", reach: "the indeterminate attribute or property on a checkbox item; a click, Space or Enter on it, or setChecked(), ends it", drive: { attrs: { type: "checkbox", indeterminate: "" } } },
    { name: "expanded", means: "Its submenu is open: the row is tinted.", reach: "Right, Enter, Space, a click on it or a mouse resting on it; until the submenu closes" },
    { name: "disabled", means: "Skipped and muted.", reach: "the disabled attribute", drive: { attrs: { disabled: "" } } },
    { name: "icon-start", means: "It holds a ui-icon: a start cell, H square, holds it (after the mark's cell on a checkable item).", reach: "a ui-icon written inside" },
    { name: "submenu", means: "It holds a submenu: the end is the chevron's cell.", reach: "a ui-menu written inside, last" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--control-margin", "--control-icon-md", "--control-icon-sm", "--radius-nested", "--control-disabled-opacity"],
  colors: ["--color-ink", "--color-tint", "--color-disabled", "--color-faint"],
  properties: [
    { name: "--menu-item-height", default: "var(--control-height, 2.375em)" },
    { name: "--menu-item-cell-width", default: "var(--_menu-item-height)", note: "An end cell, H (a row has no border): the mark's, a leading icon's (after the mark on a checkable item) and the chevron's, each glyph centred." },
    { name: "--menu-item-end-width", default: "var(--control-margin, 0.4375em)", note: "An end that holds nothing: one margin (it replaced half the height), as the row's padding (a block row keeps its ellipsis). A flush menu sets its rows' ends itself, to 2M less its border." },
    { name: "--menu-item-radius", default: "var(--row-radius, var(--radius-nested, 0.4375em))" },
    { name: "--menu-item-fg", default: "var(--color-ink, black)" },
    { name: "--menu-item-active-bg", default: "var(--color-tint, paleturquoise)", note: "The focused row, and the row whose submenu is open." },
    { name: "--menu-item-disabled-fg", default: "var(--color-disabled, lightgray)" },
    { name: "--menu-item-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "Read under forced colours, where the disabled ink is replaced." },
    { name: "--menu-item-glyph-size", default: "var(--control-icon-md, 1.25em)", note: "The tick and the dash; the dot is half of it." },
    { name: "--menu-item-chevron-glyph-size", default: "var(--control-icon-sm, 1em)", note: "The submenu chevron's glyph: the small icon size (sm), centred in its cell." },
    { name: "--menu-item-chevron-fg", default: "var(--color-faint, darkgray)" },
    { name: "--menu-item-dot-size", default: "calc(var(--control-icon-md, 1.25em) / 2)", note: "A checked radio item's dot, drawn in CSS as ui-radio's: half the glyph." },
    { name: "--menu-item-dot-radius", default: "50%" },
  ],
  a11y: { role: "menuitem, menuitemcheckbox or menuitemradio by type (on the element, with aria-checked and aria-disabled through its internals); an item with a submenu gets aria-haspopup=menu, aria-expanded and aria-controls", name: "Its text; an item with a submenu, its own text without the submenu's.", keys: KEYS,
    apgPattern: { name: "Menu Button", url: "https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: V, start: "tab", before: ["Enter"], keys: ["Space"], expect: { focus: at("grid"), states: { [checked("grid")]: true, [top]: true }, changes: 1 } },
      { says: KEYS[0], markup: V, start: "tab", before: ["Enter"], keys: ["Enter"], expect: { focus: "ui-button", states: { [checked("grid")]: true, [top]: false }, changes: 1 } },
      { says: KEYS[0], markup: V, start: "tab", before: ["Enter", "ArrowDown"], keys: ["Space"], expect: { focus: at("rulers"), states: { [checked("rulers")]: false, [top]: true }, changes: 1 } },
      { says: KEYS[0], markup: R, start: "tab", before: ["Enter", "ArrowDown", "ArrowDown"], keys: ["Space"], expect: { focus: at("l"), states: { [checked("l")]: true, [checked("m")]: false, [checked("s")]: false, "ui-menu:state(open)": true }, changes: 1 } },
      { says: KEYS[0], markup: R, start: "tab", before: ["Enter"], keys: ["Enter"], expect: { focus: "ui-button", states: { [checked("s")]: true, [checked("m")]: false, "ui-menu:state(open)": false }, changes: 1 } },
      { says: KEYS[1], markup: V, start: "tab", before: ["Enter", "ArrowUp"], keys: ["ArrowRight"], expect: { focus: at("in"), active: at("in"), states: { [sub]: true, [top]: true }, attrs: { [at("zoom")]: { "aria-expanded": "true" } } } },
      { says: KEYS[1], markup: V, start: "tab", before: ["Enter", "ArrowUp"], keys: ["Enter"], expect: { focus: at("in"), states: { [sub]: true } } },
      { says: KEYS[1], markup: V, start: "tab", before: ["Enter", "ArrowUp"], keys: ["Space"], expect: { focus: at("in"), states: { [sub]: true } } },
      { says: KEYS[2], markup: V, start: "tab", before: ["Enter", "ArrowUp", "ArrowRight", "ArrowDown"], keys: ["ArrowLeft"], expect: { focus: at("zoom"), active: at("zoom"), states: { [sub]: false, [top]: true }, attrs: { [at("zoom")]: { "aria-expanded": "false" } } } },
      { says: KEYS[2], markup: V, start: "tab", before: ["Enter", "ArrowUp", "ArrowRight"], keys: ["Escape"], expect: { focus: at("zoom"), states: { [sub]: false, [top]: true } } },
    ],
  },
  example: "<div><ui-button id=\"view-menu\">View</ui-button><ui-menu for=\"view-menu\"><ui-menu-item value=\"reload\">Reload</ui-menu-item><ui-menu-item type=\"checkbox\" value=\"grid\" checked>Grid</ui-menu-item><ui-menu-item type=\"checkbox\" value=\"rulers\" disabled>Rulers</ui-menu-item></ui-menu></div>",
  examples: [
    { title: "Radio items as one set in a group", markup: "<div><ui-button id=\"size-menu\">Size</ui-button><ui-menu for=\"size-menu\"><div role=\"group\" aria-label=\"Size\"><ui-menu-item type=\"radio\" value=\"s\">Small</ui-menu-item><ui-menu-item type=\"radio\" value=\"m\" checked>Medium</ui-menu-item><ui-menu-item type=\"radio\" value=\"l\">Large</ui-menu-item></div></ui-menu></div>" },
    { title: "Over a selection that is partly bold: a mixed item", markup: "<div><ui-button id=\"format-menu\">Format</ui-button><ui-menu for=\"format-menu\"><ui-menu-item type=\"checkbox\" value=\"bold\" indeterminate>Bold</ui-menu-item><ui-menu-item type=\"checkbox\" value=\"italic\" checked>Italic</ui-menu-item></ui-menu></div>" },
    { title: "An item that holds a submenu, with an icon", markup: "<div><ui-button id=\"send-menu\">Send</ui-button><ui-menu for=\"send-menu\"><ui-menu-item><ui-icon name=\"globe\"></ui-icon>Share to<ui-menu><ui-menu-item value=\"mail\">Mail</ui-menu-item><ui-menu-item value=\"chat\">Chat</ui-menu-item></ui-menu></ui-menu-item><ui-menu-item value=\"print\">Print</ui-menu-item></ui-menu></div>" },
  ],
  rules: [
    { id: "needs-text", text: "An item is named by its text: write the label inside it." },
  ],
  counterExamples: [
    { title: "An item outside a menu", markup: "<div><ui-menu-item>Copy</ui-menu-item></div>", breaks: "within", fix: "<ui-menu><ui-menu-item>Copy</ui-menu-item></ui-menu>" },
    { title: "An item with no text", markup: "<ui-menu><ui-menu-item value=\"copy\"></ui-menu-item></ui-menu>", breaks: "needs-text", fix: "<ui-menu><ui-menu-item value=\"copy\">Copy</ui-menu-item></ui-menu>" },
  ],
  behaviour: [
    "A click on an enabled checkbox item proposes `checked` flipped, on a radio item that is not checked `checked` true (reason `item-press`); an allowed radio write unchecks the other radio items with the same parent element by a property write, which fires nothing, and a refusal leaves every item as it was. A checked radio item clicked again stays checked and fires nothing.",
    "setChecked(checked) is an action: reason `imperative`, no event. It returns false for a plain item, an item with a submenu, a radio item asked to uncheck, a disabled item, no change and a refusal. On a mixed checkbox item, setChecked to the value `checked` already has ends the mixed state alone, fires nothing and returns true, as on ui-checkbox.",
    "A mixed checkbox item pressed flips `checked` and ends `indeterminate` in one step, so an unchecked one becomes checked and a listener of input or change reads both as they now are; a refused change leaves both. A property write of `checked` leaves `indeterminate` as it is.",
    "press() is an action: it clicks the item as a person does, so the menu closes after it as after a click. It returns false for a disabled item, and for a checkbox or radio item whose click changed nothing or was refused. A plain item has no value, so press is the one action an agent has on it.",
    "A disabled item is silent, as a disabled ui-button is: its click (a pointer's, a key's through the menu, or a script's click()) reaches no listener of the page and not the menu, which stays open.",
    "One control tall, the nested corner; its ends are cells: an end with nothing is one margin (1, 5, 13 at 10, 14, 22px), and a checkbox or radio item's mark, a leading icon and the chevron each fill an H-square cell, glyph centred, so a checkable item's text starts at H, and at 2H with an icon too (it was 2H less a margin); in a menu that mixes them every row's text starts where the widest start puts it (menu.css), a plain item's too. The chevron is muted. The focused row and the row with an open submenu are tinted; a disabled row is muted. Text longer than the menu is cut with an ellipsis on its one line; its name and label stay the whole text. The mark, a leading icon and the chevron are placed in their cells, so text never runs under them.",
    "It has a tab index from its menu (one of the items is 0, the others -1, core/roving.js), but the menu is not shown while closed, so the menu adds no Tab stop. The focused row draws the tint, not an outline.",
    "Keys are its menu's: see menu.manifest.ts. The rows above put the items of a menu in a fieldset only so that the gate's disabled pass disables the trigger.",
    "Under forced colours the active item and one whose submenu is open have an inset ring.",
    "Under forced colours a disabled item is drawn at the disabled opacity (--menu-item-disabled-opacity, 0.45), since its disabled ink is replaced there.",
  ],
  decisions: {
    "states.icon-start": ["D85"],
    "properties.--menu-item-cell-width": ["D85"],
    "properties.--menu-item-end-width": ["D112", "D85: its half height replaced", "D115"],
    "properties.--menu-item-chevron-glyph-size": ["L-117"],
    "behaviour.One control tall": ["D85", "D112"],
  },
});
