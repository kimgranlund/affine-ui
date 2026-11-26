import { defineComponent } from '../../manifest.ts';

/** The line of a11y.keys: the `says` of the keymap rows, which npm run check drives in three engines. Enter and Space open the picker, which no row can see (behaviour). */
const KEY_TAB = "Tab stops once, on the button: the drop area takes no stop of its own";

const upload = (extra = '') => `<ui-upload name="files" aria-label="Attachments"${extra}></ui-upload>`;
const button = 'ui-upload > [data-part="button"]';

/** <ui-upload>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "upload",
  tag: "ui-upload",
  class: "UIUpload",
  base: "UIFormElement",
  file: "upload.js",
  css: "upload.css",
  kinds: ["form-control", "group"],
  summary: "A file control: a button that opens the browser's file picker, and a drop area for files. The chosen names are listed inside, with a way to clear them.",
  use: "One or more files the person gives from their device, by the picker or by dropping them, as a value of a form.",
  avoid: [
    { when: "The file is already online and the person gives its address", instead: "ui-input", why: "It holds files from the person's device and submits their contents; it takes no address, so a link would have to be downloaded and chosen again." },
  ],
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key each file is submitted under. With no name nothing is submitted.", purpose: "id" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only, and not a string: the chosen files, a frozen array of File, empty when none (it reads as \"\" in text). Writing an array or a FileList sets it and fires no event; null or \"\" empties it.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled. The picker does not open and a drop changes nothing.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "While set, the control is invalid until a file is chosen: the form is not submitted.", purpose: "state" },
    { name: "accept", type: "string", default: "", note: "The file types it takes, as the native attribute: comma-separated `.ext`, `type/*` or `type/subtype`. The picker offers them; a pick or a drop keeps only the files that match. Empty takes any file.", purpose: "config" },
    { name: "placeholder", type: "string", default: "", note: "A hint drawn in the muted colour where the names go while none is chosen: what to drop, the types or the size it takes. It gives way to the names.", purpose: "content" },
    { name: "multiple", type: "boolean", default: false, note: "Several files at once; without it a pick or a drop keeps the first file it takes. A new pick or drop replaces the list.", purpose: "config" },
  ],
  children: [
    { part: "button", by: "element", what: "The button that opens the picker, first: a span with role button, the one tab stop. Created with the words Choose file, or Choose files with multiple; write your own span to give other words.", accepts: ["text", "icon"] },
    { part: "", by: "author", what: "Nothing: the element draws its own parts. A hint goes in placeholder, so it gives way to the names.", accepts: [] },
    { part: "list", by: "element", what: "The chosen files' names, separated by commas, cut with an ellipsis where the row ends; while none is chosen, the placeholder in the muted colour. A polite live region, so a choice is announced." },
    { part: "clear", by: "element", what: "A button with the word Clear, last of what is drawn, shown while files are listed and a tab stop then: it empties the list and puts focus on the button part." },
    { part: "file", by: "element", what: "The hidden native input type file (D57, the one exception to D22): it opens the picker and holds the chosen files. It has no name and is never drawn, focused or read." },
  ],
  effects: [],
  events: [
    { name: "beforechange", when: "Before each new list of files, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`; reason `input-change` (the picker returned files, or a drop), `press` (the clear part) or `imperative` (`clear()`). Cancel it to refuse: the list stays as it was. Never for a property write or a form reset.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When the picker returns files, files are dropped on it, the clear part is pressed or `clear()` runs." },
    { name: "change", when: "Right after each input: a new list is committed at once." },
  ],
  states: [
    { name: "disabled", means: "Takes no pick and no drop, and is dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "Required and empty, or a script set a custom message.", reach: "set by the element from required and its value, or by a script's setCustomValidity()" },
    { name: "user-invalid", means: "Invalid and the person has been told: the edge takes the critical colour.", reach: "set by the element, after a change or a failed submit" },
    { name: "empty", means: "No file is chosen: the list part draws the placeholder.", reach: "set by the element from its value" },
    { name: "over", means: "A drag that carries files is over it: the box takes the tint ground and the accent edge.", reach: "dragging files over it while it is enabled" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--margin", "--nested-height", "--nested-radius", "--text-label"],
  colors: ["--color-accent", "--color-bench", "--color-critical", "--color-edge", "--color-ink", "--color-muted", "--color-paper", "--color-tint"],
  properties: [
    { name: "--upload-height", default: "var(--control-height, 2.375em)", note: "The box: one control tall." },
    { name: "--upload-gap", default: "var(--gutter, 0.4375em)" },
    { name: "--upload-padding-inline", default: "var(--inset, 0.375em)", note: "Inside the border, so a nested part sits one margin from the outer edge." },
    { name: "--upload-border-width", default: "var(--border, 1px)", note: "The box's and the two nested parts' border." },
    { name: "--upload-border-style", default: "dashed", note: "The box's edge, dashed to say that it takes a drop." },
    { name: "--upload-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--upload-radius", default: "var(--control-radius, 0.625em)" },
    { name: "--upload-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--upload-fg", default: "var(--color-ink, black)", note: "The chosen names." },
    { name: "--upload-placeholder-fg", default: "var(--color-muted, dimgray)", note: "The placeholder, while empty." },
    { name: "--upload-list-padding-inline-end", default: "var(--margin, 0.4375em)", note: "After the names, so text ends two margins from the end edge when the clear part is hidden." },
    { name: "--upload-button-height", default: "var(--nested-height, calc(24em / 14))", note: "The button and clear parts: nested controls, as a small ui-button. Their fallbacks are over the label's size, their own." },
    { name: "--upload-button-padding-inline", default: "var(--margin, 0.5em)" },
    { name: "--upload-button-radius", default: "var(--nested-radius, calc(3em / 14))" },
    { name: "--upload-button-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--upload-button-bg", default: "var(--color-bench, white)" },
    { name: "--upload-button-fg", default: "var(--color-ink, black)" },
    { name: "--upload-button-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--upload-button-font-weight", default: "500" },
    { name: "--upload-button-line-height", default: "1" },
    { name: "--upload-focus-ring", default: "var(--focus-ring, 2px solid deepskyblue)", note: "On the button or clear part with focus." },
    { name: "--upload-focus-offset", default: "0px" },
    { name: "--upload-over-bg", default: "var(--color-tint, paleturquoise)", note: "While files are dragged over it: its ground and edge." },
    { name: "--upload-over-border-color", default: "var(--color-accent, skyblue)" },
    { name: "--upload-user-invalid-border-color", default: "var(--color-critical, crimson)" },
    { name: "--upload-disabled-opacity", default: "0.45", note: "While disabled." },
  ],
  a11y: { role: "group (on the element); the button and clear parts are buttons", name: "A ui-field around it, or aria-label on the element; the button part is named by its words.", keys: [KEY_TAB],
    apgPattern: { name: "Button", url: "https://www.w3.org/WAI/ARIA/apg/patterns/button/" },
    tabStops: 1,
    keymap: [
      { says: KEY_TAB, markup: upload(), start: "tab", keys: ["Tab"], expect: { focus: "next", changes: 0 } },
      { says: KEY_TAB, markup: upload(' multiple'), start: button, keys: ["Tab"], expect: { focus: "next", changes: 0 } },
    ],
  },
  example: upload(' multiple'),
  examples: [
    { title: "One image, named by a ui-field, with a hint", markup: "<ui-field label=\"Avatar\"><ui-upload name=\"avatar\" accept=\"image/*\" placeholder=\"PNG or JPEG\" required></ui-upload></ui-field>" },
    { title: "Your own words on the button", markup: "<ui-upload name=\"report\" accept=\".pdf\" aria-label=\"Report\" placeholder=\"or drop it here\"><span data-part=\"button\">Attach the report</span></ui-upload>" },
    { title: "Disabled", markup: upload(' disabled') },
  ],
  rules: [
    { id: "needs-name", text: "An upload needs a name, so its button is read in context: put it in a ui-field with a label, or give it aria-label." },
  ],
  counterExamples: [
    { title: "An upload with no name", markup: "<ui-upload name=\"files\"></ui-upload>", breaks: "needs-name", fix: "<ui-upload name=\"files\" aria-label=\"Attachments\"></ui-upload>" },
    { title: "A native file input inside", markup: "<ui-upload name=\"files\" aria-label=\"Attachments\"><input type=\"file\" name=\"files\"></ui-upload>", breaks: "accepts", fix: "<ui-upload name=\"files\" aria-label=\"Attachments\"></ui-upload>" },
  ],
  behaviour: [
    "Enter and Space on the button part open the browser's file picker, as a click on it does: Enter at key down, Space at key up, each a click on the part, which clicks the hidden input. No keymap row can see a native picker; the suite asserts the hidden input receives exactly one click for each, in three engines, and that disabled it receives none.",
    "The picker is the browser's: a headless browser cannot drive it, so the suite gives the input its files through a DataTransfer and fires its change. That the scripted click opens a real picker in each engine (D57) is assumed, not seen. The input's own click, input, change and cancel events stay inside the element.",
    "A drop: while a drag that carries files is over it the element cancels dragover (a copy) and is :state(over), through drags into its children; a drop keeps what `accept` and `multiple` take and proposes them. Disabled, it still cancels dragover and drop, so the browser does not open the file in the tab, and changes nothing.",
    "The form value is each file under `name`, as a FormData; with no files or no name nothing is submitted (a native file input submits an empty file). A form reset empties it; a restore puts back the files a FormData holds under `name`.",
    "Picked, not confirmed: without `multiple` the first file a pick or drop takes is kept, not the whole drop refused; a new pick replaces the list; the words Choose file, Choose files and Clear, and the required messages, are English; a click on the box outside the two parts does nothing.",
  ],
});
