import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Shift+F10 on the target opens the menu at the target, on its first item",
  "Escape closes the menu, focus back on the target",
  "Tab and Shift+Tab close the menu, and focus moves on from the target",
];

const C = `<ui-context-menu><div data-part="target">Canvas</div><ui-menu><ui-menu-item value="cut">Cut</ui-menu-item><ui-menu-item value="copy">Copy</ui-menu-item><ui-menu-item value="paste">Paste</ui-menu-item></ui-menu></ui-context-menu>`;
const target = '[data-part="target"]';
const at = (v: string) => `ui-menu-item[value="${v}"]`;
const open = { "ui-menu:state(open)": true, "ui-menu:state(point)": true };
const shut = { "ui-menu:state(open)": false, "ui-menu:state(point)": false };

/** <ui-context-menu>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "context-menu",
  tag: "ui-context-menu",
  class: "UIContextMenu",
  base: "UIElement",
  file: "context-menu.js",
  css: "context-menu.css",
  kinds: ["group"],
  summary: "A target and the ui-menu it opens at the pointer on a right click or a long press with touch or pen, or at the target on Shift+F10. The menu is a ui-menu opened with openAt; the element only wires the two.",
  use: "Commands on a thing a person points at (a canvas, a row, a file) that would crowd the page as buttons, offered beside the same commands elsewhere: a context menu is hidden until asked for.",
  status: "experimental",
  props: [
    { name: "disabled", type: "boolean", default: false, note: "The browser's own menu comes back: a right click and Shift+F10 on the target are left alone, an open menu closes, and the tabindex the element wrote on the target goes, once focus has left it (an author's stays). For a target that is locked, or a mode in which the page's commands do not apply.", purpose: "state" },
  ],
  children: [
    { part: "target", by: "author", what: "The element a right click or Shift+F10 opens the menu on, marked data-part=\"target\". It gets tabindex 0 unless the author wrote a tabindex, or the element is disabled. It takes focus, so give it a role and a name (`role=\"group\" aria-label=\"Canvas\"`).", count: "one" },
    { part: "", by: "author", what: "One ui-menu, with no `for`: its items are the commands.", accepts: ["control"], count: "one" },
  ],
  effects: [
    { on: "control", does: "Opens its ui-menu with openAt at the pointer or at the target, after moving focus to the target" },
  ],
  events: [
    { name: "contextmenu", when: "The platform's, on the target: prevented by the element when it opens the menu, and left alone while it is disabled. A page that prevents it first keeps the menu shut." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [
    { name: "--context-menu-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "On the target, while it has visible focus." },
    { name: "--context-menu-focus-offset", default: "0px" },
  ],
  a11y: { role: null, name: "None of its own: the target is the author's element, named as the author names it; the menu is a ui-menu with no trigger, so it has no name unless the author gives it aria-label.", keys: KEYS,
    apgPattern: { name: "Menu and Menubar", url: "https://www.w3.org/WAI/ARIA/apg/patterns/menubar/" },
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: C, start: "tab", keys: ["Shift+F10"], expect: { focus: at("cut"), active: at("cut"), states: open } },
      { says: KEYS[1], markup: C, start: "tab", before: ["Shift+F10", "ArrowDown"], keys: ["Escape"], expect: { focus: target, states: shut } },
      { says: KEYS[2], markup: C, start: "tab", before: ["Shift+F10"], keys: ["Tab"], expect: { focus: "next", states: shut } },
      // The span is in the element, not before it, so that the row's root is the element: the same row is run with disabled set on the root.
      // Shift+Tab from the menu would land on the target alone, the element before it, by the browser; the menu's code closes it and moves on from the target.
      { says: KEYS[2], markup: C.replace("<ui-context-menu>", "<ui-context-menu><span tabindex=\"0\" id=\"k-ahead\">Ahead</span>"), start: target, before: ["Shift+F10"], keys: ["Shift+Tab"], expect: { focus: "#k-ahead", states: shut } },
    ],
  },
  example: "<ui-context-menu><div data-part=\"target\" role=\"group\" aria-label=\"Canvas\">Right-click the canvas, or focus it and press Shift+F10</div><ui-menu><ui-menu-item value=\"cut\">Cut</ui-menu-item><ui-menu-item value=\"copy\">Copy</ui-menu-item><hr><ui-menu-item value=\"paste\">Paste</ui-menu-item></ui-menu></ui-context-menu>",
  examples: [
    { title: "Checkable items and a submenu", markup: "<ui-context-menu><div data-part=\"target\" tabindex=\"0\" role=\"group\" aria-label=\"Layer\">Layer 1</div><ui-menu aria-label=\"Layer\"><ui-menu-item type=\"checkbox\" value=\"visible\" checked>Visible</ui-menu-item><ui-menu-item type=\"checkbox\" value=\"locked\">Locked</ui-menu-item><ui-menu-item>Move to<ui-menu><ui-menu-item value=\"front\">Front</ui-menu-item><ui-menu-item value=\"back\">Back</ui-menu-item></ui-menu></ui-menu-item></ui-menu></ui-context-menu>" },
    { title: "Disabled: the browser's own menu", markup: "<ui-context-menu disabled><div data-part=\"target\" role=\"group\" aria-label=\"Locked canvas\">Locked</div><ui-menu><ui-menu-item value=\"cut\">Cut</ui-menu-item></ui-menu></ui-context-menu>" },
  ],
  rules: [],
  counterExamples: [
    { title: "Two menus", markup: "<ui-context-menu><div data-part=\"target\">Canvas</div><ui-menu><ui-menu-item>Cut</ui-menu-item></ui-menu><ui-menu><ui-menu-item>Copy</ui-menu-item></ui-menu></ui-context-menu>", breaks: "count", fix: "<ui-context-menu><div data-part=\"target\">Canvas</div><ui-menu><ui-menu-item>Cut</ui-menu-item><ui-menu-item>Copy</ui-menu-item></ui-menu></ui-context-menu>" },
  ],
  behaviour: [
    "A long press: a touch or pen resting on the target for 700 ms opens it at that point; a mouse does not. A move past 10px, a scroll, a second pointer, lifting early, a cancelled pointer, a contextmenu (which opens it by its own path, so it opens once) and disabled call it off. The menu takes the pointer that is still down, so lifting it neither light-dismisses the menu nor presses what is underneath, and that release's click is swallowed. On plain text the menu wins over the platform: while a finger is down no selection starts in the target, where the primary pointer is coarse (a pen on such a device too) text in the target cannot be selected, and it never shows the system callout, so give a person another way to copy its text. A finger's press that starts in something editable (an input that takes text or a date, not a checkbox, radio, button, range, color or file one, textarea, select, contenteditable but not a contenteditable=false part of it, ui-input, ui-textarea, ui-number, ui-combobox, ui-date-picker, ui-otp) is the platform's: nothing opens after 700 ms and its selection and paste stay; a contextmenu the platform fires there still opens the menu. A pen selects and places its caret as a mouse does, in fields and in text (but not in the target's text on a device whose primary pointer is coarse), and its long press opens the menu in either. The press is always on; disabled turns it off. Neither 700 ms nor 10px is derived: both are inputs named in context-menu.js. The suite drives it with dispatched touch and pen events; a held touch in Chromium (through the DevTools protocol) opened it, kept it open at the release and clicked nothing underneath. Real devices, a real pen and iOS Safari, which fires no contextmenu for a long press, were not tested.",
    "disabled takes effect at once: a menu that is open closes, and one waiting for the button's release does not open. It says nothing to assistive technology: the target is the author's element, so give it aria-disabled where the thing itself is off. Enabled again, the target gets its tabindex back.",
    "A contextmenu event on the target (a right click, the menu key) is prevented and opens the menu with openAt at the event's point, the menu's start corner there, slid back inside the viewport when it would overflow. A contextmenu whose point is not over the target (one a key made) opens it at the target, as Shift+F10 does.",
    "When the contextmenu comes while a button is still held (macOS fires it at the press), the menu opens a task after that pointer's release, at the press's point: the browser's light dismiss of an auto popover closes one shown before the release when the release is not on it. Measured with a trusted Control+click in Chromium and WebKit (each fires a trusted contextmenu at the press with the button held) and, in Firefox, which fires none for it, a trusted press and release around a dispatched one; the check's drive has no right button, so the order after the release (Windows) is a dispatched event only. The wait is a pointerup and a timer, not part of `settled`. A contextmenu a platform makes from a long press with the finger still down opens it the same way, and the menu takes the pointer, except for a press that began in something editable: the element does not follow that one, and whether the menu stays open at its release was not measured.",
    "Shift+F10 on the target, prevented, opens the menu at the target's start edge and bottom, clamped into the viewport, on its first item. A contextmenu the browser makes from that key in the same task is ignored.",
    "Opening moves focus to the target first, without scrolling, so Escape, Tab, Shift+Tab and an item's click give focus back to the target (ui-menu's openAt), whatever held focus before the right click.",
    "The target and the menu are looked up at each event, so one added or replaced by a script is used at once; a new target gets tabindex 0 unless it has one. A contextmenu or Shift+F10 already prevented, by a context menu nested inside the target, is left alone. A right click inside the open menu is not the target's and does nothing.",
    "The element draws nothing but the target's focus ring; the menu's look and keys are ui-menu's. Under dir=\"rtl\" the menu runs to the left of its point (ui-menu's openAt), and Shift+F10 opens it at the target's right (start) edge.",
  ],
});
