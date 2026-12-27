// @ts-check
/**
 * <ui-otp name="code" length="6" aria-label="Verification code" inputmode="numeric"></ui-otp>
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
 * the one character in every empty slot. Any character may be typed: set inputmode (numeric) and autocapitalize on the element, which are
 * copied to the part; no pattern is checked.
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

export class UIOtp extends UITextElement {
  static phrases = { otpShort: 'Please enter all {slots} characters (you have entered {count}).' };
  static props = { length: { type: Number, default: 6 } };
  static parts = {
    cells: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } },
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'textbox' } },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. */
  static agent = Object.freeze({ component: 'otp', key: 'value', state: Object.freeze(['length', 'placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']) });

  #caret = signal(-1);
  #focused = signal(false);

  /** The number of slots: a whole number from 1, else 6. */
  get slots() { const n = /** @type {any} */ (this).length; return Number.isInteger(n) && n >= 1 ? n : 6; }

  /** Typing and paste stop at the length. */
  get maxlength() { return this.slots; }
  set maxlength(_value) { /* it is `length` */ }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    const found = super.problem();
    if (found) return found;
    const value = /** @type {any} */ (this).value;
    if (value.length > 0 && value.length < this.slots) {
      return { flags: { tooShort: true }, message: this.phrase('otpShort', { slots: this.slots, count: value.length }), anchor: this.querySelector(':scope > [data-part="text"]') ?? undefined };
    }
    return null;
  }

  connected() {
    const self = /** @type {any} */ (this);
    const part = this.textPart;
    const box = /** @type {HTMLElement} */ (this.ensurePart('cells'));
    this.effect(() => { this.state('complete', self.value.length >= this.slots); });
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
      const value = /** @type {string} */ (self.value), holder = /** @type {string} */ (self.placeholder), n = this.slots;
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
      const text = (event.clipboardData?.getData('text/plain') ?? '').replace(/\s+/g, '');
      const s = getSelection(), selected = s && s.anchorNode && part.contains(s.anchorNode) ? s.toString().length : 0;
      const cut = text.slice(0, Math.max(0, this.slots - (self.value.length - selected)));
      if (cut) document.execCommand('insertText', false, cut);
    }, { capture: true });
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
      if ([...event.key].length !== 1 || at >= text.length) return;
      s.setBaseAndExtent(node, at, node, at + 1);
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.target === part) return;
      event.preventDefault();
      this.focus();
    });
  }
}
