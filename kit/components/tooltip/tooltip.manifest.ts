import { defineComponent } from '../../manifest.ts';

/** <ui-tooltip>. Authoring and consuming rules: ../../CLAUDE.md. A sibling of ui-popover in the overlays family (docs/loops/parity/plan.md, F1). */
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
    { name: "side", type: "enum", default: "below", values: ["below", "above", "start", "end"], note: "Where it opens beside the trigger; it flips to the other side when it does not fit.", purpose: "config",
      valueNotes: {
        below: "Under the trigger, its start edge at the trigger's: the usual place.",
        above: "Over the trigger: for a trigger near the bottom of the page, such as a footer or a composer.",
        start: "Left of the trigger, its top at the trigger's top: for a trigger at the right edge of a panel. Not mirrored in right to left.",
        end: "Right of the trigger, its top at the trigger's top: for a trigger in a sidebar. Not mirrored in right to left.",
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
    { name: "open", means: "It is showing beside its trigger.", reach: "the pointer entering the trigger, focus on the trigger, or the open property; closed by the pointer leaving both, focus leaving the trigger, Escape, the open property or close()" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-radius", "--margin", "--page-margin", "--text-edge"],
  colors: ["--color-edge", "--color-ink", "--color-paper"],
  properties: [
    { name: "--tooltip-padding-block", default: "calc(var(--margin, 0.4375em) - var(--border, 1px))", note: "The border is inside the padding: the text sits one --margin from the outer edge." },
    { name: "--tooltip-padding-inline", default: "calc(var(--text-edge, 0.875em) - var(--border, 1px))", note: "Text two margins from the outer edge, as in a control." },
    { name: "--tooltip-border-width", default: "var(--border, 1px)" },
    { name: "--tooltip-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--tooltip-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--tooltip-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--tooltip-fg", default: "var(--color-ink, black)" },
    { name: "--tooltip-offset", default: "var(--margin, 0.4375em)", note: "The space between the trigger and the tooltip, on the side it opens; the hover bridge is as wide." },
    { name: "--tooltip-max-width", default: "calc(100vw - 2 * var(--page-margin, 2.375em))", note: "Past it the text wraps. An interim cap: the width of a popup is the user's to choose." },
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
    { title: "Above its trigger", markup: "<ui-button id=\"tip-undo\">Undo</ui-button><ui-tooltip for=\"tip-undo\" side=\"above\">Undo the last change</ui-tooltip>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A tooltip that holds a link", markup: "<ui-button id=\"tip-help\">Help</ui-button><ui-tooltip for=\"tip-help\">See <a href=\"/help\">the guide</a></ui-tooltip>", breaks: "accepts", fix: "<ui-button id=\"tip-help\">Help</ui-button><ui-tooltip for=\"tip-help\">Opens the guide</ui-tooltip>" },
    { title: "A tooltip with no trigger", markup: "<ui-tooltip>Saves the draft</ui-tooltip>", breaks: "missing-prop", fix: "<ui-button id=\"tip-save\">Save</ui-button><ui-tooltip for=\"tip-save\">Saves the draft</ui-tooltip>" },
  ],
  behaviour: [
    "The element is the popup: it sets popover=\"manual\" on itself and is anchored to its trigger by CSS anchor positioning (kit/core/popup.js); no script places or follows it. Under an open modal dialog it must sit inside the dialog, or it is inert.",
    "It opens with no delay when the pointer enters the trigger or the trigger takes focus, and closes when the pointer has left both the trigger and the tooltip and the trigger does not hold focus, or when focus leaves the trigger and the pointer is over neither. It takes no focus. Writing `open`, and close(), open and close it too.",
    "It is hoverable: it stays open while the pointer is over the trigger's box, its rounded corners included, or within one --tooltip-offset of the tooltip on any side, so the pointer crosses from the trigger into it on whichever side it opened. It also stays open while the pointer is that close to it elsewhere. Nothing covers its text: the pointer selects it.",
    "A tooltip whose trigger leaves the document while it is open closes at the next pointer move or press.",
    "Escape closes it, and only it: the key is cancelled, so an open modal dialog or ui-popover around the trigger stays open; the next Escape reaches them. It stays closed until the pointer enters the trigger again or the trigger takes focus again.",
    "It appends its id to the trigger's aria-describedby, after the ids the author wrote, and removes only its own id when it is removed or `for` changes. A tooltip with no id gets ui-tooltip-<n>.",
    "It opens one --margin below the trigger, its start edge at the trigger's, and flips above when it does not fit below and does fit above; when it fits neither it slides into the viewport and covers its trigger. Start and end flip to the other side. It is as wide as its text, at most the viewport less two page margins, wrapping past it. It has the paper ground, an edge border, the control radius, and no shadow.",
    "The browser can close a popover with no toggle event (WebKit on a modal dialog's showModal()); each hover and focus reads the live state first, so it opens again. A modal dialog that opens elsewhere, which takes focus into itself, closes it, so the dialog's first Escape closes the dialog.",
    "The trigger is found by id when `for` changes, at connection, and once more when the document finishes parsing. A trigger whose id changes later is not followed, and a trigger added or replaced by script after the tooltip connected is not found; set `for` again.",
    "Known limits: start and end are left and right in right to left too; touch and pen were not driven.",
  ],
});
