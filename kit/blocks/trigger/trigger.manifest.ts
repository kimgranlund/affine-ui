import { defineBlock } from '../../manifest.ts';

const PANEL = "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle><div data-part=\"panel\" popover aria-label=\"Settings\"><ui-button>Theme</ui-button></div></block-trigger>";

const PLACES = ["top-left", "top", "top-right", "right", "bottom-right", "bottom", "bottom-left", "left"];

/** <block-trigger>, the floating trigger. Consuming and authoring rules: ../CLAUDE.md */
export default defineBlock({
  id: "trigger",
  tag: "block-trigger",
  class: "BlockTrigger",
  base: "UIElement",
  file: "trigger.js",
  css: "trigger.css",
  level: "control",
  summary: "One floating square a person drags to one of eight places at the viewport's edges, or moves with Space and the arrows; it remembers its place and steps aside from the focused element; pressed, it opens a panel beside it, away from the nearest edge.",
  props: [
    { name: "place", type: "enum", values: PLACES, default: "bottom-right", purpose: "state", note: "Where the person put it. The attribute is the starting place; a place stored under storage-key wins at connect. A person's move writes it and stores it; the attribute follows, and is removed at the default place; a script's write moves it and stores nothing." },
    { name: "storageKey", type: "string", default: "affine-ui-trigger", purpose: "config", note: "The localStorage key of the stored place. Empty: nothing is read or stored. Storage that throws is the same as empty." },
  ],
  children: [
    { part: "handle", by: "author", what: "A block-trigger-handle with an aria-label, first: the square a person drags, tabs to and activates." },
    { part: "panel", by: "author", what: "A div with a popover attribute, after the handle, named by an aria-label: what the handle opens. It is made popover=\"auto\" and, with no role written, role dialog." },
  ],
  regions: [
    { part: "handle", required: true, what: "A block-trigger-handle, first child, named by its aria-label; it may hold a ui-icon." },
    { part: "panel", required: false, what: "A div[popover] the handle opens beside it, on the side away from the nearest edge. Without one the handle opens nothing." },
  ],
  uses: { components: ["icon"], patterns: [] },
  private: ["handle"],
  events: [
    { name: "placed", when: "Where it shows changed: a person's drag or keyboard move, or a step aside from the focused element and back. A script's write to `place` fires no `placed`, unless it is stepped aside: then the write that frees it fires one with source `avoid`.", detail: "{ place, previous, source: 'pointer' | 'keyboard' | 'avoid' }" },
  ],
  states: [...PLACES, "dragging", "open"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--margin", "--region-padding", "--surface-padding", "--surface-radius"],
  colors: ["--color-bench", "--color-edge", "--color-ink"],
  properties: [
    { name: "--block-trigger-inset", default: "var(--region-padding, 1.5em)", note: "From the viewport's edges: S at the Product tier." },
    { name: "--block-trigger-size", default: "var(--control-height, 2.375em)", note: "The handle's side: H." },
    { name: "--block-trigger-panel-max-width", default: "calc(12 * var(--control-height, 2.375em))", note: "The panel's widest: 12H (a starting value). It is also kept one inset from the viewport's far edge." },
    { name: "--block-trigger-panel-gap", default: "var(--margin, 0.4375em)", note: "Between the handle and the panel, on the side it opens: M." },
    { name: "--block-trigger-panel-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))", note: "The border is inside the padding, as on a card." },
    { name: "--block-trigger-panel-border-width", default: "var(--border, 1px)" },
    { name: "--block-trigger-panel-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--block-trigger-panel-radius", default: "var(--surface-radius, 1.0625em)" },
    { name: "--block-trigger-panel-bg", default: "var(--color-bench, white)", note: "The ground: no shadow separates the panel, only the edge and the gap." },
    { name: "--block-trigger-panel-fg", default: "var(--color-ink, black)" },
  ],
  a11y: { role: null, name: "None: the handle is the button, named by its aria-label.", keys: ["Enter, or Space tapped, activates the handle: it opens the panel and focus goes to the first focusable element inside, or closes it", "Escape closes the panel and focus goes back to the handle; a control inside that takes Escape (an open ui-select) keeps the first one", "Space held and an arrow moves one place, over the centre", "Escape while Space is held puts the place back"], keymap: [
    { says: "Enter, or Space tapped, activates the handle: it opens the panel and focus goes to the first focusable element inside, or closes it", markup: PANEL, start: "block-trigger-handle", keys: ["Enter"], expect: { focus: "div[data-part=\"panel\"] ui-button", states: { open: true } } },
    { says: "Enter, or Space tapped, activates the handle: it opens the panel and focus goes to the first focusable element inside, or closes it", markup: PANEL, start: "block-trigger-handle", keys: ["Space"], expect: { focus: "div[data-part=\"panel\"] ui-button", states: { open: true } } },
    { says: "Escape closes the panel and focus goes back to the handle; a control inside that takes Escape (an open ui-select) keeps the first one", markup: PANEL, start: "block-trigger-handle", before: ["Enter"], keys: ["Escape"], expect: { focus: "block-trigger-handle", states: { open: false } } },
    { says: "Space held and an arrow moves one place, over the centre", start: "block-trigger-handle", keys: ["Space+ArrowLeft"], expect: { focus: "block-trigger-handle", attrs: { "block-trigger": { place: "bottom" } }, states: { bottom: true } } },
  ] },
  example: "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle></block-trigger>",
  examples: [
    { title: "handle focused", markup: "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle></block-trigger>", state: "focus-visible" },
    { title: "with a panel", markup: "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the settings\">+</block-trigger-handle><div data-part=\"panel\" popover aria-label=\"Settings\"><p>Theme, text size and zoom.</p></div></block-trigger>" },
  ],
  notes: [
    "It is a manual popover shown at connect, so it floats in the top layer above the page; a modal dialog makes it inert by the browser's rule. It sets popover=\"manual\" unless the author wrote a popover attribute.",
    "Its states name where it shows: the place, or while it steps aside from the focused element, the place it stepped to. `place` keeps the person's place, and `shown` (a property) reads where it shows.",
    "A drag starts when the pointer leaves the handle's box at the press; a release inside it is a click. A release snaps to the cell of the viewport's 3×3 thirds under the pointer; the centre cell goes to the nearest edge's centre. The click that ends a drag is swallowed. While dragging it follows the pointer by an inline translate and has the state dragging.",
    "Space held and an arrow moves one cell, skipping the centre; Escape while Space is held puts back the place it had at the first move of that hold; the Space release after a move does not activate. Each move is stored.",
    "When it would cover the focused element (outside it), it shows at the nearest place that covers nothing and stores nothing; it goes back when focus moves on or leaves (a task after the focusout). It looks again only on focus changes and on its own moves, not on scroll or resize.",
    "Its storage is read and written inside try: in a frame that refuses storage it starts from the attribute, with no error.",
    "The panel is an auto popover anchored to the handle, one --margin from it: below at the top places, above at the bottom ones, beside it and running down at the left and right middles; at a corner it runs away from the side edge, at the top and bottom middles to the right. It follows where the trigger shows, also while stepped aside. Its width is at most 12H and its box keeps one inset from the viewport's far edges, so it needs no fallback and never covers the handle; past that its content scrolls. position-area takes physical keywords only at the floor, so the sides are written for left to right: dir=\"rtl\" is not meant to mirror them, and was not measured.",
    "A click on the handle opens or closes it; focus goes to the first focusable element inside. It closes on Escape (the browser's: an open ui-select's list inside takes the first Escape, the second closes the panel), a press outside, focus leaving the panel and handle, and the first move of a drag. When it closes with focus inside, focus goes back to the handle, unless focus moved to an element outside; a modal dialog opened from the panel closes the panel, and when it closes focus goes to the handle. The handle and panel are found at connect.",
  ],
});
