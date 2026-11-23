import { defineTokens } from '../manifest.ts';

/** Space tiers. Authoring and consuming rules: ../CLAUDE.md */
export default defineTokens({
  id: "tiers",
  title: "Space tiers",
  summary: "Product, Content and Brand. A tier sets the text size and multiplies the space around content.",
  files: ["tiers.css"],
  constants: [
    { name: "--tier-content", default: "1.5", note: "a content page's spacing is this many times a product page's; judged on three small examples, not on real pages" },
    { name: "--tier-brand", default: "2", note: "a brand page's spacing is this many times a product page's; judged on three small examples, not on real pages" },
    { name: "--tier-content-text", default: "2px", note: "a content page sets its text this much larger than product" },
    { name: "--tier-brand-text", default: "4px", note: "a brand page sets its text this much larger than product" },
    { name: "--tier", default: "1", note: "the product tier" },
  ],
  derived: [
    { name: "--tier-inner", formula: "max(1, calc(var(--tier) / 2))", note: "a tier at half strength, for inside a surface" },
  ],
  rules: [
    "Multipliers are whole or half numbers and ascend from 1",
    "A tier applies in full at the page and between sections, by half inside a surface, and not at all in a group or control",
  ],
});
