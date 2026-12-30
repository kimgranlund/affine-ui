import { defineBlock } from '../../manifest.ts';

const PANEL = "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle><div data-part=\"panel\" popover aria-label=\"Settings\"><ui-button>Theme</ui-button></div></block-trigger>";

const PLACES = ["top-left", "top", "top-right", "right", "bottom-right", "bottom", "bottom-left", "left"];

/** <block-trigger>, the floating trigger. Consuming and authoring rules: ../CONTEXT.md */
export default defineBlock({
  id: "trigger",
  tag: "block-trigger",
  class: "BlockTrigger",
  base: "UIElement",
  file: "trigger.js",
  css: "trigger.css",
  level: "control",
  summary: "One floating square a person drags to one of eight places at the viewport's edges, or moves with Space and the arrows; it remembers its place and steps aside from the focused element; pressed, it opens a panel beside it, away from the nearest edge.",
  use: "For a page with no bar of its own that needs one panel within reach from anywhere: a tool laid over another page.",
  avoid: [
    { when: "The page has a bar or a header that can hold a button", instead: "ui-popover", why: "A popover opened from the bar stays where people look for it, as the site's Settings does." },
  ],
  status: "experimental",
  props: [
    { name: "place", type: "enum", values: PLACES, default: "bottom-right", purpose: "state", note: "Where the person put it. The attribute is the starting place; a place stored under storage-key wins at connect. A person's move writes it and stores it; the attribute follows, and is removed at the default place; a script's write moves it and stores nothing." },
    { name: "storageKey", type: "string", default: "affine-ui-trigger", purpose: "config", note: "The localStorage key of the stored place. Empty: nothing is read or stored. Storage that throws is the same as empty." },
  ],
  children: [
    { part: "handle", by: "author", what: "A block-trigger-handle with an aria-label, first: the square a person drags, tabs to and activates." },
    { part: "panel", by: "author", what: "A div with a popover attribute, after the handle, named by an aria-label: what the handle opens. It is made popover=\"manual\" (so a modal dialog's showModal() leaves it open) and, with no role written, role dialog." },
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
  tokens: ["--control-border", "--control-height", "--control-margin", "--levels-region-padding", "--levels-surface-padding", "--radius-surface", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-blend", "--materials-relief-floating-shade"],
  colors: ["--color-over-1", "--color-edge", "--color-ink", "--color-over-2", "--color-line"],
  properties: [
    { name: "--block-trigger-inset", default: "var(--levels-region-padding, 1.5em)", note: "From the viewport's edges: S at the Product tier." },
    { name: "--block-trigger-size", default: "var(--control-height, 2.375em)", note: "The handle's side: H." },
    { name: "--block-trigger-panel-max-width", default: "calc(12 * var(--control-height, 2.375em))", note: "The panel's widest: 12H (a starting value). It is also kept one inset from the viewport's far edge." },
    { name: "--block-trigger-panel-gap", default: "var(--control-margin, 0.4375em)", note: "Between the handle and the panel, on the side it opens: M." },
    { name: "--block-trigger-panel-padding", default: "calc(var(--levels-surface-padding, 1.5em) - var(--control-border, 1px))", note: "The border is inside the padding, as on a card." },
    { name: "--block-trigger-panel-border-width", default: "var(--control-border, 1px)" },
    { name: "--block-trigger-panel-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--block-trigger-panel-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--block-trigger-panel-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))", note: "The ground: under Flat no shadow separates the panel, only the edge and the gap." },
    { name: "--block-trigger-panel-fg", default: "var(--color-ink, black)" },
    { name: "--block-trigger-panel-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--block-trigger-panel-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--block-trigger-panel-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * calc(var(--_block-trigger-panel-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_block-trigger-panel-radius))))), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * calc(var(--_block-trigger-panel-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_block-trigger-panel-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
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
    "The panel is a manual popover anchored to the handle, one --control-margin from it: below at the top places, above at the bottom ones, beside it and running down at the left and right middles; at a corner it runs away from the side edge, at the top and bottom middles to the inline end: to the right, and under dir=\"rtl\" to the left (mirrored). The places themselves are the viewport's own and are not mirrored: a person put the trigger there. It follows where the trigger shows, also while stepped aside. Its width is at most 12H and its box keeps one inset from the viewport's far edges, so it needs no fallback and never covers the handle; past that its content scrolls. In ltr each place names a position-area in physical keywords; under rtl every place is written with one anchor() inset on each axis and caps from where the place puts the handle, since Firefox places a position-area box (or one bound by two insets) at or past the viewport's left edge under rtl.",
    "A click on the handle opens or closes it; focus goes to the first focusable element inside. It closes on Escape (the block's own, a manual popover having none, heard on the document as the browser's was, so with focus on nothing too: a key someone prevented is theirs, an open auto popover inside, such as a ui-select's list, takes the first Escape and the second closes the panel, and an open modal dialog takes it), a press outside, focus leaving the panel and handle, and the first move of a drag. When it closes with focus inside, focus goes back to the handle, unless focus moved to an element outside. A modal dialog that opens while it is open, from the panel or not, leaves it open beneath, inert: the dialog's focus and presses dismiss nothing; when the dialog closes, focus goes back into the panel, to the element that last had focus there, if it is nowhere, on the panel or still in the dialog, and the panel dismisses as before; a dialog removed from the document or moved in it while open counts as closed. The handle and panel are found at connect.",
  ],
  decisions: {
    "notes.A click on the": ["D69: trigger-modal, the user, 2026-11-24: \"Keep the panel open beneath\""],
    "notes.The panel is a manual": ["D69: trigger-rtl, the user, 2026-11-24"],
    "properties.--block-trigger-panel-rim": ["D90"],
  },
});
