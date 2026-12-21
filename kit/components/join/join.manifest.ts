import { defineComponent } from '../../manifest.ts';

/** <ui-join>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "join",
  tag: "ui-join",
  class: "UIJoin",
  base: "UIElement",
  file: "join.js",
  css: "join.css",
  kinds: ["group"],
  summary: "Joins controls in a row: they share one border at each joint and keep only the outer corners.",
  use: "Controls that act as one: an input and the button that sends it. The row's sides follow the direction written in the markup, a dir attribute on the join or an ancestor; a direction set only by a style, or a vertical writing mode, is not supported.",
  status: "stable",
  props: [
  ],
  children: [
    { part: "", by: "author", what: "ui-input, ui-number, ui-select and ui-button elements.", accepts: ["form-control"], count: "many" },
  ],
  effects: [
    { on: "form-control", does: "Joined in a row: each drawn control but the last drops its border on the side of the next one, so neighbours share one border, the later one's, and only the row's two outer ends stay round. The join's direction decides which sides those are (its :dir(), from a dir attribute on it or an ancestor), never a child's own dir or direction: --radius-start sets a child's two left corners and --radius-end its two right ones" },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--radius-control"],
  colors: [],
  properties: [
    { name: "--join-radius", default: "var(--radius-control, 0.625em)", note: "The radius of the four outer corners: two on the first child and two on the last." },
  ],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-join><ui-input placeholder=\"Work email\" aria-label=\"Work email\"></ui-input><ui-button variant=\"primary\">Invite</ui-button></ui-join>",
  examples: [
    { title: "An input joined to its button", markup: "<ui-join><ui-input aria-label=\"Coupon\"></ui-input><ui-button>Apply</ui-button></ui-join>" },
    { title: "A quantity, its unit and the button that adds it", markup: "<ui-join><ui-number aria-label=\"Quantity\" value=\"1\"></ui-number><ui-select aria-label=\"Unit\" value=\"kg\"><div data-part=\"list\"><ui-option value=\"kg\">kg</ui-option><ui-option value=\"lb\">lb</ui-option></div></ui-select><ui-button>Add</ui-button></ui-join>" },
  ],
  rules: [
    { id: "join-needs-joinable", text: "Only controls whose stylesheet reads --radius-start can be joined: ui-input, ui-number, ui-select and ui-button; ui-textarea keeps its own corners." },
  ],
  counterExamples: [
    { title: "A textarea in a join", markup: "<ui-join><ui-textarea aria-label=\"Note\"></ui-textarea><ui-button>Send</ui-button></ui-join>", breaks: "join-needs-joinable", fix: "<ui-join><ui-input aria-label=\"Note\"></ui-input><ui-button>Send</ui-button></ui-join>" },
  ],
  behaviour: [
    "The first and last children are the first and last drawn: one the patterns count as undrawn before or after them does not count (a style, template, script, link, meta, datalist or dialog element, or one with the hidden, popover or data-kit-live attribute, such as a ui-menu or a ui-tooltip), so the control next to it keeps its outer corners and the last its outer border. A child hidden by a class or a style still counts, since CSS cannot tell it is not drawn.",
    "The join's sides come from the dir attribute, on the join or an ancestor, and are physical: a direction or a writing mode set by a style is not seen, with or against a dir (direction: rtl with no dir, direction: ltr under dir=rtl, a vertical writing-mode). The round corners then fall on the inner sides and the joint doubles. Write dir; a join is horizontal.",
    "An input, a number and a select grow to fill the row; a button keeps its width.",
  ],
});
