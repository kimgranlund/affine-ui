import { defineComponent } from '../../manifest.ts';

/** <ui-input>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "input",
  tag: "ui-input",
  class: "UIInput",
  base: "UITextElement",
  file: "input.js",
  css: "input.css",
  level: "control",
  summary: "A single-line text control and its box: icons, affixes and nested controls sit inside it, around a text part the element creates.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: it is never written to the DOM. Writing it fires no event." },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: what the box shows until value is written, and what a form reset returns to." },
    { name: "readonly", type: "boolean", default: false, note: "Not editable, still focusable and still submitted." },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, while the value is empty." },
    { name: "maxlength", type: "number", default: Infinity, note: "Typing and paste stop at it." },
    { name: "minlength", type: "number", default: 0, note: "Too short only after the user has edited the value." },
    { name: "type", type: "enum", values: ["text", "email", "url", "tel", "search"], default: "text", note: "Sets the keyboard hint and spell checking; email and url also check the value." },
    { name: "pattern", type: "string", default: "", note: "A regular expression the whole value must match." },
  ],
  children: [
    { part: "", by: "author", what: "Before the text: a ui-icon or a text affix in a span. After a text part the author wrote: a span affix, a kbd key hint, a nested ui-button size=\"sm\" or a ui-switch." },
    { part: "text", by: "element", what: "The span that is typed into: contenteditable plaintext-only, role textbox, the name and every aria attribute. Created at the end; write <span data-part=\"text\"></span> where it belongs to put children after it." },
  ],
  events: [
    { name: "input", when: "On each user edit, from the element, so event.target.value is the new value." },
    { name: "change", when: "When the user commits: on blur or Enter, if the value differs from when the box took focus." },
    { name: "beforeinput", when: "Before each edit, from the text part; it bubbles. Cancel it to refuse the edit." },
  ],
  states: ["disabled", "invalid", "user-invalid", "empty"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--inset", "--margin", "--mark", "--nested-height", "--nested-radius", "--slot", "--text-label"],
  colors: ["--color-bad", "--color-bench", "--color-edge", "--color-ink", "--color-line", "--color-muted", "--color-paper"],
  a11y: { role: "textbox (on the text part)", name: "A ui-field around it, a label element for its id, or aria-label on the element.", keys: ["Enter submits the form, as in any native input"] },
  example: "<ui-input name=\"email\" type=\"email\" placeholder=\"Work email\" required><ui-icon name=\"envelope-simple\"></ui-icon></ui-input>",
  notes: [
    "The element is the form control and has no role of its own; the text part is the textbox. aria-label, aria-labelledby, aria-describedby, inputmode, enterkeyhint, autocapitalize, autocorrect and spellcheck written on the element are copied to the part.",
    "email and url add typeMismatch (HTML's valid-email rule; URL.canParse). Each type sets a default inputmode and turns spellcheck off where a native input does; an author's own attribute wins. autocomplete does nothing.",
    "A press anywhere in the box that is not on a control of its own moves the focus to the text, caret at the end. A <label for> does the same.",
    "There is no password type: use a native input for a password, so the browser and password managers protect it.",
  ],
});
