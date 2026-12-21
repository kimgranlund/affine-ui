import { definePrivateComponent } from '../../../../manifest.ts';

const PANEL = "<block-trigger storage-key=\"\"><block-trigger-handle data-part=\"handle\" aria-label=\"Open the menu\">+</block-trigger-handle><div data-part=\"panel\" popover aria-label=\"Settings\"><ui-button>Theme</ui-button></div></block-trigger>";

/** <block-trigger-handle>. Private to <block-trigger>; authoring and consuming rules: ../../../CONTEXT.md */
export default definePrivateComponent({
  id: "handle",
  tag: "block-trigger-handle",
  class: "BlockTriggerHandle",
  base: "UIElement",
  file: "handle.js",
  css: "handle.css",
  level: "control",
  summary: "The trigger's square: a button with a tab stop, on the over-1 rung behind a 1px edge, with no shadow.",
  use: "As the handle part of block-trigger only: the square a person drags and presses.",
  status: "experimental",
  props: [],
  children: [
    { part: "", by: "author", what: "What it shows: an icon or a glyph. Its name is the author's aria-label, not this content." },
  ],
  events: [
    { name: "click", when: "Enter at key down, a Space tap at key up (no other key pressed while Space was held), or a pointer press and release that did not leave its box." },
  ],
  states: ["held"],
  provides: [],
  consumes: [],
  tokens: ["--control-border", "--radius-control"],
  colors: ["--color-over-1", "--color-edge", "--color-ink"],
  properties: [
    { name: "--block-trigger-handle-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--block-trigger-handle-border-width", default: "var(--control-border, 1px)" },
    { name: "--block-trigger-handle-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--block-trigger-handle-bg", default: "var(--color-over-1, white)", note: "The ground: no shadow separates it, only the edge." },
    { name: "--block-trigger-handle-fg", default: "var(--color-ink, black)" },
    { name: "--block-trigger-handle-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--block-trigger-handle-focus-offset", default: "0px" },
  ],
  a11y: { role: "button", name: "The author's aria-label.", keys: ["Enter activates", "Space tapped activates at key up", "Space held with another key does not activate"], keymap: [
    { says: "Enter activates", markup: PANEL, start: "block-trigger-handle", keys: ["Enter"], expect: { states: { "block-trigger:state(open)": true } } },
    { says: "Space tapped activates at key up", markup: PANEL, start: "block-trigger-handle", keys: ["Space"], expect: { states: { "block-trigger:state(open)": true } } },
    { says: "Space held with another key does not activate", markup: PANEL, start: "block-trigger-handle", keys: ["Space+ArrowLeft"], expect: { attrs: { "block-trigger": { place: "bottom" } }, states: { "block-trigger:state(open)": false } } },
  ] },
  example: "<block-trigger-handle aria-label=\"Open the menu\">+</block-trigger-handle>",
  examples: [
    { title: "focused", markup: "<block-trigger-handle aria-label=\"Open the menu\">+</block-trigger-handle>", state: "focus-visible" },
  ],
  notes: [
    "Its size is set by <block-trigger> (--block-trigger-size): alone it is as large as its content.",
    "`held` (a property, and :state(held)) is true while Space is down on it: the trigger reads it to move on Space and an arrow.",
  ],
});
