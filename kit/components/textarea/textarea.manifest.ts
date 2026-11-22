import { defineComponent } from '../../manifest.ts';

/** <ui-textarea>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "textarea",
  tag: "ui-textarea",
  class: "UITextarea",
  base: "UITextElement",
  file: "textarea.js",
  css: "textarea.css",
  level: "control",
  summary: "A multi-line text control: the element is the form control and the box, and the text part is typed into.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "value", type: "string", default: "", attribute: false, note: "The text, each line break one \"\\n\". A property only: it is never written to the DOM. Writing it fires no event." },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: what the box shows until value is written, and what a form reset returns to." },
    { name: "readonly", type: "boolean", default: false, note: "Not editable, still focusable and still submitted." },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, while the value is empty." },
    { name: "maxlength", type: "number", default: Infinity, note: "Typing and paste stop at it. A line break counts as one." },
    { name: "minlength", type: "number", default: 0, note: "Too short only after the user has edited the value." },
    { name: "mono", type: "boolean", default: false, note: "Monospace, at the label size." },
    { name: "rows", type: "number", default: 2, note: "The box is at least this many lines tall (and at least two controls). The script writes it to the CSS as --rows." },
  ],
  children: [
    { part: "text", by: "element", what: "The span that is typed into: contenteditable plaintext-only, role textbox, aria-multiline, the name and every aria attribute. Created at the end." },
  ],
  events: [
    { name: "input", when: "On each user edit, from the element, so event.target.value is the new value." },
    { name: "change", when: "When the user commits (blur) after editing since the box took focus (or since the last commit or reset) and the value is not what it was then. Who wrote last does not matter: a page listener that reformats the value, or a script write after the user typed, still commits. A page write alone fires none and marks nothing; a form reset forgets the user's edits. A commit after an edit also marks an invalid field as user-invalid, changed or not." },
    { name: "beforeinput", when: "Before each edit, from the text part; it bubbles. Cancel it to refuse the edit." },
  ],
  states: ["disabled", "invalid", "user-invalid", "empty"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--inset", "--line-body", "--text-edge", "--text-label"],
  colors: ["--color-bad", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  properties: [],
  a11y: { role: "textbox, aria-multiline (on the text part)", name: "A ui-field around it, a label element for its id, or aria-label on the element.", keys: ["Enter inserts a line break and never submits the form"] },
  example: "<ui-textarea name=\"note\" rows=\"3\" placeholder=\"Why\" aria-label=\"Note\"></ui-textarea>",
  notes: [
    "The element is the form control and has no role of its own; the text part is the textbox. aria-label, aria-labelledby, aria-describedby, inputmode, enterkeyhint, autocapitalize, autocorrect and spellcheck written on the element are copied to the part.",
    "A label element for the element's id, or wrapping it, names the text part (aria-labelledby on the part; a label with no id is given one); an aria-label or aria-labelledby on the element wins. Labels added, removed, re-pointed or renamed later are followed, also after the element moves to another root (a shadow root, say). The part carries aria-multiline=\"true\".",
    "While the control is disabled, by its own disabled or a fieldset's, every element child except the text part is made inert, as a disabled fieldset does its controls: a nested ui-button or ui-switch takes no press, key or Tab and fires nothing, and leaves the accessibility tree. The kit writes inert only on a child that has none, follows children added meanwhile, and removes only its own when the control is enabled again.",
    "Each line break in the value is exactly one \"\\n\", whatever the browser built (a \"\\n\" in text, a br or a div). A br that is the last child, or alone in an empty part, is not a line break. A script write sets one text node, plus a closing br when the value ends in \"\\n\".",
    "A pasted CRLF becomes \"\\n\" and its line breaks are kept. The border, radius, focus ring and vertical resize are the element's. Geometry at 14px: 60 tall at rows 2, 110 at rows 5, the control's corner.",
  ],
});
