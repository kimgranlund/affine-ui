import { defineComponent } from '../../manifest.ts';

/** <ui-tier>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "tier",
  tag: "ui-tier",
  class: "UITier",
  base: "UIElement",
  file: "tier.js",
  css: "tier.css",
  kinds: ["page"],
  summary: "A scope for one kind of page: sets the text size and the space, and provides its tier as context.",
  use: "Wrap a page, or a part of it, to say what kind of page it is.",
  status: "stable",
  props: [
    { name: "tier", type: "enum", default: "product", values: ["product", "content", "brand"], purpose: "config", valueNotes: {
      product: "An app screen of controls and forms: the base space, and no change to the text size. Inside another tier it resets the space but not the text size; text steps add up when tiers nest.",
      content: "A page to read: text a little larger, and one and a half times the space around content.",
      brand: "A page that presents the product: text larger still, and twice the space around content.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "The page, or a part of it.", count: "many" },
  ],
  effects: [
    { on: "*", does: "Sets the text size and the space for what is inside it" },
  ],
  events: [
  ],
  states: [],
  provides: ["TierContext"],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-tier tier=\"content\"><ui-card heading=\"Invite by link\"></ui-card></ui-tier>",
  examples: [
    { title: "A brand page", markup: "<ui-tier tier=\"brand\"><ui-card heading=\"Welcome\"></ui-card></ui-tier>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A tier that is not one of the three", markup: "<ui-tier tier=\"marketing\"><ui-card heading=\"Welcome\"></ui-card></ui-tier>", breaks: "enum-value", fix: "<ui-tier tier=\"brand\"><ui-card heading=\"Welcome\"></ui-card></ui-tier>" },
  ],
  behaviour: [],
});
