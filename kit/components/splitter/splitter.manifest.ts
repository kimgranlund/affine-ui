import { defineComponent } from '../../manifest.ts';

const panes = "<div data-part=\"start\">Navigation</div><div data-part=\"end\">Content</div>";
const example = `<ui-splitter aria-label="Sidebar">${panes}</ui-splitter>`;
const handle = '[data-part="handle"]';
const now = (value: string, changes = 1) => ({ attrs: { [handle]: { "aria-valuenow": value } }, changes });
const sideways = "Left and Right Arrow move the handle of a horizontal splitter one step, mirrored right to left";
const upDown = "Up and Down Arrow move the handle of a vertical splitter one step";
const ends = "Home and End move the handle to min and to the last step at or under max";

/** <ui-splitter>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "splitter",
  tag: "ui-splitter",
  class: "UISplitter",
  base: "UIElement",
  file: "splitter.js",
  css: "splitter.css",
  kinds: ["group"],
  summary: "Two panes and a handle between them that the person drags or moves with the keys: the WAI-ARIA window splitter. The handle is one gutter wide with a line one border thick.",
  use: "Two regions whose split the person sets: a sidebar beside content, a list above its detail, a source beside its preview.",
  status: "experimental",
  props: [
    { name: "value", type: "number", default: 50, note: "The start pane's share of the room, in percent: read snapped to a step from min and held inside min and max. A key, a drag or an action changes it through beforechange; a property write changes it silently. The attribute follows the property.", purpose: "state" },
    { name: "min", type: "number", default: 0, note: "The start pane's smallest share, held inside 0 to 100.", purpose: "config" },
    { name: "max", type: "number", default: 100, note: "The start pane's largest share, held inside min to 100.", purpose: "config" },
    { name: "step", type: "number", default: 1, note: "What one arrow key moves; 0 or less, or not a number, reads as 1.", purpose: "config" },
    { name: "orientation", type: "enum", default: "horizontal", values: ["horizontal", "vertical"], note: "Which way the panes lie. The handle's aria-orientation is the other: a handle between panes side by side is a vertical line.", purpose: "config", valueNotes: {
      horizontal: "The panes side by side, start at the inline start: a sidebar beside content. Left and Right move the handle, mirrored in a right-to-left page.",
      vertical: "The panes stacked, start on top: a list above its detail. Up and Down move the handle. Give the splitter a height.",
    } },
  ],
  children: [
    { part: "start", by: "author", what: "The first pane, the one value measures: the inline-start one, or the top one when vertical. Gets an id when it has none, for the handle's aria-controls." },
    { part: "handle", by: "element", what: "The handle, a span created right after the start pane: role separator, a tab stop, aria-valuenow, -valuemin, -valuemax, -orientation, -controls, and aria-labelledby naming the element's name. One gutter wide, with a line one border thick down its middle." },
    { part: "end", by: "author", what: "The second pane, which takes the rest." },
  ],
  effects: [],
  events: [
    { name: "beforechange", when: "Before each new value from a key, a drag or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`, `value` the snapped number the property will read. Reason `step-key` (an arrow key, Home, End), `drag` (a move of the drag, and the restore of a cancelled pointer) or `imperative` (`setValue()`, `increment()`, `decrement()`). Cancel it to refuse: a refused key changes nothing, a refused move leaves the handle where it is and the drag carries on. The restore after a pointercancel is not cancelable. Never for a property write or the release's change.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "Each time the value changes during a drag, at a key, and on `setValue()`, `increment()`, `decrement()` or an agent's action. A cancelled pointer fires one for the restored value if the drag fired any." },
    { name: "change", when: "At the release of a drag that left the value other than at the press, and at a key, `setValue()`, `increment()`, `decrement()` or an agent's action." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--gutter"],
  colors: ["--color-edge-hover", "--color-line"],
  properties: [
    { name: "--splitter-handle-size", default: "var(--gutter, 0.4375em)", note: "The handle's hit area across the split: one gutter." },
    { name: "--splitter-line-width", default: "var(--border, 1px)", note: "The line drawn down the middle of the handle." },
    { name: "--splitter-line-color", default: "var(--color-line, gainsboro)" },
    { name: "--splitter-hover-line-color", default: "var(--color-edge-hover, darkgray)", note: "The handle's line under the pointer, where a pointer can hover, and while it is held or dragged (`:active`): the scale's hovered border step." },
    { name: "--splitter-focus-ring", default: "var(--focus-ring, 2px solid deepskyblue)", note: "On the handle." },
    { name: "--splitter-focus-offset", default: "0px", note: "On the element's own edge by default (D66); a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--splitter-ring-room", default: "2px", note: "How far the handle stops short of the element's edges along it: the focus ring's width, so the handle's ring at no offset (D66) stays inside the element, and a parent that clips does not cut it. The panes do not move; the handle's line is that much shorter at each end. A pick of L-038, not a derived length." },
  ],
  a11y: {
    role: "group (on the element, named by its aria-label); the created handle is a separator with aria-valuenow, aria-valuemin, aria-valuemax, aria-orientation and aria-controls",
    name: "aria-label (or aria-labelledby) on the element, naming the start pane (\"Sidebar\"); the handle is named by the same through aria-labelledby.",
    keys: [sideways, upDown, ends],
    apgPattern: { name: "Window Splitter", url: "https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/" },
    tabStops: 1,
    keymap: [
      { says: sideways, start: "tab", keys: ["ArrowRight"], expect: { focus: handle, ...now("51") } },
      { says: sideways, start: handle, keys: ["ArrowLeft", "ArrowLeft"], expect: now("48", 2) },
      { says: sideways, markup: `<ui-splitter dir="rtl" aria-label="Sidebar">${panes}</ui-splitter>`, start: handle, keys: ["ArrowLeft"], expect: now("51") },
      { says: sideways, markup: `<ui-splitter orientation="vertical" aria-label="List" style="height:12em">${panes}</ui-splitter>`, start: handle, keys: ["ArrowRight", "ArrowDown"], expect: now("51") },
      { says: upDown, markup: `<ui-splitter orientation="vertical" aria-label="List" style="height:12em">${panes}</ui-splitter>`, start: handle, keys: ["ArrowDown"], expect: now("51") },
      { says: upDown, markup: `<ui-splitter orientation="vertical" aria-label="List" style="height:12em">${panes}</ui-splitter>`, start: handle, keys: ["ArrowUp"], expect: now("49") },
      { says: upDown, start: handle, keys: ["ArrowDown", "ArrowDown", "ArrowRight"], expect: { attrs: { [handle]: { "aria-valuenow": "51", "aria-orientation": "vertical" } }, changes: 1 } },
      { says: ends, markup: `<ui-splitter min="20" max="70" aria-label="Sidebar">${panes}</ui-splitter>`, start: handle, keys: ["Home"], expect: now("20") },
      { says: ends, markup: `<ui-splitter min="20" max="70" aria-label="Sidebar">${panes}</ui-splitter>`, start: handle, keys: ["End"], expect: now("70") },
    ],
  },
  example,
  examples: [
    { title: "A narrower start and limits", markup: `<ui-splitter value="30" min="15" max="60" aria-label="Sidebar">${panes}</ui-splitter>` },
    { title: "Stacked, with a height", markup: `<ui-splitter orientation="vertical" aria-label="List" style="height:20em">${panes}</ui-splitter>` },
    { title: "A coarser step", markup: `<ui-splitter step="5" aria-label="Source">${panes}</ui-splitter>` },
  ],
  rules: [
    { id: "needs-name", text: "A splitter needs a name: give it aria-label or aria-labelledby naming its start pane; the handle is named by it." },
  ],
  counterExamples: [
    { title: "A splitter with no name", markup: `<ui-splitter>${panes}</ui-splitter>`, breaks: "needs-name", fix: example },
  ],
  behaviour: [
    "Its `static agent` names key `value`; the state `min`, `max`, `step` and `orientation`; the actions `setValue`, `increment` and `decrement`; and `commits: ['value']`, so an agent reports a drag once, at its change.",
    "A press on the handle moves nothing: the handle keeps the place the pointer took it by, so the first move does not jump. Only the primary pointer's drag counts, and it follows only that pointer's id.",
    "The drag ends at the release, at a lost pointer capture, or at a move with the primary button up; the release fires change only if the value is other than at the press, or at the last key pressed during the drag. A pointercancel (a touch the browser took for a scroll) ends it with the value back where it was at the press, one input if the drag had fired any, and no change.",
    "The handle sets touch-action: pan-y when horizontal and pan-x when vertical: a swipe along the handle scrolls the page, one across it drags.",
    "A right-to-left horizontal splitter puts the start pane at the right; Left then moves the handle to the left, which makes the start pane larger, and a drag follows the pointer the same way.",
    "The name is read when the element connects: the handle's aria-labelledby is the element's own aria-labelledby, else the element's id (made when it has none). An id the element made, and an attribute it wrote on the handle, are removed on disconnect.",
    "The element is a grid of three tracks, start, handle and end (rows when vertical), sized on the element: a pane's own font size, padding or border moves nothing. A drag reads the element's content box, so its own padding and border do not make the handle lag the pointer.",
    "A drag selects no text: while it is held, the document's selectstart is cancelled (WebKit starts a selection across the panes from a press on the handle). A press inside a pane selects as usual.",
    "A pane may shrink below its content (min-width and min-height 0), and its overflow is the author's: set overflow: auto on a pane to scroll it. The kit sets none, since a scrolling pane is a Tab stop in Firefox.",
    "Enter to collapse and restore (optional in the APG pattern) is not built. There is no disabled state.",
    "The panes are the author's and are never moved or wrapped; the element moves only its own created handle, to right after the start pane.",
  ],
});
