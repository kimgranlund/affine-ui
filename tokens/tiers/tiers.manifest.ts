import { defineTokens } from '../manifest.ts';

/** Space tiers. Authoring and consuming rules: ../CONTEXT.md */
export default defineTokens({
  id: "tiers",
  title: "Space tiers",
  summary: "Product, Content and Brand. A tier sets the text size and multiplies the space around content.",
  files: ["tiers.css"],
  constants: [
    { name: "--tiers-content", default: "1.5", note: "a content page's spacing is this many times a product page's; judged on three small examples, not on real pages" },
    { name: "--tiers-brand", default: "2", note: "a brand page's spacing is this many times a product page's; judged on three small examples, not on real pages" },
    { name: "--tiers-content-text", default: "2px", note: "a content page sets its text this much larger than product" },
    { name: "--tiers-brand-text", default: "4px", note: "a brand page sets its text this much larger than product" },
    { name: "--tiers-base", default: "1", note: "the product tier" },
  ],
  derived: [
    { name: "--tiers-inner", formula: "max(1, calc(var(--tiers-base) / 2))", note: "a tier at half strength, for inside a surface" },
  ],
  rules: [
    "Multipliers are whole or half numbers and ascend from 1",
    "A tier applies in full at the page and between sections, by half inside a surface, and not at all in a group or control",
  ],
  system: "geometry",
  layers: [
    { id: "primitive", name: "Constants", what: "The tier multipliers and text steps: inputs.", setBy: ["kit"], readBy: ["tokens"] },
    { id: "semantic", name: "Derived lengths", what: "The tier in force, `--tiers-base` (a constant that the tier classes and `ui-tier` redefine), and `--tiers-inner`, its half strength inside a surface; other tokens read both.", setBy: ["nobody"], readBy: ["components", "pages"] },
    { id: "implementation", name: "Component properties", what: "A component's own properties, whose defaults read a token here. Described here only; each is in its component's manifest.", setBy: ["kit", "page"], readBy: ["components"] },
  ],
  guidance: [
    { tokens: ["--tiers-content", "--tiers-brand"], layer: "primitive", kind: "factor", scales: "none",
      what: "How many times a Content or a Brand page multiplies a product page's space: inputs, judged on three small examples, not on real pages.",
      use: "Read only by the tier rules, which set `--tiers-base` to one of them; the jig tunes both. A page picks a tier with `ui-tier` or the class `tier-content` or `tier-brand`, never by reading these.",
      avoid: [{ when: "spacing a page or its sections by the tier", instead: "--page-margin", why: "the page margin and the section gap are already the tier times their base" }] },
    { tokens: ["--tiers-content-text", "--tiers-brand-text"], layer: "primitive", kind: "length", scales: "fixed",
      what: "How much larger a Content or a Brand page sets its text than a product page: inputs.",
      use: "Read only by the tier rules, which add it to the tier's font size, so every token derived from F inside the tier follows the larger text." },
    { tokens: ["--tiers-base"], layer: "semantic", kind: "factor", scales: "none",
      what: "The multiplier of the tier in force: 1 on a product page, and `--tiers-content` or `--tiers-brand` inside those tiers.",
      use: "Read by the page margin, the section gap and the Display size, which take it in full. Set it only through `ui-tier` or a tier class; no component reads it.",
      avoid: [{ when: "space inside a surface (a card's or a dialog's padding)", instead: "--tiers-inner", why: "a tier applies by half inside a surface" }] },
    { tokens: ["--tiers-inner"], layer: "semantic", kind: "factor", scales: "none",
      what: "The tier at half strength, never under 1: max(1, tier / 2).",
      use: "Read by the surface and dialog paddings. At the default multipliers it is 1 in every tier, so a surface's padding grows only with the tier's larger text; no component reads it.",
      avoid: [{ when: "space at the page or between sections", instead: "--tiers-base", why: "a tier applies in full there" }] },
  ],
  decisions: {
    "layers.Constants": ["D27: names the multipliers as inputs"],
    "layers.Component properties": ["D25"],
    "guidance.--tiers-content": ["D27"],
  },
});
