import { defineComponent } from '../../manifest.ts';

/** <ui-popover>. Authoring and consuming rules: ../../CONTEXT.md. The pilot of the overlays family (docs/loops/parity/plan.md, F1). */
export default defineComponent({
  id: "popover",
  tag: "ui-popover",
  class: "UIPopover",
  base: "UIElement",
  file: "popover.js",
  css: "popover.css",
  kinds: ["surface"],
  summary: "A popover: a non-modal dialog that opens beside its trigger, in the top layer, and closes on Escape, a press outside or focus leaving it.",
  use: "Content and controls a person opens from a button and works with in place, without leaving the page: share options, a small filter form, details of a row.",
  status: "experimental",
  props: [
    { name: "for", type: "string", default: "", required: true, note: "The id of its trigger, in the same document. The popover is anchored to it, and a click on it opens and closes the popover.", purpose: "id" },
    { name: "open", type: "boolean", default: false, attribute: false, note: "A property only: true while it is showing. Writing it opens or closes it and fires no beforechange; it also follows the browser's own dismissals.", purpose: "state" },
    { name: "side", type: "enum", default: "below", values: ["below", "above", "start", "end"], note: "Where it opens beside the trigger; it flips to the other side when it does not fit.", purpose: "config",
      valueNotes: {
        below: "Under the trigger, its start edge at the trigger's: the usual place, for a button in a toolbar or a row.",
        above: "Over the trigger: for a trigger near the bottom of the page, such as a footer or a composer.",
        start: "Before the trigger, its top at the trigger's top: left of it, or right of it under rtl, for a trigger at the end edge of a panel.",
        end: "After the trigger, its top at the trigger's top: right of it, or left of it under rtl, for a trigger in a sidebar.",
      } },
  ],
  children: [
    { part: "", by: "author", what: "Its content: text, a heading (name it with aria-labelledby) and controls. The first focusable element inside takes focus when it opens." },
  ],
  effects: [
    { on: "*", does: "Shows what is inside in the top layer, beside the trigger, while open; the first focusable element takes focus when it opens" },
  ],
  events: [
    { name: "beforetoggle", when: "The platform's: before it opens or closes, from any cause. Cancel the opening one to keep it closed; `open` then stays false." },
    { name: "toggle", when: "The platform's: after it opened or closed. `event.newState` is `open` or `closed`, and `open` reads the same." },
  ],
  states: [
    { name: "open", means: "It is showing beside its trigger.", reach: "a click on the trigger (Enter or Space on it), or the open property; closed by a click on the trigger, Escape, a press outside, focus leaving it, another auto popover opening, the open property or close()", drive: { keys: ["Enter"] } },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--control-border", "--control-margin", "--page-margin", "--popup-cap", "--popup-step", "--levels-surface-padding", "--radius-surface", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-blend", "--materials-relief-floating-shade"],
  colors: ["--color-edge", "--color-ink", "--color-over-2", "--color-over-1"],
  properties: [
    { name: "--popover-padding", default: "calc(var(--levels-surface-padding, 1.5em) - var(--control-border, 1px))", note: "The border is inside the padding, as on a card." },
    { name: "--popover-border-width", default: "var(--control-border, 1px)" },
    { name: "--popover-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--popover-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--popover-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))" },
    { name: "--popover-fg", default: "var(--color-ink, black)" },
    { name: "--popover-offset", default: "var(--control-margin, 0.4375em)", note: "The space between the trigger and the popover, on the side it opens." },
    { name: "--popover-max-width", default: "calc(100vw - 2 * var(--page-margin, 2.375em))" },
    { name: "--popover-max-height", default: "calc(100vh - 2 * var(--page-margin, 2.375em))", note: "Past it the content scrolls." },
    { name: "--popover-step", default: "var(--popup-step, 2.375em)", note: "It is a whole number of these wide (its content's width rounded up to the next step), at least its trigger's width when below or above it (D59)." },
    { name: "--popover-cap", default: "var(--popup-cap, 28.5em)", note: "The widest step; past it the content wraps." },
    { name: "--popover-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--popover-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--popover-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * calc(var(--_popover-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_popover-radius))))), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * calc(var(--_popover-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_popover-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area, D90); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
  ],
  a11y: {
    role: "dialog (on the element, not modal); the trigger gets aria-expanded, aria-controls and aria-haspopup=\"dialog\"",
    name: "aria-label on the element, or aria-labelledby naming a heading inside it.",
    keys: [
      "Enter or Space on the trigger opens it and moves focus to the first focusable element inside",
      "Escape closes it and returns focus to the trigger",
      "Tab moves through it; focus leaving it closes it",
    ],
    apgPattern: { name: "Disclosure (Show/Hide)", url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" },
    tabStops: 1,
    // Each row wraps the trigger and the popover in a div: the gate's root is the mount's first element, which must be or hold ui-popover,
    // and a popover sits beside its trigger, not inside it. `open` is read by selector, since the root is the div.
    keymap: [
      { says: "Enter or Space on the trigger opens it and moves focus to the first focusable element inside", markup: "<div><ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><ui-button id=\"share-copy\">Copy link</ui-button></ui-popover><ui-button id=\"after\">Next</ui-button></div>", start: "tab", keys: ["Enter"],
        expect: { focus: "#share-copy", attrs: { "#share": { "aria-expanded": "true" } }, states: { "ui-popover:state(open)": true } } },
      { says: "Enter or Space on the trigger opens it and moves focus to the first focusable element inside", markup: "<div><ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><ui-button id=\"share-copy\">Copy link</ui-button></ui-popover><ui-button id=\"after\">Next</ui-button></div>", start: "tab", keys: ["Space"],
        expect: { focus: "#share-copy", attrs: { "#share": { "aria-expanded": "true" } }, states: { "ui-popover:state(open)": true } } },
      { says: "Escape closes it and returns focus to the trigger", markup: "<div><ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><ui-button id=\"share-copy\">Copy link</ui-button></ui-popover><ui-button id=\"after\">Next</ui-button></div>", start: "tab", before: ["Enter"], keys: ["Escape"],
        expect: { focus: "#share", attrs: { "#share": { "aria-expanded": "false" } }, states: { "ui-popover:state(open)": false } } },
      { says: "Tab moves through it; focus leaving it closes it", markup: "<div><ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><ui-button id=\"share-copy\">Copy link</ui-button></ui-popover><ui-button id=\"after\">Next</ui-button></div>", start: "tab", before: ["Enter"], keys: ["Tab"],
        expect: { focus: "#after", attrs: { "#share": { "aria-expanded": "false" } }, states: { "ui-popover:state(open)": false } } },
    ],
  },
  example: "<ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><p>Anyone with the link can view.</p><ui-button id=\"share-copy\">Copy link</ui-button></ui-popover>",
  examples: [
    { title: "Above its trigger, named by a heading inside", markup: "<ui-button id=\"reply\">Reply</ui-button><ui-popover for=\"reply\" side=\"above\" aria-labelledby=\"reply-title\"><strong id=\"reply-title\">Quick reply</strong><ui-input name=\"reply\" aria-label=\"Message\"></ui-input></ui-popover>" },
  ],
  rules: [
    { id: "needs-name", text: "A popover is a dialog and needs a name: give it aria-label, or aria-labelledby naming a heading inside it." },
  ],
  counterExamples: [
    { title: "A popover with no name", markup: "<ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\"><p>Anyone with the link can view.</p></ui-popover>", breaks: "needs-name", fix: "<ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><p>Anyone with the link can view.</p></ui-popover>" },
    { title: "A popover with no trigger", markup: "<ui-popover aria-label=\"Share\"><p>Anyone with the link can view.</p></ui-popover>", breaks: "missing-prop", fix: "<ui-button id=\"share\">Share</ui-button><ui-popover for=\"share\" aria-label=\"Share\"><p>Anyone with the link can view.</p></ui-popover>" },
  ],
  behaviour: [
    "The element is the popup: it sets popover=\"auto\" on itself and is anchored to its trigger by CSS anchor positioning (kit/core/popup.js); no script places or follows it. Under an open modal dialog it must sit inside the dialog, or it is inert.",
    "A click on the trigger toggles it; a native button or a ui-button clicks on Enter and Space. A press on the trigger while it is open closes it and does not open it again. A trigger that is disabled (its disabled property, or aria-disabled=\"true\") opens nothing.",
    "On open, focus goes to the first focusable element inside; with none it stays where it was. Escape, a press outside, focus leaving it, its trigger and the dismiss layers opened from inside it (kit/core/dismiss.js), another auto popover opening, `open = false` and close() close it. When it closes with focus inside it, focus returns to the trigger, unless focus has already moved to an element outside (a Tab out, a press on another field).",
    "Escape closes the topmost dismiss layer only: with a ui-select's list open inside the popover, the first Escape closes the list and the next the popover; inside an open modal dialog, Escape closes the popover and the dialog stays open, and the next Escape closes the dialog.",
    "It opens one --control-margin below the trigger, its start edge at the trigger's. It flips above when it does not fit below and does fit above; when it fits neither it slides into the viewport and covers its trigger. Start and end flip to the other side; near the right edge it slides left to stay in the viewport. Below or above, it is at least as wide as its trigger; otherwise its width is its content's, measured at the open, rounded up to whole steps of the control height, at most --popup-cap (12 steps) and the viewport less two page margins, wrapping past it (D59). It is as tall as its content, at most the viewport less two page margins, scrolling past it. It has the over-2 ground (the dialog level's), an edge border, the surface radius and padding, and no shadow under Flat.",
    "The trigger is found by id when `for` changes, at connection, and once more when the document finishes parsing. A trigger whose id changes later is not followed, and a trigger added or replaced by script after the popover connected is not found; set `for` again.",
    "Under dir=\"rtl\" every side is mirrored (from the trigger's right edge, flush with the viewport's left edge where it would run past it, flipped as in ltr), placed by one anchor() inset per axis (core/popup.js); a `direction` set by CSS alone, with no dir attribute, is not seen. Known limits: touch and pen presses were not driven.",
  ],
});
