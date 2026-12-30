import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Typing fills the slots from the first, and stops at the last",
  "Left and Right move the caret between the slots; right to left, Left moves on to the next slot",
  "Enter commits the code: change fires, and the form submits",
  "Typing in a filled slot replaces its character and moves on to the next slot",
];

const otp = (extra = '') => `<ui-otp aria-label="Verification code" length="4"${extra}></ui-otp>`;
const rtl = otp(' dir="rtl"');
const text = '[data-part="text"]';
const slot = (n: number) => `[data-part="cells"] > [data-part="cell"]:nth-child(${n})`;

/** <ui-otp>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "otp",
  tag: "ui-otp",
  class: "UIOtp",
  base: "UITextElement",
  file: "otp.js",
  css: "otp.css",
  kinds: ["form-control", "control"],
  summary: "A one-time code: a row of slots, one per character, over one real text box. The value is the code typed.",
  use: "A short code the person copies from a message: a verification code, a PIN. It has no SMS autofill (an accepted loss).",
  avoid: [
    { when: "An identifier made of digits: a phone number, a card number, an account number", instead: "ui-input", why: "It shows a fixed number of slots, one a character, and typing stops at the last: an identifier's length varies, and a longer one is cut off." },
  ],
  status: "experimental",
  props: [
    { name: "name", type: "string", default: "", note: "The key the code is submitted under.", purpose: "id" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled.", purpose: "state" },
    { name: "required", type: "boolean", default: false, note: "An empty code is valueMissing; a partial one is tooShort.", purpose: "state" },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only: the code typed. Writing it fires no event.", purpose: "state" },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: the code until value is written, and what a form reset returns to.", purpose: "config" },
    { name: "readonly", type: "boolean", default: false, note: "Not editable, still focusable and submitted.", purpose: "state" },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, in the empty slots: its character at the slot's place, or one character in every empty slot.", purpose: "content" },
    { name: "maxlength", type: "number", default: 6, note: "Not settable: it reads `length`, 6 by default. Typing and paste stop there.", purpose: "config" },
    { name: "minlength", type: "number", default: 0, note: "The base's; `length` is the length that counts, so leave it.", purpose: "config" },
    { name: "length", type: "number", default: 6, note: "How many slots, and how many characters. A whole number from 1; anything else reads as 6.", purpose: "config" },
    { name: "digits", type: "boolean", default: false, note: "Only 0 to 9: another character typed does nothing, a paste keeps its digits, and a written value too. The phone shows its number keyboard unless you set inputmode.", purpose: "config" },
  ],
  children: [
    { part: "cells", by: "element", what: "The slots, drawn behind the text: an aria-hidden span of `length` cells, each showing its character. Created first.", accepts: [] },
    { part: "text", by: "element", what: "The span that is typed into: contenteditable plaintext-only, role textbox, the name and every aria attribute, over the slots with its text transparent. Created last.", accepts: [] },
  ],
  effects: [
    { on: "*", does: "Makes `length` cells, writes each one's character, the placeholder's, and data-filled and data-active (the caret's slot, while the text has focus); marks :state(complete) when the code is full" },
  ],
  events: [
    { name: "beforechange", when: "Before each new value, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`; reason `input-change` (typing, paste, drop, composition) or `imperative` (`setValue()`, `clear()`). Cancel it to refuse: the code stays. Never for a property write or a form reset.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "On each user edit, `setValue()` or `clear()`." },
    { name: "change", when: "The user commits (blur, or Enter) after editing, as in ui-input." },
    { name: "beforeinput", when: "Before each edit, from the text part; it bubbles. Cancel it to refuse the edit." },
  ],
  states: [
    { name: "disabled", means: "Takes no input and is dimmed.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The code is missing, too short or too long, or a script set a custom message.", reach: "set by the element from its value, or by a script's setCustomValidity()" },
    { name: "user-invalid", means: "Invalid and the person has been told: every slot's border takes the critical colour.", reach: "set by the element, after a commit that followed an edit, a failed submit or a script's checkValidity()" },
    { name: "empty", means: "The value is empty.", reach: "set by the element from its value" },
    { name: "complete", means: "The value has `length` characters.", reach: "typing as many characters as there are slots" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "fillIn", default: "Please fill in this field." },
    { key: "tooShort", default: "Please lengthen this text to {min} characters or more (you are currently using {count} characters).", params: ["min", "count"] },
    { key: "tooLong", default: "Please shorten this text to {max} characters or less (you are currently using {count} characters).", params: ["max", "count"] },
    { key: "otpShort", default: "Please enter all {slots} characters (you have entered {count}).", params: ["slots", "count"] },
  ],
  tokens: ["--control-border", "--control-height", "--radius-control", "--control-margin", "--type-body", "--materials-relief-flush-ground", "--materials-relief-flush-edge", "--materials-relief-flush-shadow", "--materials-relief-flush-edge-hover", "--materials-relief-flush-ground-hover", "--control-disabled-opacity"],
  colors: ["--color-accent", "--color-critical", "--color-ink", "--color-faint", "--color-field-hover", "--color-field"],
  properties: [
    { name: "--otp-cell-size", default: "var(--control-height, 2.375em)", note: "A slot's width and height, and the line height of the text over them. The width is the most it takes: slots share a narrower container." },
    { name: "--otp-gap", default: "var(--control-margin, 0.4375em)", note: "Between slots. The text's letter spacing is a slot and this gap less one character, so keep both here." },
    { name: "--otp-border-width", default: "var(--control-border, 1px)" },
    { name: "--otp-border-color", default: "var(--materials-relief-flush-edge, transparent)" },
    { name: "--otp-hover-border-color", default: "var(--otp-border-color, var(--materials-relief-flush-edge-hover, transparent))", note: "Each box's border while the pointer is over the code, where a pointer can hover (`@media (hover: hover)`); not the active box, and not while disabled or invalid after a submit. Under Flat it is transparent, so the hover shows on the ground (`--otp-hover-bg`) and no line is drawn; under a material that draws an edge it is the hovered edge role, `--color-edge-hover`. A page's own `--otp-border-color` is kept under the pointer, unless `--otp-hover-border-color` is set too." },
    { name: "--otp-hover-bg", default: "var(--otp-bg, var(--materials-relief-flush-ground-hover, var(--color-field-hover, gainsboro)))", note: "The ground under the pointer, where a pointer can hover; under Flat the field hover ground (neutral alpha 3), so the border stays transparent; not while disabled or invalid after a submit. A page's own `--otp-bg` is kept under the pointer, unless `--otp-hover-bg` is set too." },
    { name: "--otp-active-border-color", default: "var(--color-accent, cornflowerblue)", note: "The slot the caret is in, while the text has focus." },
    { name: "--otp-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--otp-bg", default: "var(--materials-relief-flush-ground, var(--color-field, gainsboro))" },
    { name: "--otp-fg", default: "var(--color-ink, black)", note: "The characters and the caret." },
    { name: "--otp-text-color", default: "transparent", note: "The text part over the slots: transparent, so the slots show through. The caret is --otp-fg." },
    { name: "--otp-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)", note: "Monospace: a character is one `ch`, which is how it is centred in its slot." },
    { name: "--otp-font-size", default: "var(--type-body, 1em)" },
    { name: "--otp-placeholder-fg", default: "var(--color-faint, darkgray)" },
    { name: "--otp-user-invalid-border-color", default: "var(--color-critical, indianred)", note: "While the control is user-invalid: every slot's border." },
    { name: "--otp-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn around all the slots while the text has focus, on the element, whose border box is the slots'." },
    { name: "--otp-focus-offset", default: "0px" },
    { name: "--otp-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "While disabled." },
    { name: "--otp-shadow", default: "var(--materials-relief-flush-shadow, none)", note: "Its shadow: the flush relief's under a material (Physical and the glass materials draw one), none under Flat." },
  ],
  a11y: { role: "textbox (on the text part; the slots are aria-hidden)", name: "A ui-field around it, a label element for its id, or aria-label on the element.", keys: KEYS,
    apgPattern: null,
    tabStops: 1,
    keymap: [
      { says: KEYS[0], markup: otp(), start: "tab", keys: ["1", "2"], expect: { focus: text, attrs: { [slot(1)]: { "data-filled": "" }, [slot(2)]: { "data-filled": "" }, [slot(3)]: { "data-filled": null } }, states: { empty: false, complete: false }, changes: 0 } },
      { says: KEYS[0], markup: otp(), start: "tab", before: ["1", "2", "3"], keys: ["4", "5"], expect: { states: { complete: true }, attrs: { [slot(4)]: { "data-filled": "" } }, changes: 0 } },
      { says: KEYS[1], markup: otp(), start: "tab", before: ["1", "2", "3"], keys: ["ArrowLeft"], expect: { attrs: { [slot(3)]: { "data-active": "" }, [slot(4)]: { "data-active": null } }, changes: 0 } },
      { says: KEYS[1], markup: otp(), start: "tab", before: ["1", "2", "3", "ArrowLeft", "ArrowLeft"], keys: ["ArrowRight"], expect: { attrs: { [slot(3)]: { "data-active": "" } }, changes: 0 } },
      { says: KEYS[1], markup: rtl, start: "tab", before: ["1", "2", "3", "ArrowRight", "ArrowRight", "ArrowRight"], keys: ["ArrowLeft"], expect: { attrs: { [slot(2)]: { "data-active": "" }, [slot(1)]: { "data-active": null } }, changes: 0 } },
      { says: KEYS[2], markup: otp(), start: "tab", before: ["1", "2", "3", "4"], keys: ["Enter"], expect: { focus: text, changes: 1 } },
      { says: KEYS[3], markup: otp(), start: "tab", before: ["1", "2", "3", "ArrowLeft", "ArrowLeft"], keys: ["9"], expect: { states: { complete: false }, attrs: { [slot(3)]: { "data-active": "" }, [slot(4)]: { "data-filled": null } }, changes: 0 } },
      { says: KEYS[3], markup: otp(), start: "tab", before: ["1", "2", "3", "4", "ArrowLeft", "ArrowLeft"], keys: ["9"], expect: { states: { complete: true }, attrs: { [slot(4)]: { "data-active": "" }, [slot(3)]: { "data-active": null } }, changes: 0 } },
    ],
  },
  example: "<ui-otp name=\"code\" aria-label=\"Verification code\" length=\"6\" digits required></ui-otp>",
  examples: [
    { title: "Four slots, with a placeholder, named by a ui-field", markup: "<ui-field label=\"PIN\"><ui-otp name=\"pin\" length=\"4\" placeholder=\"0\" digits></ui-otp></ui-field>" },
    { title: "Letters and digits", markup: "<ui-otp name=\"recovery\" aria-label=\"Recovery code\" length=\"6\" autocapitalize=\"characters\"></ui-otp>" },
  ],
  rules: [
    { id: "needs-name", text: "A code field needs a name: put it in a ui-field with a label, give it a label element for its id, or aria-label on the element." },
  ],
  counterExamples: [
    { title: "A code field with no name", markup: "<ui-otp name=\"code\" length=\"6\"></ui-otp>", breaks: "needs-name", fix: "<ui-otp name=\"code\" length=\"6\" aria-label=\"Verification code\"></ui-otp>" },
  ],
  behaviour: [
    "The value is the characters typed, up to `length`, submitted under `name`. Any character may be typed, unless `digits` is on: the element checks no other pattern. inputmode and autocapitalize written on the element are copied to the text part. It does not submit itself when complete: listen for input and read :state(complete).",
    "digits: the value holds 0 to 9 and nothing else, whoever writes it. A typed character that is no digit does nothing: no beforechange, no input, and the slot at the caret keeps its character. A paste drops what is no digit before it is cut to `length`, so \"123 456\" and \"123-456\" fill six slots; a drop keeps its digits too. A composition cannot be refused while it runs: its digits are kept when it ends. A value written by a script, the value attribute, setValue() or the browser's restore keeps its digits (\"12a4\" reads 124); so does the one it holds when digits is turned on, and turning it off brings nothing back. Digits of other scripts (full-width, Arabic-Indic) are dropped, not converted. The text part gets inputmode=\"numeric\" unless the element has its own.",
    "Backspace and Delete edit the text where the caret is, as in any text box. No keymap row says so: the check runs each row again with the element disabled, where focus stays on the page, and WebKit treats Backspace there as Back.",
    "One real textbox lies over the slots with its text transparent and its caret visible, so selection, undo, IME and the keys are the browser's. Auto-advance (the user's word of 2026-11-24: \"add auto-advance\"): typing already moves the caret on one slot; and a character typed with the caret before a filled slot replaces that slot's character instead of pushing the later ones on (or being refused when the code is full), as a row of one-character boxes does, by selecting that character at the keydown so the browser's own insertion replaces it. A composition, a paste and a selection are the browser's (picked, not confirmed). Paste is the element's own: every white space is dropped (\"123 456\" and a code over two lines are six characters), then it is cut to `length`, and goes in through the same path as typing (picked, not confirmed). The slots only show what the text holds: character i in slot i. A script that makes the text part's font or letter spacing differ from the element's moves the characters out of their slots. The text part is wider than the element by the room the caret needs after the last character (the indent less one character, a gap and a border width), past its end edge, so the text never scrolls; the element clips at its border box (paint containment), which is the slots', so its focus ring lies on the slots at offset 0, whole on four sides (the user's word: \"Ring tight to the boxes\"), and nothing makes a page scroll sideways. The caret after a full code lies in that clipped room and is not drawn; the last slot shows the active border. Limit: the slots line up for characters of the font's digit width; a character of another width (a wide glyph, an Arabic letter) shifts the later ones off their slots, since one text node cannot give each character a cell.",
    "Validity: required and empty is valueMissing; a value of some characters fewer than `length` is tooShort, at once (not only after an edit); a script write of more is tooLong. A form reset returns the code to the value attribute.",
    "Geometry: each slot is one control wide and tall (`--otp-cell-size`), a margin apart, with the control's corner and a border; nothing else is drawn around them but the focus ring while the text has focus. The element is exactly as wide as its slots; in a container narrower than that the slots share its width and keep their height and gap, and each character stays centred in its slot. Direction follows the page's (the user's word: \"Follow the page's direction\"): right to left the first slot is the rightmost, the text over the slots is mirrored to lie on them, and Left and Right are mirrored with it, so Left moves on to the next slot, as the slots read. The text itself is laid out left to right with its order kept (unicode-bidi: bidi-override), so a character typed is in its slot whatever its own direction.",
    "Picked, not confirmed: `maxlength` cannot be set (it is `length`); the `complete` state; a placeholder of one character fills every empty slot.",
    "Under forced colours the active slot has a 2px inset ring.",
    "Under forced colours each slot of an invalid code has a 2px line all round, its border and an inset line, in the text's colour, 1px more than the border where that is thicker than 1px. The active slot's is 3px: its border and its 2px ring.",
  ],
  decisions: {
    use: ["D22"],
    "properties.--otp-hover-border-color": ["D150"],
    "behaviour.One real textbox": ["D69"],
    "behaviour.Geometry: each slot": ["D69"],
  },
});
