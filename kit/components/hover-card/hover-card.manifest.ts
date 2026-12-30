import { defineComponent } from '../../manifest.ts';

/** <ui-hover-card>. Authoring and consuming rules: ../../CONTEXT.md. A sibling of ui-popover in the overlays family (docs/loops/parity/plan.md, F1). */
export default defineComponent({
  id: "hover-card",
  tag: "ui-hover-card",
  class: "UIHoverCard",
  base: "UIElement",
  file: "hover-card.js",
  css: "hover-card.css",
  kinds: ["surface"],
  summary: "A hover card: more about its trigger (a person, a link, a row), shown beside it in the top layer while the pointer is over the trigger or the card, or the trigger has focus.",
  use: "A preview a person gets by pointing: who a name is, where a link goes, the details of a row. Never the only way to reach what it holds: put that on the page the trigger leads to, since a touch screen has no hover.",
  avoid: [
    { when: "The person must press something in it, or it is the only way to what it holds", instead: "ui-popover", why: "A hover card opens only while its trigger is pointed at or has focus, and closes once the pointer and focus have left both the trigger and the card; a touch screen has no hover." },
  ],
  status: "experimental",
  props: [
    { name: "for", type: "string", default: "", required: true, note: "The id of its trigger, in the same document. The card is anchored to it, and the trigger's aria-details names it.", purpose: "id" },
    { name: "open", type: "boolean", default: false, attribute: false, note: "A property only: true while it is showing. Writing it opens or closes it and fires no beforechange.", purpose: "state" },
    { name: "delay", type: "number", default: 500, purpose: "config", note: "Milliseconds a resting pointer waits on the trigger before it opens: longer than a tooltip's 300, since a card is larger and covers more of the page, so a pointer on its way past a name or a link opens nothing (a duration on the component, with its reason; an input). Focus from a key opens at once." },
    { name: "side", type: "enum", default: "below", values: ["below", "above", "start", "end"], note: "Where it opens beside the trigger; it flips to the other side when it does not fit.", purpose: "config",
      valueNotes: {
        below: "Under the trigger, its start edge at the trigger's: the usual place, for a name or a link in running text.",
        above: "Over the trigger: for a trigger near the bottom of the page.",
        start: "Before the trigger, its top at the trigger's top: left of it, or right of it under rtl, for a trigger at the end edge of a panel.",
        end: "After the trigger, its top at the trigger's top: right of it, or left of it under rtl, for a trigger in a sidebar or a list.",
      } },
  ],
  children: [
    { part: "", by: "author", what: "Its content: text, a heading, an image, links and buttons. Nothing inside takes focus when it opens; Tab from the trigger reaches it when the card follows the trigger in the document." },
  ],
  effects: [
    { on: "*", does: "Shows what is inside in the top layer, beside the trigger, while the pointer is over the trigger or the card or focus is on the trigger or in the card; names itself in the trigger's aria-details" },
  ],
  events: [
    { name: "beforetoggle", when: "The platform's: before it opens or closes, from any cause. Cancel the opening one to keep it closed; `open` then stays false." },
    { name: "toggle", when: "The platform's: after it opened or closed. `event.newState` is `open` or `closed`, and `open` reads the same." },
  ],
  states: [
    { name: "open", means: "It is showing beside its trigger.", reach: "the pointer resting on the trigger for `delay` ms, focus on the trigger, or the open property; closed by the pointer leaving both while neither holds focus, Escape, a press outside, focus moving outside, the open property or close()" },
    { name: "capped", means: "It fits neither below nor above its trigger, so it takes the side with more room, one gap off its trigger, capped to the viewport's edge there, scrolling inside; never over its trigger. Read at the open, and again while it is open when the content, the trigger or the window changes size or the page scrolls. Not with side start or end.", reach: "open where it is taller than the room both below and above its trigger" },
    { name: "capped-above", means: "With capped: the room above its trigger is the larger, so it stands above it.", reach: "capped, with its trigger nearer the viewport's bottom" },
    { name: "capped-flush", means: "With capped, under dir=\"rtl\": flush with the viewport's left edge, as its fallbacks put it.", reach: "capped under dir=\"rtl\", with its trigger nearer the left edge than its width" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--control-border", "--control-margin", "--page-margin", "--levels-surface-padding", "--radius-surface", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-blend", "--materials-relief-floating-shade"],
  colors: ["--color-edge", "--color-ink", "--color-over-2", "--color-over-1", "--color-line"],
  properties: [
    { name: "--hover-card-padding", default: "calc(var(--levels-surface-padding, 1.5em) - var(--control-border, 1px))", note: "The border is inside the padding, as on a card." },
    { name: "--hover-card-border-width", default: "var(--control-border, 1px)" },
    { name: "--hover-card-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--hover-card-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--hover-card-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))" },
    { name: "--hover-card-fg", default: "var(--color-ink, black)" },
    { name: "--hover-card-offset", default: "var(--control-margin, 0.4375em)", note: "The space between the trigger and the card, on the side it opens; the hover bridge is as wide." },
    { name: "--hover-card-max-width", default: "calc(100vw - 2 * var(--page-margin, 2.375em))", note: "An interim cap: no width of its own is set." }, // the width of a popup is the user's to choose
    { name: "--hover-card-max-height", default: "calc(100vh - 2 * var(--page-margin, 2.375em))", note: "Past it the content scrolls inside the card, as a popover's does." },
    { name: "--hover-card-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--hover-card-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--hover-card-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * calc(var(--_hover-card-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_hover-card-radius))))), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * calc(var(--_hover-card-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_hover-card-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
  ],
  a11y: {
    role: "none of its own; the trigger's aria-details names it, unless the author wrote one",
    name: "None needed: it holds more about its trigger, whose own name stays.",
    keys: [
      "Tab onto the trigger opens it; focus stays on the trigger",
      "Tab from the trigger moves into it when it follows the trigger",
      "Escape closes it and focus returns to the trigger",
      "Tab out of it closes it",
    ],
    apgPattern: null,
    tabStops: 1,
    // Each row wraps the trigger and the card in a div: the gate's root is the mount's first element, which must be or hold ui-hover-card.
    keymap: [
      { says: "Tab onto the trigger opens it; focus stays on the trigger", markup: "<div><ui-button id=\"hc-before\">Before</ui-button><ui-button id=\"hc-ada\">Ada Lovelace</ui-button><ui-hover-card for=\"hc-ada\"><p>Analyst.</p><ui-button id=\"hc-more\">Profile</ui-button></ui-hover-card><ui-button id=\"hc-after\">Next</ui-button></div>", start: "#hc-before", keys: ["Tab"],
        expect: { focus: "#hc-ada", states: { "ui-hover-card:state(open)": true } } },
      { says: "Tab from the trigger moves into it when it follows the trigger", markup: "<div><ui-button id=\"hc-ada\">Ada Lovelace</ui-button><ui-hover-card for=\"hc-ada\"><p>Analyst.</p><ui-button id=\"hc-more\">Profile</ui-button></ui-hover-card><ui-button id=\"hc-after\">Next</ui-button></div>", start: "tab", keys: ["Tab"],
        expect: { focus: "#hc-more", states: { "ui-hover-card:state(open)": true } } },
      { says: "Escape closes it and focus returns to the trigger", markup: "<div><ui-button id=\"hc-ada\">Ada Lovelace</ui-button><ui-hover-card for=\"hc-ada\"><p>Analyst.</p><ui-button id=\"hc-more\">Profile</ui-button></ui-hover-card><ui-button id=\"hc-after\">Next</ui-button></div>", start: "tab", before: ["Tab"], keys: ["Escape"],
        expect: { focus: "#hc-ada", states: { "ui-hover-card:state(open)": false } } },
      { says: "Tab out of it closes it", markup: "<div><ui-button id=\"hc-ada\">Ada Lovelace</ui-button><ui-hover-card for=\"hc-ada\"><p>Analyst.</p><ui-button id=\"hc-more\">Profile</ui-button></ui-hover-card><ui-button id=\"hc-after\">Next</ui-button></div>", start: "tab", before: ["Tab"], keys: ["Tab"],
        expect: { focus: "#hc-after", states: { "ui-hover-card:state(open)": false } } },
    ],
  },
  example: "<ui-button id=\"hc-ada\">Ada Lovelace</ui-button><ui-hover-card for=\"hc-ada\"><strong>Ada Lovelace</strong><p>Analyst, Difference Engine team.</p></ui-hover-card>",
  examples: [
    { title: "Beside a row, to its right", markup: "<ui-button id=\"hc-row\">Build 412</ui-button><ui-hover-card for=\"hc-row\" side=\"end\"><strong>Build 412</strong><p>Passed in 90 seconds.</p></ui-hover-card>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A hover card with no trigger", markup: "<ui-hover-card><p>Analyst.</p></ui-hover-card>", breaks: "missing-prop", fix: "<a id=\"hc-ada\" href=\"#ada\">Ada Lovelace</a><ui-hover-card for=\"hc-ada\"><p>Analyst.</p></ui-hover-card>" },
  ],
  behaviour: [
    "The element is the popup: it sets popover=\"manual\" on itself, so opening it closes no open ui-popover, and is anchored to its trigger by CSS anchor positioning (kit/core/popup.js); no script places or follows it. Under an open modal dialog it must sit inside the dialog, or it is inert.",
    "It opens `delay` ms (500) after the pointer enters the trigger and rests there, if it is still over it, and at once when the trigger takes focus from a key or a script; focus a pointer press gives waits for the delay as the pointer does. Leaving before the delay opens nothing. It closes when the pointer has left both the trigger and the card and neither holds focus, on Escape, on a press outside both, and when focus moves to an element outside both. Writing `open`, and close(), open and close it too. Opening moves no focus.",
    "It is hoverable: it stays open while the pointer is over the trigger's box, its rounded corners included, or within one --hover-card-offset of the card on any side, so the pointer crosses from the trigger into it on whichever side it opened. It also stays open while the pointer is that close to it elsewhere. Nothing covers what is inside: links and buttons in it take the pointer. A press on the trigger leaves it open.",
    "A card whose trigger leaves the document while it is open closes at the next pointer move or press.",
    "When it closes with focus inside it, focus returns to the trigger (and does not open it again), unless focus has already moved to an element outside. Escape is cancelled, so an open modal dialog around it stays open.",
    "The trigger gets aria-details naming the card when the author wrote none, removed when the card is removed or `for` changes. A card with no id gets ui-hover-card-<n>.",
    "It opens one --control-margin below the trigger, its start edge at the trigger's, and flips above when it does not fit below and does fit above; when it fits neither it takes the side with more room, one gap off its trigger, capped to the viewport's edge, and scrolls inside (:state(capped); never over its trigger). Start and end flip to the other side. It is as wide as its content, at most the viewport less two page margins, and as tall, with the same cap, scrolling past it. It has the over-2 ground (the dialog level's), an edge border, the surface radius and padding, and no shadow under Flat.",
    "The browser can close a popover with no toggle event (WebKit on a modal dialog's showModal()); each hover and focus reads the live state first, so it opens again. A modal dialog that opens elsewhere takes focus outside it, which closes it, so the dialog's first Escape closes the dialog.",
    "The trigger is found by id when `for` changes, at connection, and once more when the document finishes parsing. A trigger whose id changes later is not followed, and a trigger added or replaced by script after the card connected is not found; set `for` again.",
    "Under dir=\"rtl\" every side is mirrored (from the trigger's right edge, flush with the viewport's left edge where it would run past it, flipped as in ltr), placed by one anchor() inset per axis (core/popup.js); a `direction` set by CSS alone, with no dir attribute, is not seen. Known limits: touch and pen were not driven, and with no hover a touch screen reaches it only by focus.",
  ],
  decisions: {
    "props.delay": ["D59: an input, not confirmed"],
    "states.capped": ["L-516", "D239"],
    "properties.--hover-card-rim": ["D90"],
    "behaviour.It opens one": ["D236"],
  },
});
