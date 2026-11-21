import { defineComponent } from '../../manifest.ts';

/** <ui-tier>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "tier",
  tag: "ui-tier",
  class: "UITier",
  base: "UIElement",
  file: "tier.js",
  level: "page",
  summary: "A scope for one kind of page: product, content or brand. Sets the text size and the space, and provides its tier.",
  props: [
    { name: "tier", type: "enum", default: "product", values: ["product", "content", "brand"] },
  ],
  slots: [
    { name: "", accepts: "A page, or a region of one." },
  ],
  events: [
  ],
  states: [],
  parts: [],
  provides: ["TierContext"],
  consumes: [],
  tokens: [],
  colors: [],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-tier tier=\"content\"> … </ui-tier>",
  notes: ["The sizes come from tokens/tiers, which selects ui-tier[tier=\"…\"]."],
});
