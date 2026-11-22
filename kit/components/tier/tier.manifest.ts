import { defineComponent } from '../../manifest.ts';

/** <ui-tier>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "tier",
  tag: "ui-tier",
  class: "UITier",
  base: "UIElement",
  file: "tier.js",
  css: "tier.css",
  level: "page",
  summary: "A scope for one kind of page: sets the text size and the space, and provides its tier as context.",
  props: [
    { name: "tier", type: "enum", default: "product", values: ["product", "content", "brand"] },
  ],
  children: [
    { part: "", by: "author", what: "The page, or a part of it." },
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
  notes: [],
});
