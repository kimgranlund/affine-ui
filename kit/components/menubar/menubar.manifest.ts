import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "On a bar item: Right and Left move to the next and previous bar item and wrap; Home and End go to the first and the last; a typed character moves to a bar item that starts with it; a disabled bar item is skipped",
  "On a bar item: Enter, Space or Down opens its menu on the first item; Up opens it on the last",
  "In an open menu: Right closes it and opens the next bar item's menu, Left the previous one's, skipping a disabled bar item and wrapping",
  "Escape closes the menu, focus back on its bar item, and the arrows move along the bar again",
  "The bar is one Tab stop: Tab and Shift+Tab close every open menu and leave the bar",
];

const bar = (edit = '') => `<ui-menubar aria-label="App"><ui-menu-item id="k-file" value="file">File</ui-menu-item><ui-menu for="k-file"><ui-menu-item value="new">New</ui-menu-item><ui-menu-item value="open">Open</ui-menu-item><ui-menu-item value="save">Save</ui-menu-item></ui-menu><ui-menu-item id="k-edit" value="edit"${edit}>Edit</ui-menu-item><ui-menu for="k-edit"><ui-menu-item value="cut">Cut</ui-menu-item><ui-menu-item value="copy">Copy</ui-menu-item></ui-menu><ui-menu-item id="k-view" value="view">View</ui-menu-item><ui-menu for="k-view"><ui-menu-item value="zoom">Zoom</ui-menu-item><ui-menu-item value="grid">Grid</ui-menu-item></ui-menu></ui-menubar>`;
const B = bar();
const D = bar(' disabled');
const at = (v: string) => `ui-menu-item[value="${v}"]`;
const menu = (id: string) => `ui-menu[for="k-${id}"]:state(open)`;
const none = { [menu('file')]: false, [menu('edit')]: false, [menu('view')]: false };

/** <ui-menubar>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "menubar",
  tag: "ui-menubar",
  class: "UIMenubar",
  base: "UIElement",
  file: "menubar.js",
  css: "menubar.css",
  kinds: ["control"],
  summary: "A row of menu triggers, the bar items, each opening its own ui-menu below it: the WAI-ARIA menubar. The bar is one Tab stop, the arrows move along it, and Left and Right go from one open menu to the next.",
  use: "An application's top menus (File, Edit, View) kept on screen, where each holds a menu of commands.",
  status: "experimental",
  props: [],
  children: [
    { part: "", by: "author", what: "ui-menu-item bar items, each with an id, and for each that has a menu, a ui-menu whose `for` is that id, inside the bar. A bar item with no menu is an action: a page listens for its click.", accepts: ["option", "control"], count: "many" },
  ],
  effects: [
    { on: "option", does: "Its ui-menu-item children are the bar items: one of them is the Tab stop, and the arrow keys and typeahead move focus among them" },
  ],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-text-edge"],
  colors: [],
  properties: [
    { name: "--menubar-gap", default: "0px", note: "Between bar items. 0, so the bar items touch as a menu's rows do: an input, not a derived length." },
    { name: "--menubar-item-end-width", default: "var(--control-text-edge, 0.875em)", note: "A bar item's empty end: its text sits 2M from the item's edge, as a text control's does, where a row in a menu's list sits M in beside the list's padding and border." },
  ],
  a11y: { role: "menubar (on the element); each bar item is a menuitem, and each that has a menu gets aria-haspopup=menu, aria-expanded and aria-controls from it", name: "aria-label or aria-labelledby on the element, written by the author.", keys: KEYS,
    apgPattern: { name: "Menu and Menubar", url: "https://www.w3.org/WAI/ARIA/apg/patterns/menubar/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: B, start: "tab", keys: ["ArrowRight"], expect: { focus: at("edit"), active: at("edit"), states: none } },
      { says: KEYS[0], markup: B, start: "tab", keys: ["ArrowLeft"], expect: { focus: at("view"), active: at("view") } },
      { says: KEYS[0], markup: B, start: "tab", before: ["ArrowRight", "ArrowRight"], keys: ["ArrowRight"], expect: { focus: at("file") } },
      { says: KEYS[0], markup: B, start: "tab", keys: ["End"], expect: { focus: at("view") } },
      { says: KEYS[0], markup: B, start: "tab", before: ["End"], keys: ["Home"], expect: { focus: at("file") } },
      { says: KEYS[0], markup: B, start: "tab", keys: ["v"], expect: { focus: at("view") } },
      { says: KEYS[0], markup: D, start: "tab", keys: ["ArrowRight"], expect: { focus: at("view") } },
      { says: KEYS[1], markup: B, start: "tab", keys: ["Enter"], expect: { focus: at("new"), active: at("new"), states: { [menu('file')]: true }, attrs: { [at("file")]: { "aria-expanded": "true" } } } },
      { says: KEYS[1], markup: B, start: "tab", keys: ["Space"], expect: { focus: at("new"), states: { [menu('file')]: true } } },
      { says: KEYS[1], markup: B, start: "tab", keys: ["ArrowDown"], expect: { focus: at("new"), states: { [menu('file')]: true } } },
      { says: KEYS[1], markup: B, start: "tab", keys: ["ArrowUp"], expect: { focus: at("save"), states: { [menu('file')]: true } } },
      { says: KEYS[2], markup: B, start: "tab", before: ["Enter"], keys: ["ArrowRight"], expect: { focus: at("cut"), active: at("cut"), states: { [menu('file')]: false, [menu('edit')]: true }, attrs: { [at("file")]: { "aria-expanded": "false" }, [at("edit")]: { "aria-expanded": "true" } } } },
      { says: KEYS[2], markup: B, start: "tab", before: ["Enter"], keys: ["ArrowLeft"], expect: { focus: at("zoom"), states: { [menu('file')]: false, [menu('view')]: true } } },
      { says: KEYS[2], markup: D, start: "tab", before: ["Enter"], keys: ["ArrowRight"], expect: { focus: at("zoom"), states: { [menu('file')]: false, [menu('edit')]: false, [menu('view')]: true } } },
      { says: KEYS[3], markup: B, start: "tab", before: ["Enter", "ArrowDown"], keys: ["Escape", "ArrowRight"], expect: { focus: at("edit"), active: at("edit"), states: none } },
      { says: KEYS[4], markup: B, start: "tab", before: ["ArrowRight", "Enter"], keys: ["Tab"], expect: { focus: "next", states: none } },
      // Shift+Tab from a menu's first item would land on its bar item, the menu's anchor, and leave the menu open: only the menu's code closes it.
      { says: KEYS[4], markup: B, start: "tab", before: ["Enter"], keys: ["Shift+Tab"], expect: { states: none, attrs: { [at("file")]: { "aria-expanded": "false" } } } },
    ],
  },
  example: "<ui-menubar aria-label=\"App\"><ui-menu-item id=\"bar-file\">File</ui-menu-item><ui-menu for=\"bar-file\"><ui-menu-item value=\"new\">New</ui-menu-item><ui-menu-item value=\"open\">Open</ui-menu-item></ui-menu><ui-menu-item id=\"bar-edit\">Edit</ui-menu-item><ui-menu for=\"bar-edit\"><ui-menu-item value=\"cut\">Cut</ui-menu-item><ui-menu-item value=\"copy\">Copy</ui-menu-item></ui-menu></ui-menubar>",
  examples: [
    { title: "A disabled bar item, a submenu and a checkbox item", markup: "<ui-menubar aria-label=\"Editor\"><ui-menu-item id=\"ed-file\">File</ui-menu-item><ui-menu for=\"ed-file\"><ui-menu-item value=\"new\">New</ui-menu-item><ui-menu-item>Export<ui-menu><ui-menu-item value=\"pdf\">PDF</ui-menu-item><ui-menu-item value=\"png\">PNG</ui-menu-item></ui-menu></ui-menu-item></ui-menu><ui-menu-item id=\"ed-tools\" disabled>Tools</ui-menu-item><ui-menu for=\"ed-tools\"><ui-menu-item value=\"spell\">Spelling</ui-menu-item></ui-menu><ui-menu-item id=\"ed-view\">View</ui-menu-item><ui-menu for=\"ed-view\"><ui-menu-item type=\"checkbox\" value=\"grid\" checked>Grid</ui-menu-item></ui-menu></ui-menubar>" },
  ],
  rules: [],
  counterExamples: [
    // The fix is not a bar of ui-menu-item: as a document the validator refuses one outside a ui-menu (menu-item.manifest.ts, within).
    { title: "A link as a bar item, where a page's navigation belongs", markup: "<ui-menubar aria-label=\"Site\"><a href=\"/help\">Help</a></ui-menubar>", breaks: "accepts", fix: "<nav aria-label=\"Site\"><a href=\"/help\">Help</a></nav>" },
  ],
  behaviour: [
    "The bar items are its ui-menu-item children; each bar item's menu is the ui-menu child of the bar whose `for` is that item's id, found at each key, so one added or replaced by a script is used at once; when a script adds or replaces a bar item, the bar sets `for` again on its menu, which then wires itself to the new item. The menus are ui-menu's own: each is placed below its bar item, moves focus among its own items, and gives focus back to its bar item on Escape, on Tab and after an item's click.",
    "One bar item is the Tab stop: the one last focused, else the first enabled one (core/roving.js). A disabled bar item is skipped by the arrows, Home, End and typeahead, and opens nothing; a bar item that is not drawn (its own hidden, or a hidden ancestor) is never focused, typed to or moved to. When the focused bar item is removed, focus moves to the enabled bar item now at its place, else the nearest one before it.",
    "Enter and Space on a bar item click it: with a menu, the menu opens on its first item, or closes when open; without one, the page's click listener acts. A held key clicks once.",
    "Left and Right inside an open menu that no submenu took close every open menu of that bar item and move focus to the previous or next enabled bar item, wrapping, whose menu then opens on its first item; a bar item with no menu only takes focus. In a submenu Left closes the submenu, and Right on an item with a submenu opens it, as in ui-menu.",
    "The pointer opens a bar item's menu with a click; while one is open, the mouse moved onto another enabled bar item closes it and opens that item's, on its first item. Over a bar item with no menu, or with none open, a move does nothing; a touch or a pen never switches by moving. The first click on a bar item the mouse switched to keeps its menu open, and the next closes it. A press on another bar item closes the open menu and its click opens that item's.",
    "Under a computed direction rtl, Left and Right on the bar and between open menus are logical, as core/roving.js reads them: Left is next. The menus are mirrored (menu.manifest.ts): each opens from its bar item's right edge, a submenu to the left, and in an open menu Left on an item with a submenu opens it and Right in the submenu closes it before the bar moves.",
  ],
  decisions: {
    "properties.--menubar-item-end-width": ["D112"],
  },
});
