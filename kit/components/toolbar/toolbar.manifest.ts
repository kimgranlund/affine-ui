import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Right and Left move focus to the next and the previous control, wrapping, through the buttons of a toggle group too; Home and End to the first and the last; disabled controls are skipped",
  "The toolbar is one Tab stop: Tab leaves it, and coming back lands on the control last focused",
  "Space or Enter presses the focused control, as it does outside a toolbar",
];

const bar = (off = '') => `<ui-toolbar aria-label="Formatting"><ui-button data-k="undo">Undo</ui-button><ui-toggle-group aria-label="Text style" multiple><ui-button value="b">Bold</ui-button><ui-button value="i"${off}>Italic</ui-button></ui-toggle-group><hr class="separator" aria-orientation="vertical"><ui-button data-k="link">Link</ui-button></ui-toolbar>`;
const undo = 'ui-button[data-k="undo"]', link = 'ui-button[data-k="link"]', bold = 'ui-button[value="b"]', italic = 'ui-button[value="i"]';

/** <ui-toolbar>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "toolbar",
  tag: "ui-toolbar",
  class: "UIToolbar",
  base: "UIElement",
  file: "toolbar.js",
  css: "toolbar.css",
  kinds: ["group"],
  summary: "A row of controls that is one Tab stop: the arrow keys move among the buttons, toggle groups, selects, checkboxes and switches the author writes inside it.",
  use: "Three or more controls that act on one thing, in a row above or beside it: an editor's formatting bar, a table's actions, a viewer's zoom and share.",
  status: "experimental",
  props: [],
  children: [
    { part: "", by: "author", what: "The controls: ui-button, ui-toggle-group, ui-select, ui-checkbox and ui-switch elements, and native buttons and links, at any depth in plain elements, a ui-join or a ui-stack. Between groups, an hr.separator with aria-orientation=\"vertical\". A popup a button opens may sit beside it. A text field keeps a Tab stop of its own: put it last.", count: "many" },
  ],
  effects: [
    { on: "action", does: "Writes the tabindex of the controls inside: one is the Tab stop, and the arrow keys move focus among them. A ui-toggle-group inside keeps its pressed buttons and leaves its arrow keys to the toolbar" },
  ],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-row-gap"],
  colors: [],
  properties: [
    { name: "--toolbar-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the controls: the gap between controls side by side." },
  ],
  a11y: { role: "toolbar (on the element); each control keeps its own role", name: "aria-label or aria-labelledby on the element: what the controls act on.", keys: KEYS,
    apgPattern: { name: "Toolbar", url: "https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: bar(), start: "tab", keys: ["ArrowRight"], expect: { focus: bold, changes: 0 } },
      { says: KEYS[0], markup: bar(), start: "tab", before: ["ArrowRight", "ArrowRight"], keys: ["ArrowRight"], expect: { focus: link, changes: 0 } },
      { says: KEYS[0], markup: bar(), start: "tab", keys: ["ArrowLeft"], expect: { focus: link, changes: 0 } },
      { says: KEYS[0], markup: bar(), start: "tab", before: ["End"], keys: ["ArrowRight"], expect: { focus: undo, changes: 0 } },
      { says: KEYS[0], markup: bar(), start: "tab", keys: ["End"], expect: { focus: link, changes: 0 } },
      { says: KEYS[0], markup: bar(), start: "tab", before: ["ArrowRight"], keys: ["Home"], expect: { focus: undo, changes: 0 } },
      { says: KEYS[0], markup: bar(' disabled'), start: "tab", before: ["ArrowRight"], keys: ["ArrowRight"], expect: { focus: link, changes: 0 } },
      { says: KEYS[1], markup: bar(), start: "tab", keys: ["Tab"], expect: { focus: "next", changes: 0 } },
      { says: KEYS[1], markup: bar(), start: "tab", before: ["ArrowRight", "ArrowRight", "Tab"], keys: ["Shift+Tab"], expect: { focus: italic, changes: 0 } },
      { says: KEYS[2], markup: bar(), start: "tab", before: ["ArrowRight"], keys: ["Space"], expect: { focus: bold, attrs: { [bold]: { "aria-pressed": "true" }, [italic]: { "aria-pressed": "false" } }, changes: 1 } },
      { says: KEYS[2], markup: bar(), start: "tab", before: ["ArrowRight", "ArrowRight"], keys: ["Enter"], expect: { focus: italic, attrs: { [italic]: { "aria-pressed": "true" } }, changes: 1 } },
    ],
  },
  example: "<ui-toolbar aria-label=\"Formatting\"><ui-toggle-group aria-label=\"Text style\" multiple><ui-button value=\"b\" aria-label=\"Bold\"><ui-icon name=\"text-b\"></ui-icon></ui-button><ui-button value=\"i\" aria-label=\"Italic\"><ui-icon name=\"text-italic\"></ui-icon></ui-button></ui-toggle-group><hr class=\"separator\" aria-orientation=\"vertical\"><ui-button>Link</ui-button><ui-button>Comment</ui-button></ui-toolbar>",
  examples: [
    { title: "A button with a menu, and a disabled one", markup: "<ui-toolbar aria-label=\"Selected files\"><ui-button>Download</ui-button><ui-button disabled>Rename</ui-button><ui-button id=\"files-more\">More</ui-button><ui-menu for=\"files-more\"><ui-menu-item value=\"copy\">Copy link</ui-menu-item><ui-menu-item value=\"move\">Move</ui-menu-item></ui-menu></ui-toolbar>" },
  ],
  rules: [
    { id: "needs-name", text: "A toolbar has no name of its own: give it aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A toolbar with no name", markup: "<ui-toolbar><ui-button>Undo</ui-button><ui-button>Redo</ui-button></ui-toolbar>", breaks: "needs-name", fix: "<ui-toolbar aria-label=\"History\"><ui-button>Undo</ui-button><ui-button>Redo</ui-button></ui-toolbar>" },
  ],
  behaviour: [
    "Its controls are the ui-button, ui-select, ui-checkbox, ui-switch, native button and a[href] elements inside it, in document order, at any depth. A control inside another kit element belongs to that element and is not one of them (the button in a ui-input, an item of a ui-menu, the buttons of a ui-popover, a dialog or a nested ui-toolbar), except inside a ui-toggle-group, ui-join, ui-stack or ui-tier.",
    "One Tab stop: the control last focused, by a key, a click or a script, else the first enabled one. Right and Left wrap and swap under direction: rtl; Up, Down and the Page keys are left to the control. A control added, removed, hidden or disabled later is followed, and one moved out of the bar, onto the page or into a popup, gets its own Tab stop back. The arrows follow the bar's own direction, whatever dir a holder inside it has. One disabled while it has the focus gives up the Tab stop to the first enabled control, never the focus: a second Enter must not press the button after an Undo that ran out. Chromium then takes the focus off it, as off a native button: Tab goes back to the bar's stop when that comes after the disabled control, Shift+Tab when it comes before.",
    "The toolbar writes the controls' tabindex, over an author's own, which a control that leaves the bar does not get back. It adds no event and holds no value: listen to each control.",
    "A ui-toggle-group inside works as it does alone (values, aria-pressed, its events), but its buttons are the toolbar's stops: the arrows go on past its last button to the next control.",
    "A ui-select keeps Down, Up, Home, End and typing for its own list; Left and Right move on along the toolbar, and close the list if it is open.",
    "What needs the arrow keys itself keeps a Tab stop of its own and is passed over by the toolbar's: a ui-input, ui-number, ui-slider, ui-combobox, ui-radio-group, ui-tabs. For one pick of a few in a toolbar, use a ui-toggle-group without multiple.",
    "Geometry: the controls sit in a row one row gap apart (2M), centred on it, and wrap. It has no ground or border: put it on a surface, or in the page. It is horizontal only.",
  ],
});
