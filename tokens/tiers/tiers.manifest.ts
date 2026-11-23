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
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The tier multipliers and text steps: inputs (D27 names the multipliers as inputs).", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The tier in force, `--tier` (a constant that the tier classes and `ui-tier` redefine), and `--tier-inner`, its half strength inside a surface; other tokens read both.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
});
