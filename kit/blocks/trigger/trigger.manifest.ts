import { defineBlock } from '../../manifest.ts';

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
  summary: "One floating square a person drags to one of eight places at the viewport's edges, or moves with Space and the arrows; it remembers its place and steps aside from the focused element.",
  props: [
    { name: "place", type: "enum", values: PLACES, default: "bottom-right", role: "state", note: "Where the person put it. The attribute is the starting place; a place stored under storage-key wins at connect. A person's move writes it and stores it; the attribute follows, and is removed at the default place; a script's write moves it and stores nothing." },
    { name: "storageKey", type: "string", default: "affine-ui-trigger", role: "config", note: "The localStorage key of the stored place. Empty: nothing is read or stored. Storage that throws is the same as empty." },
  ],
  children: [
    { part: "handle", by: "author", what: "A block-trigger-handle with an aria-label, first: the square a person drags, tabs to and activates." },
    { part: "panel", by: "author", what: "What the handle opens. Hidden and inert until the panel is built." },
  ],
  regions: [
    { part: "handle", required: true, what: "A block-trigger-handle, first child, named by its aria-label; it may hold a ui-icon." },
    { part: "panel", required: false, what: "Hidden and inert for now: the handle opens nothing yet." },
  ],
  uses: { components: ["icon"], recipes: [] },
  private: ["handle"],
  events: [
    { name: "placed", when: "Where it shows changed: a person's drag or keyboard move, or a step aside from the focused element and back. A script's write to `place` fires no `placed`, unless it is stepped aside: then the write that frees it fires one with source `avoid`.", detail: "{ place, previous, source: 'pointer' | 'keyboard' | 'avoid' }" },
  ],
  states: [...PLACES, "dragging"],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--region-padding"],
  colors: [],
  properties: [
    { name: "--block-trigger-inset", default: "var(--region-padding, 1.5em)", note: "From the viewport's edges: S at the Product tier." },
    { name: "--block-trigger-size", default: "var(--control-height, 2.375em)", note: "The handle's side: H." },
  ],
  a11y: { role: null, name: "None: the handle is the button, named by its aria-label.", keys: ["Enter, or Space tapped, activates the handle", "Space held and an arrow moves one place, over the centre", "Escape while Space is held puts the place back"] },
  example: "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle></block-trigger>",
  examples: [
    { title: "handle focused", markup: "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle></block-trigger>", state: "focus-visible" },
  ],
  notes: [
    "It is a manual popover shown at connect, so it floats in the top layer above the page; a modal dialog makes it inert by the browser's rule. It sets popover=\"manual\" unless the author wrote a popover attribute.",
    "Its states name where it shows: the place, or while it steps aside from the focused element, the place it stepped to. `place` keeps the person's place, and `shown` (a property) reads where it shows.",
    "A drag starts when the pointer leaves the handle's box at the press; a release inside it is a click. A release snaps to the cell of the viewport's 3×3 thirds under the pointer; the centre cell goes to the nearest edge's centre. The click that ends a drag is swallowed. While dragging it follows the pointer by an inline translate and has the state dragging.",
    "Space held and an arrow moves one cell, skipping the centre; Escape while Space is held puts back the place it had at the first move of that hold; the Space release after a move does not activate. Each move is stored.",
    "When it would cover the focused element (outside it), it shows at the nearest place that covers nothing and stores nothing; it goes back when focus moves on or leaves (a task after the focusout). It looks again only on focus changes and on its own moves, not on scroll or resize.",
    "Its storage is read and written inside try: in a frame that refuses storage it starts from the attribute, with no error.",
  ],
});
