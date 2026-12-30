import { defineComponent } from '../../manifest.ts';

/** <ui-progress>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "progress",
  tag: "ui-progress",
  class: "UIProgress",
  base: "UIElement",
  file: "progress.js",
  css: "progress.css",
  kinds: ["part"],
  summary: "A progress bar: the slider's track with a fill in the accent as long as the value's share of max, or, with no value, dashes across it that march to the inline end.",
  use: "How much of a task is done, an upload, a step of a long job, when the share is known; with no value, that work is going on and its length is not known.",
  avoid: [
    { when: "The state is a word, not an amount: Failed, Running, Done", instead: "span.badge", why: "A bar says how much; a word in a status tone says which state, and reads the same in any width." },
  ],
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "A plain decimal number, held inside 0 and max. Absent, empty or not a number (spaces, hex, words): indeterminate.", purpose: "state" },
    { name: "max", type: "number", default: 100, note: "The value at which the bar is full. 0 or less, or not a number, reads as 100.", purpose: "config" },
  ],
  children: [
    { part: "fill", by: "element", what: "The fill, at the end, aria-hidden: from the inline start, the value's share of the track; indeterminate, the whole track in dashes that march to the inline end." },
  ],
  effects: [],
  events: [],
  states: [
    { name: "indeterminate", means: "No value: the fill spans the track in dashes that march to the inline end, one dash and gap per busy cycle (slower under reduced motion), and aria-valuenow and aria-valuetext are absent.", reach: "no value attribute, an empty one, or one that is not a number", drive: { attrs: { value: "" } } },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [{ key: "percent", default: "{percent}%", params: ["percent"] }],
  tokens: ["--motion-busy-duration", "--motion-busy-reduced-duration", "--small-range-thumb-width", "--small-range-track-lg"],
  colors: ["--color-accent", "--color-track"],
  properties: [
    { name: "--progress-height", default: "var(--small-range-track-lg, calc(1em / 3))", note: "The bar's thickness: the slider's track at size lg, (S − 8px) / 3, at least one border." },
    { name: "--progress-radius", default: "calc(var(--_progress-height) / 2)", note: "Fully rounded: half the thickness. The fill takes the same corner." },
    { name: "--progress-track-bg", default: "var(--color-track, gainsboro)", note: "The track, where it is not filled." },
    { name: "--progress-fill", default: "var(--color-accent, cornflowerblue)", note: "The fill, and the dashes while indeterminate." },
    { name: "--progress-dash", default: "var(--small-range-thumb-width, 0.375em)", note: "Indeterminate: each dash and each gap, as wide as the slider's handle." },
    { name: "--progress-duration", default: "var(--motion-busy-duration, 1s)", note: "Indeterminate: the dashes move one dash and one gap to the inline end in this time, evenly and endlessly: the busy cycle of tokens/motion, the spinner's turn, so the two keep one pace. An input." },
    { name: "--progress-reduced-duration", default: "var(--motion-busy-reduced-duration, 3s)", note: "The same under prefers-reduced-motion: reduce: slower, not still, as the spinner turns slower there." },
  ],
  a11y: { role: "progressbar (on the element, with aria-valuemin 0, aria-valuemax, and while it has a value aria-valuenow and aria-valuetext)", name: "aria-label or aria-labelledby on the element: what is in progress.", keys: [] },
  example: "<ui-progress value=\"40\" aria-label=\"Upload\"></ui-progress>",
  examples: [
    { title: "Indeterminate: no value", markup: "<ui-progress aria-label=\"Preparing the export\"></ui-progress>" },
    { title: "A count of steps", markup: "<ui-progress value=\"3\" max=\"8\" aria-label=\"Steps done\"></ui-progress>" },
  ],
  rules: [
    { id: "needs-name", text: "A progress bar needs a name: give it aria-label or aria-labelledby saying what is in progress." },
  ],
  counterExamples: [
    { title: "A progress bar with no name", markup: "<ui-progress value=\"40\"></ui-progress>", breaks: "needs-name", fix: "<ui-progress value=\"40\" aria-label=\"Upload\"></ui-progress>" },
  ],
  behaviour: [
    "aria-valuetext is the share of max as a whole percent (\"40%\"): the only rounding, of a text, not of a length. An author's aria-valuetext attribute wins.",
    "Indeterminate, the dashes march to the inline end (leftward under rtl), one dash and gap per --progress-duration, at an even pace, for as long as it is drawn; under prefers-reduced-motion: reduce they march slower, one per --progress-reduced-duration. Only the fill's ground moves (its background-position): no box moves, and nothing has a transition.",
    "The fill starts at the inline start, so it fills from the right in a right-to-left page.",
    "It is a block and fills the width of its container.",
    "The class writes the share as --pn on the element and removes it while indeterminate.",
  ],
  decisions: {
    "properties.--progress-reduced-duration": ["D69: as the user asked of the spinner, 2026-11-24", "L-043: the value is a pick"],
    "properties.--progress-duration": ["D69"],
  },
});
