import { defineComponent } from '../../manifest.ts';

/** <ui-join>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "join",
  tag: "ui-join",
  class: "UIJoin",
  base: "UIElement",
  file: "join.js",
  css: "join.css",
  kinds: ["group"],
  summary: "Joins controls in a row: they share one border at each joint and keep only the outer corners.",
  use: "Controls that act as one: an input and the button that sends it.",
  status: "stable",
  props: [
  ],
  children: [
    { part: "", by: "author", what: "ui-input, ui-number, ui-select and ui-button elements.", accepts: ["form-control"], count: "many" },
  ],
  effects: [
    { on: "form-control", does: "Joined in a row: each but the last drawn drops its end border, so neighbours share one border, the later one's, and only the row's two outer ends stay round, through --radius-start and --radius-end, on logical corners, so under dir=\"rtl\" the start ones are on the right" },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-radius"],
  colors: [],
  properties: [
    { name: "--join-radius", default: "var(--control-radius, 0.625em)", note: "The radius of the four outer corners: two on the first child and two on the last." },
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
    "The first and last children are the first and last drawn: one with the hidden attribute before or after them does not count, so the control next to it keeps its start or end corners and the last its end border. A child hidden by a class or a style still counts, since CSS cannot tell it is not drawn.",
    "An input, a number and a select grow to fill the row; a button keeps its width.",
  ],
});
