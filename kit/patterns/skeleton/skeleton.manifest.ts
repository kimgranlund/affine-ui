import { definePattern } from '../../manifest.ts';

/** <div class="skeleton">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "skeleton",
  summary: "A placeholder for content that has not arrived: a track-coloured bar one body line tall, or with data-shape=\"circle\" a control-height disc. It does not move.",
  use: "For the place of content that is loading when its shape is known: a line of text, an avatar.",
  avoid: [
    { when: "Nothing about the content's shape is known, or one action is waiting", instead: "ui-spinner", why: "A spinner says something is busy without promising a shape." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.skeleton",
  css: "skeleton.css",
  script: null,
  exports: [],
  children: [],
  tokens: ["--control-height", "--radius-control", "--type-line-body"],
  colors: ["--color-track"],
  properties: [
    { name: "--pattern-skeleton-bg", default: "var(--color-track, gainsboro)" },
    { name: "--pattern-skeleton-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--pattern-skeleton-height", default: "var(--type-line-body, 1.5em)", note: "Set a height (or width) on the element itself for any other size." },
    { name: "--pattern-skeleton-circle-size", default: "var(--control-height, 2.375em)", note: "The width and height of data-shape=\"circle\"." },
    { name: "--pattern-skeleton-circle-radius", default: "50%" },
  ],
  a11y: { role: null, name: "None: it is empty. Put aria-hidden=\"true\" on each one and aria-busy=\"true\" on the region that is loading.", keys: [] },
  example: "<div aria-busy=\"true\"><div class=\"skeleton\" aria-hidden=\"true\"></div></div>",
  examples: [
    { title: "Circle", markup: "<div aria-busy=\"true\"><div class=\"skeleton\" data-shape=\"circle\" aria-hidden=\"true\"></div></div>" },
  ],
  notes: [
    "No shimmer, no pulse: how a placeholder moves, and for how long, is left to the page.", // open in docs/loops/parity/plan.md, For the register
    "The width is the container's; write a width (and a height) on the element for a shorter bar.",
  ],
});
