// @ts-check
/**
 * UITextElement: the single-line text base, grown from UIFormElement. Not an element itself.
 * ui-input and ui-number grow from it (ui-textarea adds lines): the base holds the value, the editing, the
 * validity and the part that is typed into; each element adds a role, a stylesheet and what it alone does.
 *
 * The element is form-associated and has no role of its own. It creates `<span data-part="text">` (or uses the
 * author's), which is editable (`contenteditable="plaintext-only"`) and carries the role and every aria-*:
 *   - the role is the one a subclass writes in `static parts = { text: { tag: 'span', at: 'end', attrs: { role: 'textbox' } } }`;
 *   - aria-label, aria-labelledby, aria-describedby, inputmode, enterkeyhint, autocapitalize, autocorrect and
 *     spellcheck written on the element are copied to the part, now and whenever they change. An attribute
 *     the element does not have is left alone on the part, so a subclass may write a default there first;
 *   - when the element has labels (<label for>, or a wrapping <label>) and no aria-label or aria-labelledby of its own,
 *     the part is named by them (aria-labelledby on the part, giving a label without an id one); labels added, removed
 *     or changed later are followed. The author's label is never moved or rewritten;
 *   - a textbox part carries aria-multiline ("false", or "true" in a subclass with several lines); a spinbutton does not;
 *   - aria-disabled, aria-readonly, aria-required, aria-invalid and (for a textbox) aria-placeholder follow
 *     the element's state; `data-placeholder` holds the placeholder text for a stylesheet's ::before, which text-field.css floats out of the line so the caret of an empty part sits at the start of the text.
 * A subclass starts its own work in connected(): the part exists by then. It must not override setup().
 * The value and the text (the seam, L-089): `textFor(value)` is what the part shows for a value, `valueFor(text)` the value a text in the part
 * gives; both are the identity here, so the value is the text. A subclass may override the two (ui-date-picker shows 9:30 PM for 21:30 in an en
 * page), keeping valueFor(textFor(v)) === v. Every move between them goes through the pair: a write of the value (property, attribute, reset,
 * restore, setValue) shows textFor(value) in the part, unless the part already holds a text whose valueFor is that value (so what the user typed
 * stays while it means the same); typing, paste, drop and composition propose valueFor(the part's text). So the form value, the beforechange
 * detail, the events and the agent all carry the value. Typing and paste stop at maxlength by the part's text; tooLong and tooShort count the value.
 *
 * Props: name, disabled, required (from UIFormElement); value (a property only, never written to an attribute);
 * defaultValue (the `value` attribute: what a reset returns to, and what value shows until it is written);
 * readonly, placeholder, maxlength (Infinity), minlength (0).
 * Its value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   typing, paste, drop, composition   the part is edited first; then beforechange (reason `input-change`, the `input` event, cancelable
 *                                      unless it is a composition step), then the write and `input`. Refusing puts the part's text back to the
 *                                      value, caret at the end, fires nothing and leaves the field unmarked (blur is silent). An `input` that
 *                                      brings no new value (Firefox after compositionend) fires `input` alone, with no beforechange.
 *   setValue(value), clear()           the actions a script or an agent calls: reason `imperative`, no event; they commit as a user does
 *                                      (input, change, the field marked) and return true if the value changed, false if disabled, readonly,
 *                                      unchanged or refused. The value they propose is what the property will read (line breaks dropped).
 *   blur and Enter                     announce('change') for a value already approved: no beforechange.
 *   compositionend                     the value it lands on (what was composed, or the page's write meanwhile, cut to maxlength), if new, is
 *                                      proposed once (reason `input-change`, the compositionend event, not cancelable) and announced by nothing
 *                                      there: Firefox's input after it announces it; a cut in Chromium and WebKit is announced by the next commit.
 * A property write and a form reset fire nothing.
 * Events, all on the element: `input` on each user edit (an InputEvent, so event.target.value works),
 * `change` when the user commits (blur, or Enter), the user edited since the part took focus (or since the last commit or reset), and
 * the value is not what it was then. Who wrote last does not matter: a page listener that reformats the value during an edit, or a script write
 * after the user typed, still commits as a change. A page write with no user edit since focus is no change and marks nothing: it becomes the
 * value to compare with (so "write q, type a, delete it" fires none, as in Chromium; Firefox fires one). A form reset forgets the user's edits.
 * A commit after a user edit also marks the field (:state(user-invalid) when it is invalid), changed or not, as a native input does;
 * `beforeinput` bubbles from the part. The part's own `input` does not leave the element.
 * States: disabled, invalid, user-invalid, empty (the value is "", whatever a `<br>` the browser left in the part); with `static ends`,
 * affix-start and affix-end (an element child drawn before or after the text part, not hidden, not a popover or the list, calendar or chips part).
 * Disabled, by its own `disabled` or a fieldset's: every element child other than the text part is made inert (as a disabled fieldset does
 * for its controls), so a nested button or switch takes no press, key or Tab and does nothing; the kit writes `inert` only on a child that has none,
 * follows children added meanwhile, and removes only its own when the box is enabled again.
 * Validity: valueMissing, tooShort (only after a user edit), tooLong, and setCustomValidity.
 * Enter (unless the page cancelled its keydown, or Ctrl, Alt or Meta is held, and never in a disabled field): `change` if the value changed; then the form's default button is clicked, or requestSubmit() runs when
 * the form has one single-line text field and no submit button. It never inserts a line break.
 * Paste: plain text on one line (each line break becomes a space), cut to maxlength, inserted so undo works.
 * Several lines (`static multiline = true`, ui-textarea): Enter inserts a line break and never submits, and the element
 * is no text field for implicit submission. Each line break in the value is exactly one "\n", whatever the browser
 * built: a "\n" in a text node (Chromium; all three with white-space: pre-wrap), a <br>, or a <div>. A <br> that is
 * the part's last child, or alone in an empty part or line, is not a line break, and a text node that ends the part
 * with "\n" holds one phantom "\n" the browser added to show the last line (Chromium and WebKit). A script write sets
 * one text node, plus a closing <br> when the value ends in "\n" (else the last empty line would not show). A pasted
 * CRLF becomes "\n" and line breaks are kept; maxlength counts a line break as one. A <div> is not expected (no browser
 * made one from typing, paste or execCommand), but one that is there is a block, as in a browser: it ends the line before it and the line inside it, and an empty one (no <br>) has no height and adds none.
 * <div>a</div><div><br></div><div>b</div> reads "a\n\nb", <div>a</div><div></div><div>b</div> reads "a\nb", x<div>y</div>z reads "x\ny\nz".
 * A single-line part holds its value as one text node and nothing else (a lone <br> may stay in an empty one): any element that reaches it is removed.
 * Typing stops at maxlength. Between compositionstart and compositionend nothing is written to the part;
 * at compositionend the part is read as the value (Firefox fires the last `input` after compositionend), unless the page wrote the value
 * meanwhile, and maxlength is applied then; that value goes through the change path (above). A drop is left to the browser: line breaks it brings are dropped
 * from the value, and a value over maxlength shows as tooLong.
 * On blur a single-line part scrolls back to its start. A press anywhere on a disabled element focuses nothing.
 * Readonly: not editable, still focusable and submitted. Disabled: not editable, no tab stop, not submitted.
 * Methods: focus() (caret at the end), select(), and everything UIFormElement has.
 * A click on the element itself (its padding, or a <label for>) focuses the part. On a single-line control a press on the box, an icon or a
 * text affix puts the caret as a native input's padding does: at the start before the text, at the end after it, under the press above or
 * below the line (caretFromPress).
 * One MutationObserver per root node (the document, or a shadow root) follows the labels for every text control in it; a control that moves
 * to another root, in one task or with moveBefore, joins that root's and names itself again from the labels there.
 */
import { UIFormElement } from '../../core/form.js';
import { untracked } from '../../core/signals.js';
import { tabStop } from '../shared.js';

/** Children that are no affix at an end: the parts a subclass places elsewhere (D85). */
const NOT_AFFIX_PARTS = new Set(['list', 'calendar', 'chips']);
/** What a press on the box may land on and still place the caret: an icon or a text affix written in it, never a control or a part. */
const PRESS_AFFIX = new Set(['ui-icon', 'span', 'kbd']);
/** Inside an affix, what takes the press itself. */
const PRESS_OWN = 'a[href], button, input, select, textarea, [tabindex], [contenteditable]';
/** Elements that draw no box. */
const UNDRAWN = new Set(['template', 'style', 'script', 'link', 'meta', 'datalist', 'noscript']);
/** Attributes copied from the element to the part. */
const MIRRORED = ['aria-label', 'aria-labelledby', 'aria-describedby', 'inputmode', 'enterkeyhint', 'autocapitalize', 'autocorrect', 'spellcheck'];
let labelCount = 0;
/** Input types that stop Enter from submitting a form with no submit button, when there is more than one. */
const BLOCKING = ['text', 'search', 'url', 'tel', 'email', 'password', 'date', 'month', 'week', 'time', 'datetime-local', 'number'];

/**
 * One observer per root node for all the text controls in it: labels are added, removed, re-pointed and renamed in the tree, not in the element.
 * A control joins when it connects and leaves when it disconnects or moves to another root, so the registry never keeps one alive.
 * @type {WeakMap<Node, { observer: MutationObserver, members: Map<UITextElement, () => void> }>}
 */
const watchers = new WeakMap();

/** True if a batch of records could change which labels a control has. @param {MutationRecord[]} records */
const concerns = (records) => records.some((r) => {
  if (r.type === 'attributes') return r.attributeName === 'id' || (/** @type {Element} */ (r.target)).localName === 'label';
  if ((/** @type {Element} */ (r.target)).localName === 'label') return true;
  for (const list of [r.addedNodes, r.removedNodes]) {
    for (const n of list) if (n.nodeType === Node.ELEMENT_NODE && ((/** @type {Element} */ (n)).localName === 'label' || (/** @type {Element} */ (n)).querySelector('label'))) return true;
  }
  return false;
});

/** @param {Node} root @param {UITextElement} control @param {() => void} rename */
const watch = (root, control, rename) => {
  let w = watchers.get(root);
  if (!w) {
    /** @type {Map<UITextElement, () => void>} */
    const members = new Map();
    const observer = new MutationObserver((records) => { if (concerns(records)) for (const run of [...members.values()]) run(); });
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['for', 'id'] });
    watchers.set(root, w = { observer, members });
  }
  w.members.set(control, rename);
};

/** @param {Node} root @param {UITextElement} control */
const unwatch = (root, control) => {
  const w = watchers.get(root);
  if (!w) return;
  w.members.delete(control);
  if (!w.members.size) { w.observer.disconnect(); watchers.delete(root); }
};

/** @param {Element} el @param {string} name @param {string | null} value */
const setAttr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

/** Puts the caret at the end of the text, before a `<br>` the browser may have left last. @param {HTMLElement} part */
export const caretToEnd = (part) => {
  const selection = getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.setStart(part, part.lastChild?.nodeName === 'BR' ? part.childNodes.length - 1 : part.childNodes.length);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
};

/**
 * Puts the caret where a press on a single-line control's box (not on its text) would put it in a native input (L-093): before the text part,
 * in the inline direction, at the start; after it, at the end; in its span (above or below the line), under the press, or the end where the
 * engine finds no text there. @param {HTMLElement} part @param {number} x @param {number} y @param {boolean} rtl
 */
export const caretFromPress = (part, x, y, rtl) => {
  const box = part.getBoundingClientRect();
  if (rtl ? x <= box.left : x >= box.right) { caretToEnd(part); return; }
  const selection = getSelection();
  if (!selection) return;
  /** @type {[Node, number] | null} */
  let at = null;
  if (rtl ? x >= box.right : x <= box.left) { at = [part, 0]; part.scrollLeft = 0; } else {
    const doc = /** @type {any} */ (part.ownerDocument), mid = box.top + box.height / 2;
    const pos = doc.caretPositionFromPoint?.(x, mid), range = pos ? null : doc.caretRangeFromPoint?.(x, mid);
    const node = pos ? pos.offsetNode : range?.startContainer, offset = pos ? pos.offset : range?.startOffset;
    if (node && part.contains(node)) at = [node, offset];
  }
  if (!at) { caretToEnd(part); return; }
  const range = document.createRange();
  range.setStart(at[0], at[1]);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
};

/**
 * The value an editable part holds, several lines: every line break one "\n" (see the header).
 * @param {HTMLElement} part
 */
const readLines = (part) => {
  /** @type {string[]} */
  const lines = [];
  // The line being filled, or null between lines. '' is a line that has begun and is empty so far.
  /** @type {string | null} */
  let line = null;
  // A block (<div>) ends the line before it and the line inside it; an empty one has no height, so it adds none.
  const closeBlock = () => { if (line) lines.push(line); line = null; };
  /** @param {Node} node */
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.nodeValue ?? '').replace(/\r\n|\r/g, '\n');
      if (text === '') return;
      text.split('\n').forEach((piece, i) => {
        if (i > 0) { lines.push(line ?? ''); line = ''; }
        line = (line ?? '') + piece;
      });
      return;
    }
    if (node.nodeName === 'BR') {
      // A <br> ends its line. The last one in its parent adds nothing more: after text it is the browser's placeholder, and alone it is an empty line.
      lines.push(line ?? ''); line = null;
      return;
    }
    const block = node !== part && node.nodeName === 'DIV';
    if (block) closeBlock();
    node.childNodes.forEach(walk);
    if (block) closeBlock();
  };
  walk(part);
  if (/** @type {string | null} */ (line) !== null) lines.push(/** @type {string} */ (line));
  let out = lines.join('\n');
  // A text node that ends the part with "\n" holds one the browser added to show the last line.
  if (part.lastChild?.nodeType === Node.TEXT_NODE && out.endsWith('\n')) out = out.slice(0, -1);
  return out;
};

/** True when a single-line part holds exactly its value as one text node: nothing else, no element (a lone <br> is allowed in an empty part). @param {HTMLElement} part @param {string} value */
const oneLine = (part, value) => {
  const kids = part.childNodes;
  for (const n of kids) if (n.nodeType !== Node.TEXT_NODE && !(value === '' && kids.length === 1 && n.nodeName === 'BR')) return false;
  return part.textContent === value;
};

/** How many characters of the part the selection covers. @param {HTMLElement} part */
const selectedLength = (part) => {
  const selection = getSelection();
  return selection && part.contains(selection.anchorNode) && part.contains(selection.focusNode) ? selection.toString().length : 0;
};

export class UITextElement extends UIFormElement {
  /** @type {Record<string, import('../../core/element.js').PropDeclaration>} */
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    readonly: Boolean,
    placeholder: String,
    maxlength: { type: Number, default: Infinity },
    minlength: { type: Number, default: 0 },
  };
  static resets = [];
  /** @type {Record<string, import('../../core/element.js').PartDefinition>} */
  static parts = { text: { tag: 'span', at: 'end' } };
  /** The length messages (locale.js); the English is the browser's own wording. */
  /** @type {Record<string, import('../../core/locale.js').PhraseDeclaration>} */
  static phrases = {
    tooShort: 'Please lengthen this text to {min} characters or more (you are currently using {count} characters).',
    tooLong: 'Please shorten this text to {max} characters or less (you are currently using {count} characters).',
  };
  /** True in a subclass whose part holds several lines: Enter is then no business of the base. */
  static multiline = false;
  /** True in a subclass whose ends take affixes (ui-input, ui-number, ui-combobox): the element marks :state(affix-start) and
   * :state(affix-end), so its stylesheet lays an end out as a cell or as the corner's width (D85). */
  static ends = false;

  #composing = false;
  /** True when a change of the locale found the part focused: the text then shows the value's old form, and focusout rewrites it (L-237). */
  #stale = false;
  /** True once the value was written by anyone but the default: from then on the default no longer shows through. */
  #dirty = false;
  #syncing = false;
  /** True once the user edited the value: tooShort waits for that, as it does natively. */
  #edited = false;
  /** The value to compare at the next commit: as of the last focus or commit, or as of a page write with no user edit since. */
  #atFocus = '';
  /** True once the user edited since the part took focus, or since the last commit or reset: only then does a blur or Enter commit. */
  #userEdited = false;
  /** The root node whose labels this control follows. @type {Node | null} */
  #root = null;
  /** True while the part is named by labels. */
  #named = false;
  /** The attributes copied to the part from the element. @type {Set<string>} */
  #copied = new Set();
  /** True while the user's own edit (typing, paste, a composition) is being written: any other write is the page's. */
  #byUser = false;
  /** True when the page wrote the value while a composition was running: that write wins over what was composed. */
  #scripted = false;
  /** True from a refused edit to the end of its task's microtasks. */
  #refused = false;

  /** The part that is typed into. @returns {HTMLElement} */
  get textPart() { return /** @type {HTMLElement} */ (this.ensurePart('text')); }

  /** What the part shows for a value (the seam, above): the value itself here; a subclass may format it. @param {string} value @returns {string} */
  textFor(value) { return value; }

  /** The value a text in the part gives (the seam): the text itself here; a subclass may parse it, returning the text as it is when it reads no value. @param {string} text @returns {string} */
  valueFor(text) { return text; }

  /** True while the user may type: not disabled, not readonly. */
  get editable() { return !this.isDisabled && !(/** @type {any} */ (this).readonly); }

  /** Moves focus to the part, with the caret at the end. @param {FocusOptions} [options] */
  focus(options) {
    if (this.isDisabled) return;
    const part = this.textPart;
    const had = document.activeElement === part;
    part.focus(options);
    if (!had) caretToEnd(part);
  }

  /** Selects all the text. */
  select() {
    if (this.isDisabled) return;
    const part = this.textPart;
    part.focus();
    const selection = getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(part);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  get #multiline() { return /** @type {typeof UITextElement} */ (this.constructor).multiline; }

  /** What the part holds as a value: its text, on one line, or several lines with each break one "\n". */
  #read() { return this.#multiline ? readLines(this.textPart) : (this.textPart.textContent ?? '').replace(/[\r\n]/g, ''); }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    const self = /** @type {any} */ (this);
    const value = self.value;
    const anchor = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="text"]')) ?? undefined;
    if (self.required && value === '') return { flags: { valueMissing: true }, message: this.phrase('fillIn'), anchor };
    if (this.#edited && value.length > 0 && value.length < self.minlength) {
      return { flags: { tooShort: true }, message: this.phrase('tooShort', { min: self.minlength, count: value.length }), anchor };
    }
    if (value.length > self.maxlength) {
      return { flags: { tooLong: true }, message: this.phrase('tooLong', { max: self.maxlength, count: value.length }), anchor };
    }
    return null;
  }

  /** @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    if (name === 'value') {
      // A native input drops line breaks from a value written to it; a textarea keeps them, as "\n".
      if (typeof value === 'string' && /[\r\n]/.test(value)) {
        const fixed = this.#multiline ? value.replace(/\r\n|\r/g, '\n') : value.replace(/[\r\n]+/g, '');
        if (fixed !== value) { /** @type {any} */ (this).value = fixed; return; }
      }
      if (!this.#syncing) this.#dirty = true;
      if (this.#composing && !this.#byUser) this.#scripted = true;
      if (this.#byUser) this.#userEdited = true;
      else {
        // A page write is no edit of the user's: tooShort waits for the next one, and with no user edit yet it is what the next commit compares with.
        this.#edited = false;
        if (!this.#userEdited) this.#atFocus = /** @type {string} */ (value);
      }
    } else if (name === 'defaultValue' && !this.#dirty) {
      this.#syncing = true;
      try { /** @type {any} */ (this).value = value; } finally { this.#syncing = false; }
    }
    super.changed(name, value, before);
  }

  formResetCallback() {
    this.#syncing = true;
    try { /** @type {any} */ (this).value = /** @type {any} */ (this).defaultValue; } finally { this.#syncing = false; }
    this.#dirty = false;
    this.#edited = false;
    this.#userEdited = false;
    this.#atFocus = /** @type {any} */ (this).value;
    super.formResetCallback();
  }

  /** Writes the value into the part, unless it is already there or the user is composing. */
  #sync() {
    const part = this.textPart;
    if (this.#composing) return;
    const value = /** @type {any} */ (this).value;
    // A single-line part must hold its value as one text node and nothing else: a line break or an element that reached it (a drop, execCommand, a script) goes.
    // A part whose text already gives the value is left as it is (the identity seam: its text is the value), so what the user typed stays while it means the same.
    const shown = part.textContent ?? '';
    if (this.#multiline ? this.valueFor(this.#read()) === value : oneLine(part, shown) && this.valueFor(shown) === value) return;
    const text = this.textFor(value);
    part.textContent = text;
    part.removeAttribute('data-phantom');
    // A value that ends in a line break needs a closing <br>, or the empty last line would not show.
    if (this.#multiline && text.endsWith('\n')) part.append(document.createElement('br'));
    if (document.activeElement === part) caretToEnd(part);
  }

  /**
   * Shows the value's text again where the part holds another form of it (L-237, P11). The locale changed (`live`): rewritten whatever the part
   * holds, unless it has focus, then at focusout. Focusout otherwise: text that still means the value is rewritten to its own form (a typed "2.5"
   * under de becomes "2,5"). Fires nothing: the value is the same. Single-line parts of a subclass with a seam only; the identity seam has nothing to show.
   * @param {boolean} live
   */
  #reshow(live) {
    if (this.#multiline || this.#composing || this.textFor === UITextElement.prototype.textFor) return;
    const part = this.textPart, value = /** @type {any} */ (this).value;
    if (live && document.activeElement === part) { this.#stale = true; return; }
    const text = part.textContent ?? '', shown = this.textFor(value);
    const wait = this.#stale;
    this.#stale = false;
    if (text !== shown && part.childNodes.length <= 1 && (live || wait || this.valueFor(text) === value)) part.textContent = shown;
  }

  /** After a user edit: marks the field, and fires `change` unless the value is what it was. A page write alone commits nothing. */
  #commit() {
    if (!this.#userEdited) return;
    this.#userEdited = false;
    this.touch();
    const value = /** @type {any} */ (this).value;
    if (value === this.#atFocus) return;
    this.#atFocus = value;
    this.announce('change');
  }

  /**
   * Proposes a new value through the change path and writes it as the user's edit (so tooShort counts, the part follows, the form is told).
   * @param {string} value What the property will read.
   * @param {{ reason: import('../../core/change.js').ChangeReason, event?: Event, input?: InputEventInit, cancelable?: boolean, touch?: boolean, announce?: 'commit' | 'input' | 'none', edit?: boolean }} options
   * `touch` marks the field as a commit does. `edit: false` writes it as a page write does, so tooShort waits for the next user edit
   * (ui-number's step, as before the change path).
   * @returns {boolean} True if it changed.
   */
  proposeText(value, { reason, event, input, cancelable, touch = false, announce = 'commit', edit = true }) {
    const self = /** @type {any} */ (this);
    return this.proposeChange('value', value, {
      reason, event, input, cancelable, announce,
      write: (next) => {
        if (!edit) { self.value = next; this.#sync(); this.publish(); if (touch) this.touch(); return; }
        this.#edited = true;
        this.#byUser = true;
        try { self.value = next; } finally { this.#byUser = false; }
        this.#sync();
        this.publish();
        if (touch) this.touch();
      },
    });
  }

  /** An action: proposes the value, reason `imperative`. @param {string | number} value @returns {boolean} True if it changed. */
  setValue(value) {
    if (!this.editable) return false;
    const text = String(value ?? '');
    const next = this.#multiline ? text.replace(/\r\n|\r/g, '\n') : text.replace(/[\r\n]+/g, '');
    return this.proposeText(next, { reason: 'imperative', touch: true, input: next === '' ? { inputType: 'deleteContentBackward', data: null } : { inputType: 'insertReplacementText', data: next } });
  }

  /** An action: proposes the empty value. @returns {boolean} True if it changed. */
  clear() { return this.setValue(''); }

  /** What Enter does: commit, then submit the form the way a native text field would. A disabled field does nothing. */
  #enter() {
    if (this.isDisabled) return;
    this.#commit();
    const form = this.form;
    if (!form) return;
    const elements = [...form.elements];
    const submit = elements.find((el) => (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) && el.type === 'submit');
    if (submit) { /** @type {HTMLElement} */ (submit).click(); return; }
    const fields = elements.filter((el) => (el instanceof UITextElement && !(/** @type {typeof UITextElement} */ (el.constructor)).multiline)
      || (el instanceof HTMLInputElement && BLOCKING.includes(el.type)));
    if (fields.length <= 1) form.requestSubmit();
  }

  /** @param {number} room how many characters may still be added, with the selection replaced @param {string} text */
  #insert(room, text) {
    const cut = text.slice(0, Math.max(0, room));
    if (cut) document.execCommand('insertText', false, cut);
  }

  /** Copies the names and hints written on the element to the part, then names the part from the labels. */
  #copy() {
    const part = this.textPart;
    for (const name of MIRRORED) {
      const value = this.getAttribute(name);
      if (value !== null) { setAttr(part, name, value); this.#copied.add(name); } else if (this.#copied.delete(name)) setAttr(part, name, null);
    }
    this.#name();
  }

  /** The labels name the part, unless the element or the author's part carries a name of its own. */
  #name() {
    const part = this.textPart;
    const own = this.hasAttribute('aria-label') || this.hasAttribute('aria-labelledby');
    if (this.#named && own) {
      // The element's own name won: its aria-labelledby, if it has one, is already on the part.
      this.#named = false;
      if (!this.#copied.has('aria-labelledby')) setAttr(part, 'aria-labelledby', null);
    }
    if (own || (!this.#named && (part.hasAttribute('aria-labelledby') || part.hasAttribute('aria-label')))) return;
    // Not internals.labels: WebKit keeps the list it had when the control's id is renamed. A label's own `control` is right in all three.
    const labels = [.../** @type {Document | ShadowRoot | Element} */ (this.getRootNode()).querySelectorAll('label')].filter((l) => /** @type {HTMLLabelElement} */ (l).control === this);
    for (const l of labels) if (!l.id) l.id = `ui-label-${++labelCount}`;
    setAttr(part, 'aria-labelledby', labels.length ? labels.map((l) => l.id).join(' ') : null);
    this.#named = labels.length > 0;
  }

  /** Joins the registry of the root the element is in now (the document or a shadow root), leaving the one it was in. */
  #follow() {
    const root = this.getRootNode();
    if (root === this.#root) return;
    this.#unfollow();
    this.#root = root;
    watch(root, this, () => this.#name());
    this.#name();
  }

  #unfollow() {
    if (this.#root) unwatch(this.#root, this);
    this.#root = null;
  }

  /** A move inside one task is a disconnect and a connect with no teardown between: follow the labels of the root it landed in. */
  connectedCallback() {
    const set = this.#root !== null;
    super.connectedCallback();
    if (set) { this.#follow(); this.#name(); }
  }

  connectedMoveCallback() {
    if (this.#root !== null) { this.#follow(); this.#name(); }
  }

  setup() {
    super.setup();
    const self = /** @type {any} */ (this);
    const part = this.textPart;
    const roleOf = /** @type {typeof UITextElement} */ (this.constructor).parts.text?.attrs?.role;
    if (!part.hasAttribute('role') && roleOf) part.setAttribute('role', roleOf);
    if (part.getAttribute('role') === 'textbox' && !part.hasAttribute('aria-multiline')) part.setAttribute('aria-multiline', this.#multiline ? 'true' : 'false');
    this.publish();

    // The part, from the element's state: one effect, one thing each.
    this.effect(() => { setAttr(part, 'contenteditable', this.editable ? 'plaintext-only' : 'false'); });
    this.effect(() => tabStop(part, this.isDisabled));
    this.effect(() => { setAttr(part, 'aria-disabled', this.isDisabled ? 'true' : null); });
    this.effect(() => { setAttr(part, 'aria-readonly', self.readonly ? 'true' : null); });
    this.effect(() => { setAttr(part, 'aria-required', self.required ? 'true' : null); });
    this.effect(() => { setAttr(part, 'aria-invalid', this.drawsInvalid ? 'true' : null); });
    this.effect(() => { setAttr(part, 'data-placeholder', self.placeholder || null); });
    this.effect(() => { setAttr(part, 'aria-placeholder', part.getAttribute('role') === 'textbox' && self.placeholder ? self.placeholder : null); });
    this.effect(() => { this.state('empty', self.value === ''); });
    // Untracked: the seam may read the locale, and a change of it is #reshow's to apply (not while focused).
    this.effect(() => { void self.value; untracked(() => this.#sync()); });
    // A seam that follows the locale (ui-number's numbers, ui-date-picker's clock) shows the value again when the locale changes.
    if (this.textFor !== UITextElement.prototype.textFor) this.effect(() => { void this.locale.value; untracked(() => this.#reshow(true)); });

    // The names and hints written on the element reach the part, and follow later changes.
    this.observe(this, { attributes: true, attributeFilter: MIRRORED }, () => this.#copy());
    this.#copy();
    this.#follow();
    this.use(() => () => this.#unfollow());

    // Disabled: what is nested in the box is inert, as under a disabled fieldset. Only `inert` the kit wrote is taken off again.
    /** @type {Set<Element>} */
    const inerted = new Set();
    const apply = () => {
      for (const child of this.children) {
        if (child !== part && !child.hasAttribute('inert')) { child.setAttribute('inert', ''); inerted.add(child); }
      }
      for (const child of inerted) if (child.parentElement !== this) { child.removeAttribute('inert'); inerted.delete(child); }
    };
    this.effect(() => {
      if (!this.isDisabled) return;
      apply();
      return () => { for (const child of inerted) child.removeAttribute('inert'); inerted.clear(); };
    });
    this.observe(this, { childList: true, attributes: true, attributeFilter: ['inert'], subtree: true }, () => { if (this.isDisabled) apply(); });

    // Which ends hold an affix (static ends, D85): :state(affix-start) while an element child drawn before the text part is one, :state(affix-end)
    // after it. Not an affix: the text part, a hidden child, a popover (a list), the list, calendar and chips parts, and what draws no box.
    // Marked again when a child is added, removed, hidden or shown; the states make no mutation, so the observer never sees its own write.
    if (/** @type {typeof UITextElement} */ (this.constructor).ends) {
      const drawn = (/** @type {Element} */ el) => el !== part && !el.hasAttribute('hidden') && !el.hasAttribute('popover')
        && !NOT_AFFIX_PARTS.has(el.getAttribute('data-part') ?? '') && !UNDRAWN.has(el.localName);
      const mark = () => {
        const kids = [...this.children], at = kids.indexOf(part);
        this.state('affix-start', kids.slice(0, Math.max(at, 0)).some(drawn));
        this.state('affix-end', at >= 0 && kids.slice(at + 1).some(drawn));
      };
      this.observe(this, { childList: true, attributes: true, attributeFilter: ['hidden', 'popover', 'data-part'], subtree: true }, (records) => { if (records.some((r) => r.target === this || (r.type === 'attributes' && r.target.parentElement === this))) mark(); });
      mark();
    }

    this.listen(part, 'focusin', () => { this.#atFocus = self.value; this.#userEdited = false; });
    // A change from the element itself is a commit, whoever fired it (a step in ui-number): blur adds none. A nested control's bubbles past.
    this.listen(this, 'change', (/** @type {Event} */ event) => { if (event.target === this) { this.#atFocus = self.value; this.#userEdited = false; } });
    this.listen(part, 'focusout', () => { this.#commit(); this.#reshow(false); if (!this.#multiline) part.scrollLeft = 0; });
    this.listen(this, 'click', (/** @type {Event} */ event) => { if (event.target === this) this.focus(); });
    // A press on a single-line box itself (its empty ends, D86), or on an icon or a text affix written in it, puts the caret as a native
    // input's padding does: at the start before the text, at the end after it (caretFromPress, L-093). In capture, so it runs before a
    // subclass's own mousedown, whose focus() then finds the part focused and leaves the caret. Not a textarea, whose part fills its box.
    if (!this.#multiline) this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const target = /** @type {Element} */ (event.target);
      if (event.button !== 0 || this.isDisabled) return;
      if (target !== this) {
        // The child of the box the press is in (an icon's glyph is inside it): an affix, and not on anything that takes focus inside it.
        const child = [...this.children].find((c) => c.contains(target));
        const own = target.closest(PRESS_OWN);
        if (!child || child.hasAttribute('data-part') || !PRESS_AFFIX.has(child.localName) || (own && child.contains(own))) return;
      }
      event.preventDefault();
      this.focus();
      caretFromPress(part, event.clientX, event.clientY, this.matches(':dir(rtl)'));
    }, { capture: true });

    this.listen(part, 'input', (/** @type {InputEvent} */ event) => {
      event.stopPropagation();
      this.#scripted = false;
      // A textarea part the user erased can hold nothing but a phantom "\n" (Enter then Backspace in a part never typed in, or after text erased: Chromium and WebKit) or a lone <br> (Chromium, Firefox and WebKit). Both read "".
      // The browser puts the caret after it, on a second line, so the caret goes before it, where the first typed character belongs. The part's text is not written: a script write is not on the
      // browser's undo stack, and Undo would stop reaching what came before (L-179). The "\n" draws a line of its own, so the part's zero-width space line (text-field.css) must not add a second: data-phantom
      // "line" takes it away; where the stylesheet's white-space: normal on a phantom part holds (WebKit; Chromium keeps pre-wrap for a plaintext-only part) the "\n" collapses, and "collapsed" keeps it,
      // which also puts WebKit's caret at the start under rtl (before a "\n" it is drawn at the far left).
      if (this.#multiline && !event.isComposing && !this.#composing) {
        const lone = part.childNodes.length === 1 ? part.firstChild : null, phantom = lone?.nodeType === Node.TEXT_NODE && lone.nodeValue === '\n';
        if (phantom) {
          part.setAttribute('data-phantom', 'line');
          if (getComputedStyle(part).whiteSpace === 'normal') part.setAttribute('data-phantom', 'collapsed');
        } else part.removeAttribute('data-phantom');
        if (phantom || lone?.nodeName === 'BR') { const range = document.createRange(); range.setStart(part, 0); range.collapse(true); getSelection()?.removeAllRanges(); getSelection()?.addRange(range); }
      }
      const init = { inputType: event.inputType, data: event.data, isComposing: event.isComposing };
      const next = this.valueFor(this.#read());
      if (next === self.value) {
        // No new value (Firefox's last input after compositionend, or the rest of a multi-line paste): re-announced, with no beforechange.
        // Not after a refusal in this task: the browser's remaining inputs of that edit have nothing left to announce.
        if (this.#refused) { this.#sync(); return; }
        this.#edited = true;
        this.#sync();
        this.publish();
        this.announce('input', init);
        return;
      }
      // The browser already edited the part. A composition step cannot be refused; any other edit can, and the part goes back to the value.
      const done = this.proposeText(next, { reason: 'input-change', event, input: init, cancelable: !(event.isComposing || this.#composing), announce: 'input' });
      if (!done) {
        this.#sync();
        this.#refused = true;
        queueMicrotask(() => { this.#refused = false; });
      }
    });

    this.listen(part, 'beforeinput', (/** @type {InputEvent} */ event) => {
      // Where the stylesheet collapses the phantom "\n" (WebKit), the next edit would be shaped by it (a pasted "one\ntwo" became "onetwo\n", a space a no-break space, Enter then "x" two lines more). The part is emptied
      // before the browser applies the edit, so it is applied to an empty part as it was before the phantom was kept (L-180). Not for Undo (L-181): the browser restores what it erased, and emptying the part
      // first would leave nothing to restore. A Redo step is cleared like any edit: the step it replays was made on the emptied part (WebKit's one Redo is two steps: the phantom back, then the edit).
      if (this.#multiline && part.getAttribute('data-phantom') === 'collapsed' && event.inputType !== 'historyUndo') { part.removeAttribute('data-phantom'); part.textContent = ''; }
      if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
        // Enter reaches here only if the page left the keydown alone: a cancelled keydown makes no beforeinput.
        if (!this.#multiline) { if (event.isComposing) return; event.preventDefault(); this.#enter(); return; }
        if (self.maxlength - (this.#read().length - selectedLength(part)) < 1) event.preventDefault();
        return;
      }
      if (event.isComposing || event.inputType === 'insertCompositionText' || event.inputType !== 'insertText' || !event.data) return;
      const room = self.maxlength - (this.#read().length - selectedLength(part));
      if (event.data.length > room) { event.preventDefault(); this.#insert(room, event.data); }
    });

    // A press that would focus a disabled part (tabindex -1 allows it) is refused, as a native disabled input takes none.
    // It is on the part: a browser sends a disabled form control's mouse events to the target alone, not up through the element.
    this.listen(part, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.isDisabled) event.preventDefault(); });

    // Enter in an editable part is left to the browser: it sends a line break to beforeinput (above), and only if no page
    // listener cancelled the keydown. A part that is not editable sends none, so a readonly one answers after the keydown has been
    // through every listener, and only if it was not cancelled.
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || this.#multiline || this.isDisabled || this.editable) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      setTimeout(() => { if (!event.defaultPrevented) this.#enter(); });
    });

    this.listen(part, 'paste', (/** @type {ClipboardEvent} */ event) => {
      event.preventDefault();
      if (!this.editable) return;
      const plain = event.clipboardData?.getData('text/plain') ?? '';
      const text = this.#multiline ? plain.replace(/\r\n|\r/g, '\n') : plain.replace(/\r\n|[\r\n]/g, ' ');
      this.#insert(self.maxlength - (this.#read().length - selectedLength(part)), text);
    });

    this.listen(part, 'compositionstart', () => { this.#composing = true; this.#scripted = false; });
    // Chromium and WebKit fire the last `input` before compositionend, Firefox after it: so the part, not the value, is
    // what the user composed, unless the page wrote the value meanwhile (then the page's write wins and goes to the part).
    // The value it lands on (what was composed, or the page's write, cut to maxlength) is proposed once, with the compositionend event:
    // a composition step, so not cancelable, and announced by nothing here. Firefox's input after it announces it (the no-new-value
    // branch above); in Chromium and WebKit the composed text was announced by its own input, and a cut is announced by the next commit.
    this.listen(part, 'compositionend', (/** @type {CompositionEvent} */ event) => {
      this.#composing = false;
      const scripted = this.#scripted;
      this.#scripted = false;
      let next = scripted ? self.value : this.#read();
      if (next.length > self.maxlength) next = next.slice(0, self.maxlength);
      if (!scripted) next = this.valueFor(next);
      if (next !== self.value) this.proposeText(next, { reason: 'input-change', event, cancelable: false, announce: 'none' });
      this.#sync();
    });
  }
}
