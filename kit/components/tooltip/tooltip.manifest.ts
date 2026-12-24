import { defineComponent } from '../../manifest.ts';

/** <ui-tooltip>. Authoring and consuming rules: ../../CONTEXT.md. A sibling of ui-popover in the overlays family (docs/loops/parity/plan.md, F1). */
export default defineComponent({
  id: "tooltip",
  tag: "ui-tooltip",
  class: "UITooltip",
  base: "UIElement",
  file: "tooltip.js",
  css: "tooltip.css",
  kinds: ["surface"],
  summary: "A tooltip: a short text that describes its trigger, shown beside it in the top layer while the pointer is over it or it has focus.",
  use: "A short description of a control whose own name is not enough: the keyboard shortcut of a button, what an icon button does in a few words. Never the only name of a control (give it aria-label), and never anything a person must press.",
  avoid: [
    { when: "The words are the control's only name", instead: "ui-button aria-label=\"…\"", why: "A tooltip is a description, read after the name, and a touch screen never shows it on hover: a control named only by one has no name." },
  ],
  status: "experimental",
  props: [
    { name: "for", type: "string", default: "", required: true, note: "The id of its trigger, in the same document. The tooltip is anchored to it and describes it.", purpose: "id" },
    { name: "open", type: "boolean", default: false, attribute: false, note: "A property only: true while it is showing. Writing it opens or closes it and fires no beforechange.", purpose: "state" },
    { name: "delay", type: "number", default: 300, purpose: "config", note: "Milliseconds a resting pointer waits on the trigger before it opens, so a pointer passing over a toolbar opens nothing (D59: a duration on the component, with its reason; an input, not confirmed). Focus from a key opens at once." },
    { name: "side", type: "enum", default: "above", values: ["below", "above", "start", "end"], note: "Where it opens beside the trigger; it flips to the other side when it does not fit.", purpose: "config",
      valueNotes: {
        below: "Under the trigger, its start edge at the trigger's: for a trigger near the top of the page, such as a toolbar under the window's edge.",
        above: "Over the trigger, its start edge at the trigger's: the usual place, clear of the pointer and of what the trigger opens.",
        start: "Before the trigger, its top at the trigger's top: left of it, or right of it under rtl, for a trigger at the end edge of a panel.",
        end: "After the trigger, its top at the trigger's top: right of it, or left of it under rtl, for a trigger in a sidebar.",
      } },
  ],
  children: [
    { part: "", by: "author", what: "Its text: a few words, phrasing only. Nothing a person can press or focus: it takes no focus, so a link or a button inside could never be reached.", accepts: ["text"] },
  ],
  effects: [
    { on: "*", does: "Shows its text in the top layer, beside the trigger, while the pointer is over the trigger or the tooltip or the trigger has focus; appends its id to the trigger's aria-describedby" },
  ],
  events: [
    { name: "beforetoggle", when: "The platform's: before it opens or closes, from any cause. Cancel the opening one to keep it closed; `open` then stays false." },
    { name: "toggle", when: "The platform's: after it opened or closed. `event.newState` is `open` or `closed`, and `open` reads the same." },
  ],
  states: [
    { name: "open", means: "It is showing beside its trigger.", reach: "the pointer resting on the trigger for `delay` ms, focus on the trigger, or the open property; closed by the pointer leaving both, focus leaving the trigger, Escape, the open property or close()" },
    { name: "capped", means: "It fits neither below nor above its trigger, so it takes the side with more room, one gap off its trigger, capped to the viewport's edge there, scrolling inside; never over its trigger (L-516). Read at the open, and again while it is open when the content, the trigger or the window changes size or the page scrolls (D239). Not with side start or end.", reach: "open where it is taller than the room both below and above its trigger" },
    { name: "capped-above", means: "With capped: the room above its trigger is the larger, so it stands above it.", reach: "capped, with its trigger nearer the viewport's bottom" },
    { name: "capped-flush", means: "With capped, under dir=\"rtl\": flush with the viewport's left edge, as its fallbacks put it.", reach: "capped under dir=\"rtl\", with its trigger nearer the left edge than its width" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--control-border", "--radius-control", "--type-line-label", "--control-margin", "--page-margin", "--control-text-edge", "--type-label", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-blend", "--materials-relief-floating-shade"],
  colors: ["--color-edge", "--color-ink", "--color-over-2", "--color-over-1", "--color-line"],
  properties: [
    { name: "--tooltip-font-size", default: "var(--type-label, 0.875em)", note: "The label role, one step under the body text around it. The other lengths stay the scope's." },
    { name: "--tooltip-line-height", default: "var(--type-line-label, calc(22em / 14))" },
    { name: "--tooltip-padding-block", default: "calc(var(--control-margin, calc(7em / 14)) - var(--control-border, 1px))", note: "The border is inside the padding: the text sits one --control-margin from the outer edge." },
    { name: "--tooltip-padding-inline", default: "calc(var(--control-text-edge, 1em) - var(--control-border, 1px))", note: "Text two margins from the outer edge, as in a control." },
    { name: "--tooltip-border-width", default: "var(--control-border, 1px)" },
    { name: "--tooltip-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--tooltip-radius", default: "var(--radius-control, calc(10em / 14))" },
    { name: "--tooltip-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))" },
    { name: "--tooltip-fg", default: "var(--color-ink, black)" },
    { name: "--tooltip-offset", default: "var(--control-margin, calc(7em / 14))", note: "The space between the trigger and the tooltip, on the side it opens; the hover bridge is as wide." },
    { name: "--tooltip-max-width", default: "calc(100vw - 2 * var(--page-margin, calc(38em / 14)))", note: "Past it the text wraps. An interim cap: the width of a popup is the user's to choose." },
    { name: "--tooltip-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--tooltip-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--tooltip-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * calc(var(--_tooltip-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_tooltip-radius))))), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * calc(var(--_tooltip-radius) + var(--control-height, 2.375em) / 2 * (1 - sign(var(--_tooltip-radius)))))) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its whole border painted as one layer under a lit material, lit along the top and left and shaded along the bottom and right (background-clip: border-area, D90); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
  ],
  a11y: {
    role: "tooltip (on the element); the trigger's aria-describedby gets its id, after any ids the author wrote",
    name: "None needed: it describes its trigger, whose own name stays.",
    keys: [
      "Tab onto the trigger opens it; focus stays on the trigger",
      "Escape closes it; focus stays on the trigger",
    ],
    apgPattern: { name: "Tooltip", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/" },
    tabStops: 1,
    // Each row wraps the trigger and the tooltip in a div: the gate's root is the mount's first element, which must be or hold ui-tooltip.
    keymap: [
      { says: "Tab onto the trigger opens it; focus stays on the trigger", markup: "<div><ui-button id=\"tip-before\">Before</ui-button><ui-button id=\"tip-save\">Save</ui-button><ui-tooltip for=\"tip-save\">Saves the draft</ui-tooltip></div>", start: "#tip-before", keys: ["Tab"],
        expect: { focus: "#tip-save", states: { "ui-tooltip:state(open)": true } } },
      { says: "Escape closes it; focus stays on the trigger", markup: "<div><ui-button id=\"tip-save\">Save</ui-button><ui-tooltip for=\"tip-save\">Saves the draft</ui-tooltip></div>", start: "tab", keys: ["Escape"],
        expect: { focus: "#tip-save", states: { "ui-tooltip:state(open)": false } } },
    ],
  },
  example: "<ui-button id=\"tip-save\">Save</ui-button><ui-tooltip for=\"tip-save\">Saves the draft</ui-tooltip>",
  examples: [
    { title: "Below its trigger", markup: "<ui-button id=\"tip-undo\">Undo</ui-button><ui-tooltip for=\"tip-undo\" side=\"below\">Undo the last change</ui-tooltip>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A tooltip that holds a link", markup: "<ui-button id=\"tip-help\">Help</ui-button><ui-tooltip for=\"tip-help\">See <a href=\"/help\">the guide</a></ui-tooltip>", breaks: "accepts", fix: "<ui-button id=\"tip-help\">Help</ui-button><ui-tooltip for=\"tip-help\">Opens the guide</ui-tooltip>" },
    { title: "A tooltip with no trigger", markup: "<ui-tooltip>Saves the draft</ui-tooltip>", breaks: "missing-prop", fix: "<ui-button id=\"tip-save\">Save</ui-button><ui-tooltip for=\"tip-save\">Saves the draft</ui-tooltip>" },
  ],
  behaviour: [
    "The element is the popup: it sets popover=\"manual\" on itself and is anchored to its trigger by CSS anchor positioning (kit/core/popup.js); no script places or follows it. Under an open modal dialog it must sit inside the dialog, or it is inert.",
    "It opens `delay` ms (300) after the pointer enters the trigger and rests there, if it is still over it, and at once when the trigger takes focus from a key or a script; focus a pointer press gives waits for the delay as the pointer does. Leaving before the delay opens nothing. It closes when the pointer has left both the trigger and the tooltip and the trigger does not hold focus, or when focus leaves the trigger and the pointer is over neither. It takes no focus. Writing `open`, and close(), open and close it too.",
    "It is hoverable: it stays open while the pointer is over the trigger's box, its rounded corners included, or within one --tooltip-offset of the tooltip on any side, so the pointer crosses from the trigger into it on whichever side it opened. It also stays open while the pointer is that close to it elsewhere. Nothing covers its text: the pointer selects it.",
    "A tooltip whose trigger leaves the document while it is open closes at the next pointer move or press.",
    "Escape closes it, and only it: the key is cancelled, so an open modal dialog or ui-popover around the trigger stays open; the next Escape reaches them. It stays closed until the pointer enters the trigger again or the trigger takes focus again.",
    "It appends its id to the trigger's aria-describedby, after the ids the author wrote, and removes only its own id when it is removed or `for` changes. A tooltip with no id gets ui-tooltip-<n>.",
    "It opens one --control-margin above the trigger, its start edge at the trigger's, and flips below when it does not fit above and does fit below; when it fits neither it takes the side with more room, one gap off its trigger, capped to the viewport's edge, and scrolls inside (:state(capped); never over its trigger, D236). Start and end flip to the other side. It is as wide as its text, at most the viewport less two page margins, wrapping past it. Its text is the label role (--type-label, --type-line-label), one step under the body text around it; its padding, radius and offset are the scope's. It has the over-2 ground (the dialog level's), an edge border, the control radius, and no shadow under Flat.",
    "The browser can close a popover with no toggle event (WebKit on a modal dialog's showModal()); each hover and focus reads the live state first, so it opens again. A modal dialog that opens elsewhere, which takes focus into itself, closes it, so the dialog's first Escape closes the dialog.",
    "The trigger is found by id when `for` changes, at connection, and once more when the document finishes parsing. A trigger whose id changes later is not followed, and a trigger added or replaced by script after the tooltip connected is not found; set `for` again.",
    "Under dir=\"rtl\" every side is mirrored (from the trigger's right edge, flush with the viewport's left edge where it would run past it, flipped as in ltr), placed by one anchor() inset per axis (core/popup.js); a `direction` set by CSS alone, with no dir attribute, is not seen. Known limits: touch and pen were not driven.",
  ],
});
