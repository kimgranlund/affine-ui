// @ts-check
/**
 * <ui-input name="email" type="email" placeholder="Work email" required>
 *   <ui-icon name="envelope-simple"></ui-icon>
 * </ui-input>
 * A single-line text control, grown from UITextElement (read text-field/text-field.js for the value, the events, the
 * validity and the editing). The element is the form control and the box; the part it creates,
 * <span data-part="text">, is typed into and carries the textbox role and the name.
 * What is written before the text sits at the start of the box: an icon, or a text affix (<span>http://</span>).
 * The text part is created at the end, so to put anything after the text (a <span> affix, a <kbd> key hint, a
 * nested <ui-button size="sm"> or <ui-switch size="sm">) the author writes the part where it goes: <span data-part="text"></span>.
 * Its ends are cells, as a button's (D85): an affix fills a cell, an end with nothing is the corner's width; the text part has no padding.
 * `type` is text, email, url, tel or search. It sets the keyboard hint (inputmode) and spell checking the way
 * a native input does, unless the author wrote their own on the element; email and url also check the value.
 * `pattern` is a regular expression the whole value must match. There is no password type: use a native input.
 * The stylesheet reads the element's states (:state(disabled), :state(user-invalid), :state(empty)); this class
 * moves the focus to the text on a press elsewhere in the box.
 */
import { UITextElement } from '../text-field/text-field.js';

const TYPES = ['text', 'email', 'url', 'tel', 'search'];
/** The keyboard hint each type asks for, as a native input does. */
const MODES = { email: 'email', url: 'url', tel: 'tel', search: 'search' };
/** HTML's valid e-mail address rule. */
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
/** A press on one of these keeps its own behaviour: the box does not take the focus from it. */
const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable], ui-button, ui-switch, ui-checkbox';

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

export class UIInput extends UITextElement {
  static props = {
    type: { type: String, values: TYPES, default: 'text' },
    pattern: String,
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. */
  static agent = Object.freeze({ component: 'input', key: 'value', state: Object.freeze(['placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']) });
  /** Its ends take affixes: the base marks :state(affix-start) and :state(affix-end) (../text-field/text-field.js, D85). */
  static ends = true;
  static parts = { text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'textbox' } } };
  static phrases = { emailMismatch: 'Please enter an email address.', urlMismatch: 'Please enter a URL.', patternMismatch: 'Please match the requested format.' };

  /** The attributes this element wrote on the text part (not the author's own there). @type {Set<string>} */
  #wrote = new Set();

  /**
   * Writes the default the type asks for on the part, where the author wrote none: not on the element (the base
   * copies that) and not on a part the author wrote with its own.
   * @param {string} name @param {string | null} want
   */
  #default(name, want) {
    const part = this.textPart;
    if (this.hasAttribute(name)) { this.#wrote.delete(name); return; }
    if (part.hasAttribute(name) && !this.#wrote.has(name)) return;
    put(part, name, want);
    if (want === null) this.#wrote.delete(name); else this.#wrote.add(name);
  }

  /** The value the form submits: an email or a URL without the spaces around it, as a native input does. */
  formValue() {
    const value = /** @type {any} */ (this).value, type = /** @type {any} */ (this).type;
    return type === 'email' || type === 'url' ? value.trim() : value;
  }

  problem() {
    const found = super.problem();
    if (found) return found;
    const self = /** @type {any} */ (this);
    const value = self.value, anchor = this.querySelector(':scope > [data-part="text"]') ?? undefined;
    if (value === '') return null;
    if (self.type === 'email' && !EMAIL.test(value.trim())) return { flags: { typeMismatch: true }, message: this.phrase('emailMismatch'), anchor };
    if (self.type === 'url' && !URL.canParse(value.trim())) return { flags: { typeMismatch: true }, message: this.phrase('urlMismatch'), anchor };
    if (self.pattern) {
      let match = true;
      try { match = new RegExp(`^(?:${self.pattern})$`, 'v').test(value); } catch { /* a pattern that does not compile matches everything, as natively */ }
      if (!match) return { flags: { patternMismatch: true }, message: this.phrase('patternMismatch'), anchor };
    }
    return null;
  }

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => this.#default('inputmode', /** @type {Record<string, string>} */ (MODES)[self.type] ?? null));
    this.effect(() => this.#default('spellcheck', self.type === 'text' || self.type === 'search' ? null : 'false'));
    // An author's inputmode or spellcheck on the element wins (the base copies it); when it goes, the type's default returns.
    this.use((root) => {
      const observer = new MutationObserver(() => {
        this.#default('inputmode', /** @type {Record<string, string>} */ (MODES)[self.type] ?? null);
        this.#default('spellcheck', self.type === 'text' || self.type === 'search' ? null : 'false');
      });
      observer.observe(root, { attributes: true, attributeFilter: ['inputmode', 'spellcheck'] });
      return () => observer.disconnect();
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const own = /** @type {Element} */ (event.target).closest(INTERACTIVE);
      if (own && own !== this && this.contains(own)) return;
      event.preventDefault();
      this.focus();
    });
  }
}
