import { defineComponent } from '../../manifest.ts';

/** <ui-spinner>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "spinner",
  tag: "ui-spinner",
  class: "UISpinner",
  base: "UIElement",
  file: "spinner.js",
  css: "spinner.css",
  kinds: ["part"],
  summary: "A busy mark: a ring in a slot-square box, as an icon's, that turns, in the track colour with a quarter in the accent, one range track thick.",
  use: "A small mark that work is going on, in a row, beside a word or in a card, where a bar would not fit and the share done is not shown.",
  status: "experimental",
  props: [
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"], note: "The ring is an icon's drawing: F, between F and S, or S. The box stays one slot square, so only lg fills it.", purpose: "config", valueNotes: {
      sm: "The ring is F across (the small icon), one small range track thick.",
      md: "The default, like every sized control: the ring is between F and S across (the middle icon), one middle range track thick.",
      lg: "The ring fills the slot (S across), one range track thick.",
    } },
  ],
  children: [],
  effects: [],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--small-mark-lg", "--small-mark-md", "--small-mark-sm", "--motion-busy-duration", "--motion-busy-reduced-duration", "--small-range-track-lg", "--small-range-track-md", "--small-range-track-sm", "--control-slot"],
  colors: ["--color-accent", "--color-track"],
  properties: [
    { name: "--spinner-box-size", default: "var(--control-slot, 1.5em)", note: "The box the page lays out: one slot square at every size, as an icon's." },
    { name: "--spinner-ring-size", default: "var(--small-mark-md, 1.25em)", note: "The ring across, size md, the default: the middle mark." },
    { name: "--spinner-ring-width", default: "var(--small-range-track-md, 0.25em)", note: "The ring's thickness, size md: the middle range track." },
    { name: "--spinner-sm-ring-size", default: "var(--small-mark-sm, 1em)", note: "The ring across, size sm." },
    { name: "--spinner-sm-ring-width", default: "var(--small-range-track-sm, calc(1em / 6))", note: "The ring's thickness, size sm: the small range track, never under one border." },
    { name: "--spinner-lg-ring-size", default: "var(--small-mark-lg, 1.5em)", note: "The ring across, size lg: the mark, which is the slot." },
    { name: "--spinner-lg-ring-width", default: "var(--small-range-track-lg, calc(1em / 3))", note: "The ring's thickness, size lg: the slider's track, as a progress bar's." },
    { name: "--spinner-track-color", default: "var(--color-track, gainsboro)", note: "Three quarters of the ring." },
    { name: "--spinner-arc-color", default: "var(--color-accent, cornflowerblue)", note: "The quarter that shows the turn." },
    { name: "--spinner-turn-duration", default: "var(--motion-busy-duration, 1s)", note: "The period of one full turn, at an even pace: the busy cycle of tokens/motion, 1s, an input, which ui-progress's march shares." },
    { name: "--spinner-reduced-turn-duration", default: "var(--motion-busy-reduced-duration, 3s)", note: "The period under prefers-reduced-motion: reduce. Slower, not still: a ring that stops no longer says that work is going on. It is three times the turn."},
  ],
  a11y: { role: "progressbar (on the element, through ElementInternals, with no value: an indeterminate progress bar)", name: "aria-label or aria-labelledby on the element: what is going on (\"Saving\", \"Loading results\"). Beside a text that already says it, aria-hidden=\"true\" instead: no name, and the bar is not read twice.", keys: [] },
  example: "<ui-spinner aria-label=\"Saving\"></ui-spinner>",
  examples: [
    { title: "Size lg", markup: "<ui-spinner size=\"lg\" aria-label=\"Loading results\"></ui-spinner>" },
    { title: "Size sm", markup: "<ui-spinner size=\"sm\" aria-label=\"Checking\"></ui-spinner>" },
    { title: "Decorative, beside a text that says it", markup: "<p><ui-spinner size=\"sm\" aria-hidden=\"true\"></ui-spinner> Saving the draft</p>" },
  ],
  rules: [
    { id: "needs-name", text: "A spinner needs a name: give it aria-label or aria-labelledby saying what is going on, or aria-hidden=\"true\" when a text beside it already says it." },
  ],
  counterExamples: [
    { title: "A spinner with no name", markup: "<ui-spinner></ui-spinner>", breaks: "needs-name", fix: "<ui-spinner aria-label=\"Saving\"></ui-spinner>" },
  ],
  behaviour: [
    "The ring is the element's ::before, a conic ground cut to a ring by a radial mask one track thick and to the circle of its square by a clip-path (a mask's outer edge is not trusted: WebKit leaves the corners of the square painted without the clip) — not a border, which engines snap to whole pixels; the element's own box is one slot square and never moves, so a spinner in a row does not shake its neighbours. Only the ring turns, a full turn per --spinner-turn-duration, at an even pace, for as long as it is drawn.",
    "Under prefers-reduced-motion: reduce the ring keeps turning, slower: a full turn per --spinner-reduced-turn-duration (3s by default, the busy cycle under reduced motion), so it still says that work is going on.",
    "Under forced colours the ring keeps the kit's own colours (forced-color-adjust: none), since the browser would drop the gradient ground and draw nothing.",
    "It holds no value and takes no focus: when the work is done, the page removes it or sets hidden, and says what happened in words.",
    "When the share done is known, a ui-progress with a value says how much; a ui-progress with no value is the same indeterminate role as a bar across its container.",
  ],
  decisions: {
    "properties.--spinner-reduced-turn-duration": ["D69: spinner-reduced-motion, the user, 2026-11-24: \"A slower turn\"", "L-043: three times the turn is a pick"],
    "props.size.valueNotes.md": ["D73"],
    "properties.--spinner-turn-duration": ["D69"],
  },
});
