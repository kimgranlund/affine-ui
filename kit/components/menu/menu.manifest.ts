import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "On the trigger: Enter, Space or Down opens the menu on its first item; Up opens it on the last",
  "Open: Up and Down move to the previous and next item and wrap; Home and End go to the first and the last; a typed character moves to an item that starts with it; disabled items are skipped",
  "Enter on an item activates it and closes the menu, focus back on the trigger",
  "Escape closes only the menu focus is in, focus back on its trigger (a submenu's: its item, and the parent stays open)",
  "Tab and Shift+Tab close every open menu, and focus moves on from the trigger",
];

const three = (id: string, extra = '') => `<div><ui-button id="${id}">Edit</ui-button><ui-menu for="${id}"><ui-menu-item value="cut">Cut</ui-menu-item><ui-menu-item value="copy"${extra}>Copy</ui-menu-item><ui-menu-item value="paste">Paste</ui-menu-item></ui-menu></div>`;
const M = three('k-edit');
const D = three('k-edit', ' disabled');
// A submenu for the Escape row: the browser's own Escape would also close the submenu, but the menu's code keeps the parent open and its item focused.
const S = `<div><ui-button id="k-share">Share</ui-button><ui-menu for="k-share"><ui-menu-item value="link">Copy link</ui-menu-item><ui-menu-item value="send">Send to<ui-menu><ui-menu-item value="mail">Mail</ui-menu-item><ui-menu-item value="chat">Chat</ui-menu-item><ui-menu-item value="post">Post</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`;
const top = 'div > ui-menu:state(open)', sub = 'ui-menu-item > ui-menu:state(open)';
const at = (v: string) => `ui-menu-item[value="${v}"]`;
const open = { "ui-menu:state(open)": true };
const shut = { "ui-menu:state(open)": false };

/** <ui-menu>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "menu",
  tag: "ui-menu",
  class: "UIMenu",
  base: "UIElement",
  file: "menu.js",
  css: "menu.css",
  kinds: ["control"],
  summary: "A menu of actions, opened by its trigger (a menu button), at the end of an item as a submenu, or at a point. The element is the menu: a popover in the top layer, placed by CSS anchor positioning, with focus on its items while it is open.",
  use: "A short list of actions or settings behind one button, a submenu of an item, or a menu opened at a point by a script (a context menu).",
  avoid: [
    { when: "Picking sets one value of a form, and the box then shows the chosen option", instead: "ui-select", why: "A menu keeps no value and submits nothing: each item runs an action or changes a setting at once." },
  ],
  status: "experimental",
  props: [
    { name: "for", type: "string", default: "", note: "The id of its trigger, looked up in the menu's root node when the menu connects and whenever the attribute is set, even to the id it has: a trigger added or replaced by a script after that is not found (its keys and clicks open nothing) until the page sets `for` again. Leave it out for a submenu (its trigger is the item it sits in) and for a menu opened only by openAt().", purpose: "id" },
    { name: "flush", type: "boolean", default: false, note: "No padding: the rows run from border to border, square, with an empty end of 2M less the border, so their text is still 2M from the outer edge; the menu's own corner clips the first and last rows' grounds, and a separator has no margin. A submenu steps off its item by its parent menu's padding and border, and up by its own border, its first row level with its item.", purpose: "config" },
    { name: "open", type: "boolean", default: false, attribute: false, note: "A property only: true while the menu is showing. Writing it opens or closes it and fires no beforechange; the keys, presses and light dismissals that open and close it set it too.", purpose: "state" },
    { name: "side", type: "enum", default: "below", values: ["below", "end"], note: "Where it opens from its trigger. Without the attribute, a menu inside a ui-menu-item takes end.", purpose: "config",
      valueNotes: { below: "Under the trigger one margin away, its start edges level; above it when it does not fit. A menu button's menu.", end: "At the end of the trigger, its first row level with it, against the outside of the parent menu's border; at the start side when it does not fit; with too little room below its trigger it slides up to end at the viewport's bottom. A submenu." } },
    { name: "align", type: "enum", default: "start", values: ["start", "end"], note: "Under or over its trigger, which edges line up. A submenu (side end) and a menu opened at a point take none.", purpose: "config",
      valueNotes: { start: "The menu's start edge at the trigger's: it runs towards the end of the line.", end: "The menu's end edge at the trigger's: it runs back towards the start, for a button at the end of a toolbar, a row or a header." } },
  ],
  children: [
    { part: "", by: "author", what: "ui-menu-item rows, hr separators and div role=group holding rows. A group's radio items are one set.", accepts: ["option", "hr", "div"], count: "many" },
    { part: "label", by: "author", what: "Optional, first in a div role=group: a span marked data-part=\"label\" with the group's name as text, drawn as a kicker (label size, capitals, muted) with its text over the rows' text, after the mark's cell when any row of the menu holds a radio, a check or an icon. It is not an item: no focus, no roving, no typeahead. It names its group: the element writes aria-labelledby on the group unless the author gave it an aria-label or aria-labelledby.", accepts: ["text"] },
  ],
  effects: [
    { on: "option", does: "Moves focus among its own items (not a submenu's) with the arrow keys, Home, End, typeahead and the pointer; a click on one that holds no submenu closes the menu" },
  ],
  events: [
    { name: "beforetoggle", when: "The platform's, as for any popover: before it shows and hides." },
    { name: "toggle", when: "The platform's, after it showed or hid." },
  ],
  states: [
    { name: "open", means: "The menu is showing.", reach: "its trigger activated, Down or Up on it, setOpen(true), openAt() or the open property; closed by an item's click, Escape, Tab, a press outside, focus leaving, setOpen(false) or close()", drive: { keys: ["ArrowDown"] } },
    { name: "end", means: "It opens at the end of its trigger, as a submenu does.", reach: "side=\"end\", or no side attribute on a menu inside a ui-menu-item" },
    { name: "point", means: "It was opened at a point by openAt() and has no anchor.", reach: "openAt(x, y), until it closes" },
    { name: "flush", means: "Under dir=\"rtl\", it is flush with the viewport's left edge: from its trigger's right edge it would run past it. Read at the open and again while it is open (as capped), so no fallback places it.", reach: "open under dir=\"rtl\" by a trigger nearer the left edge than its width" },
    { name: "above", means: "Under dir=\"rtl\", it is above its trigger: it does not fit below. Left to right, set only with capped, where the room above is the larger. Read as flush.", reach: "open under dir=\"rtl\" by a trigger near the viewport's bottom, or capped with more room above" },
    { name: "capped", means: "It fits neither below nor above its trigger, so it takes the side with more room (above with :state(above)), runs from one gap off its trigger to the viewport's edge there and scrolls inside. Read at the open, and again while it is open when the content, the trigger or the window changes size or the page scrolls, in both directions.", reach: "open where it fits on neither side of its trigger" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-text-edge", "--control-height", "--control-border", "--radius-control", "--control-inset", "--control-margin", "--page-margin", "--popup-cap", "--popup-step", "--type-label", "--type-line-label", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-blend", "--materials-relief-floating-shade"],
  colors: ["--color-edge", "--color-ink", "--color-muted", "--color-line", "--color-over-2", "--color-over-1"],
  properties: [
    { name: "--menu-offset", default: "var(--control-margin, 0.4375em)", note: "The space between the trigger and the menu, below." },
    { name: "--menu-padding", default: "var(--control-inset, 0.375em)", note: "Inside the border; also a separator's block margin, and with the border how far this menu's submenus sit from their items." },
    { name: "--menu-border-width", default: "var(--control-border, 1px)", note: "The border, and a separator's thickness." },
    { name: "--menu-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--menu-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--menu-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))" },
    { name: "--menu-fg", default: "var(--color-ink, black)" },
    { name: "--menu-max-width", default: "calc(100vw - 2 * var(--page-margin, 2.375em))", note: "The viewport's cap, over --menu-cap: on a narrow page the menu stops here and its rows are cut." },
    { name: "--menu-max-height", default: "calc(100vh - 2 * var(--page-margin, 2.375em))", note: "Taller than this it scrolls." },
    { name: "--menu-separator-color", default: "var(--color-line, gainsboro)" },
    { name: "--menu-step", default: "var(--popup-step, 2.375em)", note: "The menu is a whole number of these wide (its widest row rounded up to the next step), at least its trigger's width; a submenu or a menu at a point has no trigger to match." },
    { name: "--menu-cap", default: "var(--popup-cap, 28.5em)", note: "The widest step; an item longer than it is cut with an ellipsis." },
    { name: "--menu-flush-end-width", default: "calc(var(--control-text-edge, 0.875em) - var(--_menu-border-width))", note: "A flush menu's empty row end: 2M less the border." },
    { name: "--menu-marked-start", default: "var(--control-height, 2.375em)", note: "In a menu where any row holds a radio, a check or an icon: where the text of a row without one starts, after that cell, so every row's text lines up; twice it where a row holds both." },
    { name: "--menu-label-fg", default: "var(--color-muted, dimgray)", note: "A group's label part: its text, muted as the kicker role is." },
    { name: "--menu-label-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--menu-label-line-height", default: "var(--type-line-label, calc(22em / 14))", note: "Its height: one label line. The first row follows with no gap." },
    { name: "--menu-label-font-weight", default: "500" },
    { name: "--menu-label-tracking", default: "0.16em", note: "No token: the letter spacing the kicker role has, as --field-group-heading-tracking copies it." },
    { name: "--menu-label-text-transform", default: "uppercase" },
    { name: "--menu-label-start", default: "var(--control-margin, calc(0.4375em / 0.875))", note: "Where its text starts over plain rows: their empty end, one margin (a theme that sets --menu-item-end-width sets this too) (a flush menu uses --menu-flush-end-width)." },
    { name: "--menu-label-marked-start", default: "var(--control-height, calc(2.375em / 0.875))", note: "Where its text starts in a menu with a row that holds a radio, a check or an icon: after the cell, H (twice it where a row holds both), so it stands over the row's text and not over the mark." },
    { name: "--menu-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--menu-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--menu-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * calc(var(--_menu-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_menu-radius))))), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * calc(var(--_menu-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_menu-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
  ],
  a11y: { role: "menu (on the element, labelled by its trigger); its trigger gets aria-haspopup=menu, aria-expanded and aria-controls", name: "aria-labelledby its trigger, written by the element unless the author named the menu. A group with a label part is named by it (aria-labelledby, written by the element unless the author named the group).", keys: KEYS,
    apgPattern: { name: "Menu Button", url: "https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: M, start: "tab", keys: ["Enter"], expect: { focus: at("cut"), active: at("cut"), states: open, attrs: { "ui-button": { "aria-expanded": "true" } }, changes: 0 } },
      { says: KEYS[0], markup: M, start: "tab", keys: ["Space"], expect: { focus: at("cut"), states: open, attrs: { "ui-button": { "aria-expanded": "true" } } } },
      { says: KEYS[0], markup: M, start: "tab", keys: ["ArrowDown"], expect: { focus: at("cut"), states: open } },
      { says: KEYS[0], markup: M, start: "tab", keys: ["ArrowUp"], expect: { focus: at("paste"), active: at("paste"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["Enter"], keys: ["ArrowDown"], expect: { focus: at("copy"), active: at("copy"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["ArrowUp"], keys: ["ArrowDown"], expect: { focus: at("cut"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["Enter"], keys: ["ArrowUp"], expect: { focus: at("paste"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["Enter"], keys: ["End"], expect: { focus: at("paste"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["ArrowUp"], keys: ["Home"], expect: { focus: at("cut"), states: open } },
      { says: KEYS[1], markup: M, start: "tab", before: ["Enter"], keys: ["p"], expect: { focus: at("paste"), states: open } },
      { says: KEYS[1], markup: D, start: "tab", before: ["Enter"], keys: ["ArrowDown"], expect: { focus: at("paste"), states: open } },
      { says: KEYS[2], markup: M, start: "tab", before: ["Enter", "ArrowDown"], keys: ["Enter"], expect: { focus: "ui-button", states: shut, attrs: { "ui-button": { "aria-expanded": "false" } }, changes: 0 } },
      { says: KEYS[3], markup: M, start: "tab", before: ["Enter", "ArrowDown"], keys: ["Escape"], expect: { focus: "ui-button", states: shut, attrs: { "ui-button": { "aria-expanded": "false" } } } },
      { says: KEYS[3], markup: S, start: "tab", before: ["ArrowUp", "ArrowRight", "ArrowDown"], keys: ["Escape"], expect: { focus: at("send"), active: at("send"), states: { [top]: true, [sub]: false }, attrs: { [at("send")]: { "aria-expanded": "false" } } } },
      { says: KEYS[4], markup: M, start: "tab", before: ["Enter"], keys: ["Tab"], expect: { focus: "next", states: shut } },
      // Shift+Tab from the first item would land on the trigger, the menu's anchor, and leave the menu open: only the menu's code closes it.
      { says: KEYS[4], markup: M, start: "tab", before: ["Enter"], keys: ["Shift+Tab"], expect: { states: shut, attrs: { "ui-button": { "aria-expanded": "false" } } } },
      { says: KEYS[4], markup: S, start: "tab", before: ["ArrowUp", "ArrowRight"], keys: ["Shift+Tab"], expect: { states: { [top]: false, [sub]: false } } },
    ],
  },
  example: "<div><ui-button id=\"edit-menu\">Edit</ui-button><ui-menu for=\"edit-menu\"><ui-menu-item value=\"cut\">Cut</ui-menu-item><ui-menu-item value=\"copy\">Copy</ui-menu-item><hr><ui-menu-item value=\"paste\">Paste</ui-menu-item></ui-menu></div>",
  examples: [
    { title: "A disabled item and a group", markup: "<div><ui-button id=\"file-menu\">File</ui-button><ui-menu for=\"file-menu\"><ui-menu-item value=\"new\">New</ui-menu-item><ui-menu-item value=\"save\" disabled>Save</ui-menu-item><div role=\"group\" aria-label=\"Export\"><ui-menu-item value=\"pdf\">PDF</ui-menu-item><ui-menu-item value=\"png\">PNG</ui-menu-item></div></ui-menu></div>" },
    { title: "Rows with a mark, an icon or neither: their text starts on one edge", markup: "<div><ui-button id=\"view-menu\">View</ui-button><ui-menu for=\"view-menu\"><ui-menu-item type=\"checkbox\" checked>Show grid</ui-menu-item><ui-menu-item value=\"full\"><ui-icon name=\"plus\"></ui-icon>Full screen</ui-menu-item><ui-menu-item value=\"reset\">Reset zoom</ui-menu-item></ui-menu></div>" },
    { title: "A group named by a visible label", markup: "<div><ui-button id=\"model-menu\">Model</ui-button><ui-menu for=\"model-menu\"><div role=\"group\"><span data-part=\"label\">Claude</span><ui-menu-item type=\"radio\" value=\"sonnet\" checked>Sonnet 5.6</ui-menu-item><ui-menu-item type=\"radio\" value=\"haiku\">Haiku 5.5</ui-menu-item></div></ui-menu></div>" },
    { title: "A group of plain rows named by a visible label", markup: "<div><ui-button id=\"sort-menu\">Sort</ui-button><ui-menu for=\"sort-menu\"><div role=\"group\"><span data-part=\"label\">Sort by</span><ui-menu-item value=\"name\">Name</ui-menu-item><ui-menu-item value=\"date\">Date</ui-menu-item></div></ui-menu></div>" },
    { title: "A submenu", markup: "<div><ui-button id=\"share-menu\">Share</ui-button><ui-menu for=\"share-menu\"><ui-menu-item value=\"link\">Copy link</ui-menu-item><ui-menu-item>Send to<ui-menu><ui-menu-item value=\"mail\">Mail</ui-menu-item><ui-menu-item value=\"chat\">Chat</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A button in a menu", markup: "<ui-menu><ui-button>Copy</ui-button></ui-menu>", breaks: "accepts", fix: "<ui-menu><ui-menu-item>Copy</ui-menu-item></ui-menu>" },
  ],
  behaviour: [
    "At each open menu.js measures the parent menu's padding and border and writes them as `--popup-x` on a submenu (the channel a menu at a point uses for its left edge, which a submenu never needs); a menu with side=\"end\" and no parent menu has none and steps off its trigger by its own padding and border, a flush one by its border alone.",
    "It is popover=\"auto\": opening it closes another auto popover that is not its ancestor, and a submenu, a DOM child of its parent, keeps the parent open. Its trigger may be any element of the document with an id; under an open modal dialog the menu must be inside the dialog, or it is inert.",
    "Opening it, by its trigger, the open property, setOpen(true) or openAt(), puts focus on its first enabled item (its last for Up on the trigger). While it is open focus is on one of its items, unless none is enabled (focus stays on the trigger); when the focused item is removed, focus moves to the enabled item now at its place, else the nearest one before it. The focused item is :state(active). Items that are not drawn (their own hidden, or a hidden group's) are never focused, matched by typeahead or listed by items(). A pointer moving over an enabled item focuses it; the pointer crossing or pressing a menu's own padding, a separator or a group, a submenu's included, keeps focus where it is and closes nothing.",
    "A mouse press on the trigger of an open menu closes it: the browser's light dismiss closes it at the release and the click that follows does not open it again (measured with a mouse; a touch tap is not).", "A mouse that has not moved (the menu opened under a resting pointer) does not take focus from the keys.",
    "A click on an enabled item that holds no submenu (a real one, or Enter's) closes the menu and every menu it sits in, focus on the outermost menu's trigger, after the item's own click listeners; a listener on the item that moved focus out of the menus keeps it where it put it; a listener that prevents the click keeps it open. Space on a checkbox or radio item clicks it and keeps it open. A disabled item does nothing and keeps it open.",
    "Escape is heard on the menu as it bubbles, not on the window: a control inside that handles its own Escape keeps it. The menu prevents it, so an open modal dialog stays open, and closes only itself: a submenu goes back to its item, a menu to its trigger, and one opened by openAt() to what held focus before.",
    "Tab and Shift+Tab close every open menu of the chain: focus goes to the outermost trigger, and the key moves focus on from there, not from the menu's place in the document.",
    "A press outside, or focus going outside the menu, its trigger and its open submenus, closes it and moves no focus (core/dismiss.js, with escape off; the browser's own light dismiss of an auto popover too).",
    "Right on an item that holds a submenu (Left under rtl), or Enter, Space or a click on it, opens the submenu on its first item; Left (Right under rtl) or Escape in the submenu closes it with focus on that item. A mouse that rests on an item with a submenu for 100 ms opens it too, with focus still on the item, so a pointer passing by moves no focus into it; a click, Enter or Right then goes to its first item, and the pointer over one of its items focuses that item. The pointer may cross the items between on its way to the open submenu: while it is inside the triangle from where it left the submenu's item to the submenu's near side they take no focus and it stays open; resting 300 ms on one of them gives that item the focus, which closes the submenu. A touch or a pen opens it by a tap. The two times are inputs in menu.js, after Radix's menu.",
    "openAt(x, y) opens it at that point in viewport coordinates (its left edge there, its right edge under rtl) through --popup-x and --popup-y, slid back inside the viewport when it would overflow, with no anchor, under :state(point).",
    "With align end the end edges are level in place of the start edges, below and above, mirrored under rtl; where that would cross the viewport's edge it slides to stay inside, under rtl flush with that edge (there :state(flush) means flush right).",
    "Below its trigger one margin away, the start edges level, above when it does not fit (position-area bottom span-right, flip-block). Its width is whole steps of the control height: its widest row, measured at the open, rounded up to the next step, at least its trigger's width (a submenu and a menu at a point have none to match), at most --popup-cap (12 steps) and the viewport less two page margins; a longer row is cut with an ellipsis and keeps its whole text as its name. A submenu at the end of its item, its border against the outside of the parent's border and its first row level with the item; at the start side when it does not fit (flip-inline). Under dir=\"rtl\" all of it is mirrored by one anchor() inset per axis (core/popup.js): from the trigger's right edge, flush with the viewport's left edge where it would run past it, a submenu to the left of its item; Left opens a submenu and Right closes it; openAt puts the menu's right edge at the point. Under rtl the place its fallbacks reach (flush, above) is read at the open and becomes its own rule (:state(flush), :state(above)); in either direction a menu that fits neither below nor above (its fallbacks slid it over its trigger) is read then as :state(capped), on the side with more room (:state(above) there), one margin off its trigger, capped to the viewport's edge and scrolling, so a submenu inside sits beside its item in WebKit too, which places a box anchored inside a popup a fallback moved as if that popup were at its base place; the place read at the open holds while it is open, as the fallbacks' remembered place did (measured, three engines): a flush or capped menu stays at its edge when its trigger moves, and only one above its trigger may still be moved by a fallback. Left to that WebKit gap: under ltr a submenu of a menu flipped above near the bottom, and in either direction a third-level submenu of a submenu moved by its own fallback.",
    "`open` is a property, not a prop: whether the menu is showing. Setting it true opens it under its trigger with focus on the first item (nothing while the trigger is disabled), false closes it; it is state, not a change key, and fires no beforechange, input or change. It has no disabled prop: a disabled trigger (:disabled, a disabled fieldset, aria-disabled=true) opens nothing.",
  ],
  decisions: {
    "props.flush": ["D115"],
    "children.label": ["D166"],
    "states.capped": ["L-516", "D239"],
    "properties.--menu-step": ["D59"],
    "properties.--menu-cap": ["D67"],
    "properties.--menu-flush-end-width": ["D115"],
    "properties.--menu-label-fg": ["D166"],
    "properties.--menu-rim": ["D90"],
    "behaviour.Below its trigger": ["D59", "D67", "L-516"],
  },
});
