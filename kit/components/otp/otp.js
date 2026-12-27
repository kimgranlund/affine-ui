// @ts-check
/**
 * <ui-otp name="code" length="6" aria-label="Verification code" digits></ui-otp>
 * A one-time code: `length` slots, each one control wide and tall, filled as the person types. Grown from UITextElement (read
 * text-field/text-field.js for the value, the editing, the events and the validity): the element is the form control, and its created text part
 * is the one real textbox. The slots are drawn behind it: a created aria-hidden part, <span data-part="cells">, holding `length`
 * <span data-part="cell"> (made by this element inside it, not part of the text, so the base's one-text-node rule never sees them), each showing the
 * character at its place. The text part lies over them, its text transparent and its caret visible, set in a monospace face with
 * its letter spacing and indent chosen so that character i sits in slot i and the caret sits between slots (otp.css). So the
 * caret, the selection, paste, undo, IME and the keys are the browser's own; nothing here moves a character.
 *
 * Paste: every white space is dropped before the text is cut to `length` ("123 456" into six slots is 123456; a line break is not a character of the code).
 * Props. length (default 6, whole numbers from 1; anything else reads as 6). maxlength is `length`: typing and paste stop there, and it cannot be
 * set (the property ignores a write; the attribute is not read). minlength, placeholder, required, readonly, disabled, name,
 * value and defaultValue are the base's. The placeholder shows in the empty slots: its character at the slot's place, or
 * the one character in every empty slot. Any character may be typed: set inputmode and autocapitalize on the element, which are
 * copied to the part; no pattern is checked, unless `digits` is on.
 * digits (off by default): the code holds 0 to 9 only. A typed character that is no digit does nothing (no input, and the slot at the caret keeps its own); a paste or a
 * drop keeps its digits ("123-456" is 123456); a composition is left to run and its digits are kept at its end; setValue() keeps the digits of what it is given, and so does every
 * write of the value (the property, the value attribute, a restore), so `value` never reads anything else. Digits of another script (full-width, Arabic-Indic) are no digits here.
 * The part gets inputmode="numeric" unless the element has an inputmode of its own.
 * Auto-advance: a character typed with the caret before a filled slot replaces that slot's character, and the caret moves on to the next slot, as
 * a row of one-character boxes does; at the end it is added, until `length`. No auto-submit.
 * Direction follows the page's (:dir()): right to left, the first slot is the rightmost, the text over the slots is mirrored to match (otp.css),
 * and Left and Right are mirrored with it, so Left moves on to the next slot.
 * Validity: valueMissing when required and empty; tooShort when the value has some but fewer than `length` characters (at once, not only after an edit);
 * tooLong when a script wrote more.
 * States: disabled, invalid, user-invalid, empty (the base's), and `complete`: the value has `length` characters.
 * Marks on the slots: data-filled, and data-active on the slot the caret is in (or the last slot when the caret is at the end of a full value),
 * only while the text has focus.
 * Limit: the slots line up for characters of the font's digit width (one `ch`). A glyph of another width (a wide character, an Arabic letter)
 * shifts the characters after it off their slots, since one text node cannot give every character its own cell.
 * Events: input on each edit and change at the commit, from the change path, key `value` (reasons as ui-input's).
 */
import { UITextElement } from '../text-field/text-field.js';
import { signal } from '../../core/signals.js';

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

/** What `digits` keeps of a text. @param {string} text */
const digitsOf = (text) => text.replace(/[^0-9]+/g, '');

export class UIOtp extends UITextElement {
  static phrases = { otpShort: 'Please enter all {slots} characters (you have entered {count}).' };
  static props = { length: { type: Number, default: 6 }, digits: Boolean };
  static parts = {
    cells: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } },
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'textbox' } },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. */
  static agent = Object.freeze({ component: 'otp', key: 'value', state: Object.freeze(['length', 'placeholder', 'required', 'digits']), actions: Object.freeze(['setValue', 'clear']) });

  #caret = signal(-1);
  #focused = signal(false);

  /** The number of slots: a whole number from 1, else 6. */
  get slots() { const n = this.length; return Number.isInteger(n) && n >= 1 ? n : 6; }

  /** Typing and paste stop at the length. */
  get maxlength() { return this.slots; }
  set maxlength(_value) { /* it is `length` */ }

  /** With `digits`, whoever writes the value, its digits are kept. @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    if (this.digits) {
      if (name === 'value' && typeof value === 'string' && digitsOf(value) !== value) { this.value = digitsOf(value); return; }
      if (name === 'digits') {
        // Turned on: the default shows through again, now filtered, where nobody has written the value; else what was written is filtered.
        super.changed('defaultValue', digitsOf(this.defaultValue), this.defaultValue);
        if (digitsOf(this.value) !== this.value) this.value = digitsOf(this.value);
      }
    }
    super.changed(name, value, before);
  }

  /** Every edit of the person's is proposed by its digits (a drop and a composition reach the part before they can be refused). @param {string} value @param {Parameters<UITextElement['proposeText']>[1]} options */
  proposeText(value, options) { return super.proposeText(this.digits ? digitsOf(value) : value, options); }

  /** @param {string | number} value @returns {boolean} */
  setValue(value) { const text = String(value ?? ''); return super.setValue(this.digits ? digitsOf(text) : text); }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    const found = super.problem();
    if (found) return found;
    const value = this.value;
    if (value.length > 0 && value.length < this.slots) {
      return { flags: { tooShort: true }, message: this.phrase('otpShort', { slots: this.slots, count: value.length }), anchor: this.querySelector(':scope > [data-part="text"]') ?? undefined };
    }
    return null;
  }

  connected() {
    const part = this.textPart;
    const box = /** @type {HTMLElement} */ (this.ensurePart('cells'));
    this.effect(() => { this.state('complete', this.value.length >= this.slots); });
    // length changes the validity: publish() re-reads problem().
    this.effect(() => { void this.slots; this.publish(); });

    // The slots: `length` of them, each showing its character, the placeholder in an empty one, and the caret's.
    this.effect(() => {
      const n = this.slots;
      while (box.children.length < n) { const c = document.createElement('span'); c.setAttribute('data-part', 'cell'); box.append(c); }
      while (box.children.length > n) /** @type {Element} */ (box.lastElementChild).remove();
      const share = String(1 / n);
      if (this.style.getPropertyValue('--pn') !== share) this.style.setProperty('--pn', share);
    });
    this.effect(() => {
      const value = /** @type {string} */ (this.value), holder = /** @type {string} */ (this.placeholder), n = this.slots;
      const caret = this.#focused.value ? this.#caret.value : -1;
      const active = caret < 0 ? -1 : Math.min(caret, n - 1);
      [...box.children].forEach((c, i) => {
        const ch = value.charAt(i);
        if (c.textContent !== ch) c.textContent = ch;
        put(c, 'data-filled', ch ? '' : null);
        put(c, 'data-placeholder', ch ? null : holder.length === 1 ? holder : holder.charAt(i) || null);
        put(c, 'data-active', i === active ? '' : null);
      });
    });

    // The caret's slot, from the selection while the text has focus.
    const caret = () => {
      const s = getSelection();
      if (!s || !s.anchorNode || !part.contains(s.anchorNode)) return;
      this.#caret.value = s.anchorNode === part ? Math.min(s.anchorOffset ? (part.textContent ?? '').length : 0, this.slots) : s.anchorOffset;
    };
    this.listen(part, 'focus', () => { this.#focused.value = true; caret(); });
    this.listen(part, 'blur', () => { this.#focused.value = false; });
    this.listen(document, 'selectionchange', () => { if (document.activeElement === part) caret(); });
    this.listen(part, 'input', () => caret());
    this.listen(part, 'keyup', () => caret());
    this.listen(part, 'mouseup', () => caret());
    this.listen(part, 'mousedown', () => queueMicrotask(caret));
    // A paste drops every white space (a code is copied as "123 456" or over two lines) before it is cut to `length`. It is taken before the base's
    // own paste listener on the part (capture, on the element) and inserted the way the base inserts, so beforechange, input and undo are the base's.
    this.listen(this, 'paste', (/** @type {ClipboardEvent} */ event) => {
      if (event.target !== part) return;
      event.stopPropagation();
      event.preventDefault();
      if (!this.editable) return;
      const text = (event.clipboardData?.getData('text/plain') ?? '').replace(this.digits ? /[^0-9]+/g : /\s+/g, '');
      const s = getSelection(), selected = s && s.anchorNode && part.contains(s.anchorNode) ? s.toString().length : 0;
      const cut = text.slice(0, Math.max(0, this.slots - (this.value.length - selected)));
      if (cut) document.execCommand('insertText', false, cut);
    }, { capture: true });
    // digits: typed text with another character in it is refused before the browser writes it, and its digits, if any, go in alone (a keyboard may send several at once). In
    // capture, and stopped, so the base's length check never cuts the refused text.
    this.listen(this, 'beforeinput', (/** @type {InputEvent} */ event) => {
      if (!this.digits || event.target !== part || event.inputType !== 'insertText' || event.isComposing || !event.data || digitsOf(event.data) === event.data) return;
      event.stopPropagation();
      event.preventDefault();
      const text = digitsOf(event.data);
      if (text) document.execCommand('insertText', false, text);
    }, { capture: true });
    // The number keyboard, unless the element names another; the base copies the element's own to the part, and takes it off with it.
    let mode = false;
    const keyboard = () => {
      const want = !!this.digits && !this.hasAttribute('inputmode');
      if (want && !part.hasAttribute('inputmode')) { part.setAttribute('inputmode', 'numeric'); mode = true; }
      else if (!want && mode) { mode = false; if (!this.hasAttribute('inputmode')) part.removeAttribute('inputmode'); }
    };
    this.effect(keyboard);
    this.observe(this, { attributes: true, attributeFilter: ['inputmode'] }, keyboard);
    // Auto-advance, as a row of one-character boxes does: a character typed in a filled slot replaces that slot's character, and the caret moves on
    // to the next slot. The keydown selects the character after the caret, so the browser's own insertion replaces it (undo, beforechange and
    // input are the base's; the base's length check sees a selection and lets it in). A caret at the end, a selection, a key with Ctrl, Alt or
    // Meta, and a composition are left to the browser.
    // Right to left, the text is mirrored (otp.css), so Left and Right are mirrored here: Left moves on to the next slot, as it looks.
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || !this.editable) return;
      const s = getSelection(), node = part.firstChild;
      if (!s) return;
      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && this.matches(':dir(rtl)')) {
        event.preventDefault();
        s.modify(event.shiftKey ? 'extend' : 'move', event.key === 'ArrowLeft' ? 'forward' : 'backward', 'character');
        caret();
        return;
      }
      if (!s.isCollapsed || !node || node.nodeType !== Node.TEXT_NODE || s.anchorNode !== node) return;
      const at = s.anchorOffset, text = node.textContent ?? '';
      if ([...event.key].length !== 1 || at >= text.length || (this.digits && !digitsOf(event.key))) return;
      s.setBaseAndExtent(node, at, node, at + 1);
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.target === part) return;
      event.preventDefault();
      this.focus();
    });
  }
}
