import { defineComponent } from '../../manifest.ts';

const example = "<ui-disclosure><span data-part=\"summary\">Shipping details</span><div data-part=\"panel\"><p>Orders leave the warehouse within two days.</p></div></ui-disclosure>";
const inHeading = "<ui-disclosure><h3><span data-part=\"summary\">Returns</span></h3><div data-part=\"panel\"><p>Return any item within thirty days.</p></div></ui-disclosure>";
const opened = "<ui-disclosure open><span data-part=\"summary\">Shipping details</span><div data-part=\"panel\"><p>Orders leave the warehouse within two days.</p></div></ui-disclosure>";
const summary = '[data-part="summary"]', panel = '[data-part="panel"]';
const shut = { attrs: { [summary]: { "aria-expanded": "true" }, [panel]: { hidden: null } }, states: { open: true }, changes: 1 };
const closes = { attrs: { [summary]: { "aria-expanded": "false" }, [panel]: { hidden: "" } }, states: { open: false }, changes: 1 };

/** <ui-disclosure>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "disclosure",
  tag: "ui-disclosure",
  class: "UIDisclosure",
  base: "UIElement",
  file: "disclosure.js",
  css: "disclosure.css",
  kinds: ["group"],
  summary: "A summary that shows and hides a panel: the WAI-ARIA disclosure pattern. The summary is the button; the panel is hidden while closed.",
  use: "One section of content the person may open or skip: details under a summary line, an optional part of a form, a long note.",
  avoid: [
    { when: "Several sections of one page, opened one at a time: questions and answers, settings grouped by topic", instead: "ui-accordion", why: "Each disclosure opens and closes on its own and closes no other; an accordion holds several and, unless `multiple`, keeps one open at a time." },
  ],
  status: "experimental",
  props: [
    { name: "open", type: "boolean", default: false, note: "True while the panel is shown. A press or an action changes it through beforechange; a property write changes it silently.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "The summary takes no press and no action and reads aria-disabled; a span summary also loses the tab stop the element gave it, while a native button, or a summary with the author's own tabindex, keeps its tab stop; the panel stays as it is.", purpose: "state" },
  ],
  children: [
    { part: "summary", by: "author", what: "The button: a span (or a native button) marked data-part=\"summary\", first, or inside a heading that is first. It gets role button (a span), a tab stop, aria-expanded and aria-controls.", accepts: ["text", "icon"], count: "many" },
    { part: "", by: "author", what: "A heading (h1 to h6) that holds the summary, when the section needs one in the outline. It gives structure, not size: the summary's text stays at the body size, whatever the heading's level, and keeps the heading's weight.", accepts: ["h1", "h2", "h3", "h4", "h5", "h6"], count: "optional", order: "first" },
    { part: "caret", by: "element", what: "A span created first, holding a caret-down svg (Phosphor), aria-hidden. It lies over the start of the summary's row, takes no press, and points to the inline end while closed and down while open." },
    { part: "panel", by: "author", what: "The content it shows and hides, after the summary. The element writes its hidden attribute. Write hidden=\"until-found\" on it for a long reference: the browser's find then reads it while it is closed, and opens the element at a match." },
  ],
  effects: [],
  events: [
    { name: "beforechange", when: "Before each new value from a press or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `open`, reason `press` (a click, Enter, Space on the summary) or `imperative` (`setOpen()`, `toggle()`). Cancel it to refuse: `open`, aria-expanded and the panel stay as they were, and no input or change fires. Never for a property write.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When the person opens or closes it, or `setOpen()`, `toggle()` or an agent's action does." },
    { name: "change", when: "When the person opens or closes it, or `setOpen()`, `toggle()` or an agent's action does." },
  ],
  states: [
    { name: "open", means: "The panel is shown and the caret points down.", reach: "the open attribute or property, a press on the summary, setOpen() or toggle()" },
    { name: "disabled", means: "The summary takes no press and is dimmed.", reach: "the disabled attribute or property" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--radius-control", "--control-disabled-opacity", "--control-gutter", "--control-icon-sm", "--type-line-body", "--control-margin", "--motion-duration", "--motion-easing", "--control-slot", "--type-body", "--control-text-edge"],
  colors: ["--color-hover", "--color-ink", "--color-muted", "--color-press"],
  properties: [
    { name: "--disclosure-summary-min-height", default: "var(--control-height, 2.375em)" },
    { name: "--disclosure-summary-font-size", default: "var(--type-body, 1em)", note: "Also on a heading around the summary. Give it a type role (var(--type-title)) to set the summary larger." },
    { name: "--disclosure-summary-line-height", default: "var(--type-line-body, 1.5em)", note: "One line sits in the middle of the row; a longer summary wraps and the row grows." },
    { name: "--disclosure-summary-padding-inline", default: "calc(var(--control-margin, 0.4375em) + var(--control-slot, 1.5em) + var(--control-gutter, 0.4375em)) var(--control-text-edge, 0.875em)", note: "Two values, start then end: the text starts a margin, the caret's slot and a gutter in, and stops two margins from the end." },
    { name: "--disclosure-summary-radius", default: "var(--radius-control, 0.625em)", note: "The focus ring's corner." },
    { name: "--disclosure-summary-font-weight", default: "inherit", note: "The summary's weight: its own text's, unless a page sets one." },
    { name: "--disclosure-summary-fg", default: "var(--color-ink, black)" },
    { name: "--disclosure-summary-hover-bg", default: "var(--color-hover, gainsboro)", note: "The summary's ground under the pointer, where a pointer can hover; not while disabled." },
    { name: "--disclosure-summary-press-bg", default: "var(--color-press, silver)", note: "The summary's ground while a pointer holds it (`:active`); not while disabled." },
    { name: "--disclosure-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "On the summary." },
    { name: "--disclosure-focus-offset", default: "0px" },
    { name: "--disclosure-caret-size", default: "var(--control-slot, 1.5em)" },
    { name: "--disclosure-caret-margin-inline", default: "var(--control-margin, 0.4375em)", note: "From the start of the row to the caret's slot." },
    { name: "--disclosure-caret-margin-block", default: "calc((var(--_disclosure-summary-min-height) - var(--_disclosure-caret-size)) / 2)", note: "Centres the caret on the row's first line." },
    { name: "--disclosure-caret-glyph-size", default: "var(--control-icon-sm, 1em)" },
    { name: "--disclosure-caret-fg", default: "var(--color-muted, dimgray)" },
    { name: "--disclosure-caret-rotate", default: "-90deg", note: "Closed: the caret points to the inline end (mirrored in RTL)." },
    { name: "--disclosure-open-caret-rotate", default: "0deg" },
    { name: "--disclosure-duration", default: "var(--motion-duration, 0.12s)", note: "The caret's turn; none under reduced motion." },
    { name: "--disclosure-easing", default: "var(--motion-easing, ease)" },
    { name: "--disclosure-panel-padding-inline-start", default: "calc(var(--control-margin, 0.4375em) + var(--control-slot, 1.5em) + var(--control-gutter, 0.4375em))", note: "The panel's content starts under the summary's text." },
    { name: "--disclosure-panel-padding-inline-end", default: "0px", note: "The panel's end edge: none by default; a pattern that insets the panel's content from both sides sets it." },
    { name: "--disclosure-panel-padding-block-end", default: "var(--control-margin, 0.4375em)" },
    { name: "--disclosure-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)" },
  ],
  a11y: {
    role: "group (on the element), named by the summary through aria-labelledby",
    name: "The element is named by the summary's text (aria-labelledby), unless the author wrote aria-label or aria-labelledby on it. The summary is a button named by its text.",
    keys: ["Enter and Space on the summary open and close the panel"],
    apgPattern: { name: "Disclosure (Show/Hide)", url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" },
    tabStops: 1,
    keymap: [
      { says: "Enter and Space on the summary open and close the panel", start: "tab", keys: ["Enter"], expect: { focus: summary, ...shut } },
      { says: "Enter and Space on the summary open and close the panel", start: summary, keys: ["Space"], expect: shut },
      { says: "Enter and Space on the summary open and close the panel", start: summary, before: ["Enter"], keys: ["Enter"], expect: closes },
      { says: "Enter and Space on the summary open and close the panel", markup: inHeading, start: summary, keys: ["Space"], expect: shut },
    ],
  },
  example,
  examples: [
    { title: "Open from the start", markup: opened },
    { title: "The summary inside a heading", markup: inHeading },
    { title: "A native button as the summary", markup: "<ui-disclosure><button type=\"button\" data-part=\"summary\">More options</button><div data-part=\"panel\"><p>Advanced settings.</p></div></ui-disclosure>" },
  ],
  rules: [],
  counterExamples: [
    { title: "A link inside the summary", markup: "<ui-disclosure><span data-part=\"summary\">Shipping, <a href=\"/rates\">see rates</a></span><div data-part=\"panel\"><p>Two days.</p></div></ui-disclosure>", breaks: "accepts", fix: "<ui-disclosure><span data-part=\"summary\">Shipping</span><div data-part=\"panel\"><p>Two days. <a href=\"/rates\">See rates</a>.</p></div></ui-disclosure>" },
  ],
  behaviour: [
    "The summary is found as a direct child or inside a heading child; a nested disclosure's summary in the panel is never this one's.",
    "A span summary gets role button, a tab stop and press (Enter at key down, Space at key up become a click); a native button keeps its own. The click is the one place a person toggles it.",
    "The element creates nothing when the summary or the panel is missing, and then does nothing.",
    "The panel's hidden attribute follows open. Where scripting is on, a closed panel is not drawn before the script runs; a page without scripting shows it.",
    "A panel written with hidden=\"until-found\" keeps that value while closed. A match of the browser's find, or a link to an id inside it, opens the element through beforechange; a refusal keeps it closed. While disabled, its hidden is plain.",
  ],
});
