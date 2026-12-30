import { defineComponent } from '../../manifest.ts';

const row = (n: number) => `<div>Build ${400 + n} passed on main</div>`;
const rows = [1, 2, 3, 4, 5, 6, 7, 8].map(row).join('');
const example = `<ui-list style="max-block-size:9em">${rows}</ui-list>`;
const across = (attrs = '') => `<ui-list orientation="horizontal"${attrs} style="max-inline-size:20em">${rows}</ui-list>`;
const KEY_AXIS = "Down and Up on a vertical list, Right and Left on a horizontal one (mirrored right to left), scroll it by one child";
const KEY_ENDS = "Home and End scroll it to its start and its end";

/** <ui-list>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "list",
  tag: "ui-list",
  class: "UIList",
  base: "UIElement",
  file: "list.js",
  css: "list.css",
  kinds: ["group"],
  summary: "A column of any children that scrolls down, or with orientation horizontal a row that scrolls sideways with its scrollbar hidden; a Tab stop while it overflows, and its arrows scroll it.",
  use: "More children than their room holds, all of them reachable, one after another in one direction: a feed of cards, a row of suggestions, a long log in a set height.",
  avoid: [
    { when: "A few children that fit their room, in a column or a row, and the page grows to hold them", instead: "ui-stack", why: "A list that never overflows is a stack with a scroll box it does not use; ui-stack has the system's gaps and a row that wraps." },
    { when: "Slides of one subject shown one at a time, that the person steps along with controls", instead: "ui-carousel", why: "A list shows as many children as fit and has no previous and next controls, picker or selected slide." },
  ],
  status: "experimental",
  props: [
    { name: "orientation", type: "enum", default: "vertical", values: ["vertical", "horizontal"], note: "The axis it lays out and scrolls along. A2UI's direction.", purpose: "config", valueNotes: {
      vertical: "A column that scrolls down: it scrolls once its content passes its set greatest height or the height its container gives it. Children are as wide as the list.",
      horizontal: "A row that scrolls sideways, its scrollbar hidden where the engine allows (scrollbar-width: none; ::-webkit-scrollbar). Each child is as wide as its content, at most the content measure and the list. A hand scroll that ends near a child's start settles there (scroll-snap proximity).",
    } },
    { name: "follow", type: "boolean", default: false, note: "Stay at the end while content is added, as a chat log does: a list at its end when its content grows is scrolled back to the end at once. A scroll away from the end stops it; End or a scroll back starts it. The box followed is the list's own when it scrolls (a set max-block-size, or content already past its room, or a row), else the nearest ancestor that scrolls, else the page.", purpose: "config" },
  ],
  children: [
    { part: "", by: "author", what: "Anything, one after another along the axis: cards, stacks, text, controls. Each keeps its own size along the axis and none is moved, wrapped or given a role.", count: "many" },
  ],
  effects: [],
  events: [],
  states: [
    { name: "overflow", means: "Its content is longer than its room along its axis: it scrolls, and is a Tab stop.", reach: "content longer than the room (the example)" },
    { name: "at-start", means: "It is scrolled to its start, or does not overflow.", reach: "at mount, Home" },
    { name: "at-end", means: "It is scrolled to its end, or does not overflow.", reach: "End, a scroll to the end", drive: { keys: ["End"] } },
    { name: "following", means: "follow is set, the reader has not scrolled away from the end of the box followed and focus is not on a child: new content is scrolled into view.", reach: "follow on a list at its end", drive: { attrs: { follow: "" } } },
  ],
  provides: [],
  consumes: [],
  tokens: ["--levels-group-gap", "--control-row-gap", "--layout-measure"],
  colors: [],
  properties: [
    { name: "--list-gap", default: "var(--levels-group-gap, 1.1875em)", note: "Between the children of a vertical list: the group gap, as ui-stack's column." },
    { name: "--list-horizontal-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the children of a horizontal list: the row gap, as ui-stack's row." },
    { name: "--list-max-size", default: "none", note: "The most a vertical list grows to before it scrolls. None by default: its container gives it a height, or it grows with its content and does not scroll." },
    { name: "--list-item-max-size", default: "var(--layout-measure, 44em)", note: "The widest a child of a horizontal list is, and never wider than the list: the content measure, 44F." },
    { name: "--list-ring-room", default: "2px", note: "The list's padding on every side: the focus ring's width, so a child's ring at no offset is not clipped by the scroll box. A pick, not a derived length, as the splitter's." },
    { name: "--list-scrollbar-width", default: "auto", note: "The scrollbar of a vertical list, a keyword of scrollbar-width: thin for a narrow one where the platform has one, none to hide it. The browser draws it, in the colours of the color-scheme in force. A horizontal list keeps its own hidden." },
    { name: "--list-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "On the list while it has focus from a key." },
    { name: "--list-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
  ],
  a11y: {
    role: null,
    name: "None: it has no role, so no name can be given. A page that wants a list writes role=\"list\" on it and role=\"listitem\" on each child itself, and may then name it with aria-label.",
    keys: [KEY_AXIS, KEY_ENDS],
    apgPattern: null,
    tabStops: 1,
    keymap: [
      { says: KEY_AXIS, start: "tab", keys: ["ArrowDown"], expect: { focus: "ui-list", states: { "at-start": false } } },
      { says: KEY_AXIS, start: "ui-list", before: ["End"], keys: ["ArrowUp"], expect: { focus: "ui-list", states: { "at-end": false } } },
      { says: KEY_AXIS, markup: across(), start: "ui-list", keys: ["ArrowRight"], expect: { states: { "at-start": false } } },
      { says: KEY_AXIS, markup: across(' dir="rtl"'), start: "ui-list", keys: ["ArrowLeft"], expect: { states: { "at-start": false } } },
      { says: KEY_ENDS, start: "ui-list", keys: ["End"], expect: { states: { "at-end": true, "at-start": false } } },
      { says: KEY_ENDS, start: "ui-list", before: ["End"], keys: ["Home"], expect: { states: { "at-start": true, "at-end": false } } },
    ],
  },
  example,
  examples: [
    { title: "A row that scrolls sideways", markup: across() },
    { title: "Short enough to fit: no scroll and no Tab stop", markup: `<ui-list>${row(1)}${row(2)}</ui-list>` },
  ],
  rules: [],
  counterExamples: [
    { title: "An orientation that is not one of the two", markup: `<ui-list orientation="row">${row(1)}</ui-list>`, breaks: "enum-value", fix: `<ui-list orientation="horizontal">${row(1)}</ui-list>` },
  ],
  behaviour: [
    "It is a Tab stop (tabindex 0) only while it overflows, so a person on the keyboard can scroll it (WCAG 2.1.1), and not one when everything is in view; a tabindex the author wrote is never changed. The tabindex it wrote goes when it stops overflowing, and on disconnect.",
    "An arrow on its axis scrolls by one child: the next drawn child's start meets the start of the room, but never further than the room's own size, so a child taller (or wider) than the room is read in pieces. Arrows across the axis, and keys inside a child, are left to the page.",
    "The scroll follows the page's scroll-behavior: instant unless the page sets smooth. A wheel, a touch or a trackpad scrolls it as any scroll box; with its scrollbar hidden, a horizontal list scrolls by Shift and the wheel, a trackpad or the keys.",
    "Its states are kept by core/fit.js: refitted on every scroll and key, when its size or a child's changes, when a child is added or removed, and when text under it changes in place or a descendant's class, style or hidden does. They are kept as they are while the list has no box (hidden, in a closed dialog), and `settled` covers a pending fit.",
    "With `follow` a list at its end stays there as content grows, written at once (behavior instant) so a page's scroll-behavior: smooth cannot read as the reader leaving. Only a move of the scroll the list did not make counts as the reader's: scrolling away stops following, scrolling back to the end or End starts it. While focus is on a child it does not follow and moves no focus, and catches up when focus leaves. It decides with no box as none (hidden, a closed dialog) and a list shown later starts at its end. A vertical list whose own box cannot overflow (no max-block-size, not overflowing: it grows with its content) follows in the nearest ancestor with overflow-y auto or scroll, else in the page's scroll (document.scrollingElement), by the same guards on that box: a scroll away stops it, a scroll back to the end or End starts it, focus inside stops it, its writes are instant. It writes the box's scroll end, so a sticky footer that sits in the flow after the list leaves the last child above it; a footer that overlays the box's bottom (fixed) needs room in the box (padding-block-end on it), since the list reads no scroll-padding. Two following lists in one box each decide alone, from the one scroll: a reader's scroll away stops both, a scroll back starts both; focus inside one stops only that one, and the other still scrolls the shared box. Screen readers were not listened to: it writes no live region, so announcing new content is the page's or a block's.",
    "A vertical list does not cap its children: each is as wide as the list inside its padding, however wide that is. Only a horizontal list caps a child, at the content measure and the list. A page that wants a column at the measure sets max-inline-size on the list or its children.",
    "It has no role: A2UI's List holds any component, and a list role would need every child a listitem, writing over a child's own role (a button, a heading). It reads as its content.",
  ],
  decisions: {
    "properties.--list-ring-room": ["D66"],
    "properties.--list-focus-offset": ["D66"],
  },
});
