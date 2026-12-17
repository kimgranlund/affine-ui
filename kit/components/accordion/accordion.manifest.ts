import { defineComponent } from '../../manifest.ts';

const member = (title: string, text: string, open = false) => `<ui-disclosure${open ? ' open' : ''}><h3><span data-part="summary">${title}</span></h3><div data-part="panel"><p>${text}</p></div></ui-disclosure>`;
const example = `<ui-accordion>${member('Shipping', 'Orders leave the warehouse within two days.', true)}${member('Returns', 'Return any item within thirty days.')}${member('Warranty', 'Two years on every part.')}</ui-accordion>`;

const first = 'ui-disclosure:nth-child(1) [data-part="summary"]', second = 'ui-disclosure:nth-child(2) [data-part="summary"]';

/** <ui-accordion>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "accordion",
  tag: "ui-accordion",
  class: "UIAccordion",
  base: "UIElement",
  file: "accordion.js",
  css: "accordion.css",
  kinds: ["group"],
  summary: "A stack of ui-disclosure of which one at a time is open, or any number with `multiple`: the WAI-ARIA accordion pattern.",
  use: "Several sections of one page that a person opens one at a time: questions and answers, the steps of a long form, settings grouped by topic.",
  status: "experimental",
  props: [
    { name: "multiple", type: "boolean", default: false, note: "Any number of members may be open. Off, opening one closes the others.", purpose: "config" },
  ],
  children: [
    { part: "", by: "author", what: "The member ui-disclosure elements, each with its summary (inside a heading, for the outline) and its panel. Only direct children are members: a disclosure inside a member's panel is that member's content.", accepts: ["group"], count: "many" },
  ],
  effects: [
    { on: "group", does: "Unless multiple, closes every other member when one opens, by removing its open attribute, which fires nothing on the members it closes; at connect, when multiple turns off and when members are added, the first open member stays open." },
  ],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [],
  a11y: {
    role: null,
    name: "None of its own: each member is a group named by its summary.",
    keys: ["Enter and Space on a member's summary open it and close the member that was open"],
    apgPattern: { name: "Accordion", url: "https://www.w3.org/WAI/ARIA/apg/patterns/accordion/" },
    tabStops: 3,
    keymap: [
      { says: "Enter and Space on a member's summary open it and close the member that was open", start: second, keys: ["Enter"], expect: { attrs: { [second]: { "aria-expanded": "true" }, [first]: { "aria-expanded": "false" } }, changes: 1 } },
      { says: "Enter and Space on a member's summary open it and close the member that was open", start: second, keys: ["Space"], expect: { attrs: { [second]: { "aria-expanded": "true" }, [first]: { "aria-expanded": "false" } }, changes: 1 } },
    ],
  },
  example,
  examples: [
    { title: "Any number open", markup: example.replace('<ui-accordion>', '<ui-accordion multiple>').replace('<ui-disclosure><h3><span data-part="summary">Returns', '<ui-disclosure open><h3><span data-part="summary">Returns') },
  ],
  rules: [],
  counterExamples: [
    { title: "A button as a member", markup: "<ui-accordion><ui-button>Shipping</ui-button></ui-accordion>", breaks: "accepts", fix: "<ui-accordion><ui-disclosure><span data-part=\"summary\">Shipping</span><div data-part=\"panel\"><p>Two days.</p></div></ui-disclosure></ui-accordion>" },
  ],
  behaviour: [
    "Each member keeps its own keys, events and change path (ui-disclosure's manifest): its beforechange, input and change bubble through the accordion; read event.target. The accordion fires none of its own.",
    "A member opened through its change path closes the others after its beforechange is approved and before its input reaches the accordion or the member; a refused one closes nothing.",
    "A member opened by a property write or its attribute closes the others when the accordion's settled resolves.",
    "The accordion has no key of its own: the keymap rows are the members' Enter and Space (ui-disclosure's), run in an accordion to prove the other member closes. It takes no focus itself, so Tab stops are the summaries (three in the example).",
    "The APG pattern's optional Down, Up, Home and End between summaries are not built: Tab moves between them.",
  ],
});
