// @ts-check
/**
 * <ui-number min="0" max="4" step="0.5" unit="×F" name="slope" value="2" aria-label="Slot slope"></ui-number>
 * A value box: a unit and a number, grown from UITextElement (read text-field/text-field.js for the value, the events, the
 * editing and the form). The element is the form control and the box; the part it creates,
 * <span data-part="text">, is typed into and carries the spinbutton role, the name, aria-valuenow, aria-valuemin
 * and aria-valuemax. Its keyboard hint (inputmode) is decimal, unless the author wrote their own on the element.
 * Something that is not a number inside min and max makes the element invalid (badInput, rangeUnderflow,
 * rangeOverflow), so the form will not submit it.
 * Arrow keys step it; Shift steps by ten, Alt by a fifth. Before a step is applied the element fires a
 * cancelable `step` event ({ direction, value }), so a host can take the step over (to snap it, say).
 * Its value changes only through the change path (see text-field/text-field.js): a step proposes `value` with reason `step-key` (an arrow key) or
 * `imperative` (stepBy(), increment(), decrement(), setValue(), clear(): the actions an agent calls). `beforechange` comes after `step`;
 * refusing it changes nothing and fires no `input` or `change`, and refusing `step` fires no `beforechange`.
 * A step is written as a page write is, not as a user edit: it never makes `minlength` report too short, and it clears a tooShort that
 * typing made. A step that is applied fires `input` and then `change`, as a native number input does: a step is a commit, so
 * a change a user typed before it is committed with it and blur then fires none. A typed edit alone commits at blur or Enter.
 * A step that would not change the value (at min or max) still fires `step`, so a host can take it over, but no `input` or `change`.
 * A value that is only white space counts as empty (required), and the form gets the text trimmed.
 * The element creates the unit (data-part="unit") before everything else. Geometry: a composite input whose ends are cells (D85): the unit
 * or an author's icon in the start cell, an end with nothing the corner's width.
 * The stylesheet reads the element's states (:state(disabled), :state(user-invalid), :state(empty), :state(affix-start)); this class
 * moves the focus to the text on a press elsewhere in the box, the caret at the start before the text (the unit too) and at the end after it.
 */
import { UITextElement, caretFromPress } from '../text-field/text-field.js';
import { localeAt, langOf } from '../../core/locale.js';

const round = (/** @type {number} */ n) => Math.round(n * 1000) / 1000;
const finite = (/** @type {number} */ n) => (Number.isFinite(n) ? String(n) : null);
/** Bidi marks, which Intl puts round a sign in some languages and a person's keyboard never types. */
const BIDI = /[\u200e\u200f\u061c]/g;
/** The canonical decimal text: the only form a script or an agent writes, and the only one textFor changes. */
const CANONICAL = /^-?(\d+\.?\d*|\.\d+)$/;
/** @type {Map<string, { minus: string, decimal: string } | null>} */
const signs = new Map();
/** The language's minus and decimal signs in Latin digits, without grouping, read from Intl and never formatted by it (so nothing is rounded). @param {string} lang */
const signsOf = (lang) => {
  if (!signs.has(lang)) {
    let found = null;
    try {
      const parts = new Intl.NumberFormat(lang, { numberingSystem: 'latn', useGrouping: false }).formatToParts(-1.5);
      const of = (/** @type {string} */ type) => (parts.find((p) => p.type === type)?.value ?? '').replace(BIDI, '');
      found = { minus: of('minusSign') || '-', decimal: of('decimal') || '.' };
    } catch { /* an unknown language: its numbers are plain */ }
    signs.set(lang, found);
  }
  return signs.get(lang) ?? null;
};
/** A press on one of these keeps its own behaviour: the box does not take the focus from it. */
const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable], ui-button, ui-switch, ui-checkbox';

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UINumber extends UITextElement {
  static props = {
    min: { type: Number, default: -Infinity },
    max: { type: Number, default: Infinity },
    step: { type: Number, default: 1 },
    unit: String,
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. */
  static agent = Object.freeze({ component: 'number-input', key: 'value', state: Object.freeze(['min', 'max', 'step', 'required']), actions: Object.freeze(['setValue', 'increment', 'decrement', 'clear']) });
  /** Its ends take affixes: the base marks :state(affix-start) and :state(affix-end) (../text-field/text-field.js, D85). */
  static ends = true;
  static phrases = { numberBad: 'Please enter a number.', numberUnder: 'Please enter {min} or more.', numberOver: 'Please enter {max} or less.' };
  static parts = {
    unit: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } },
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'spinbutton' } },
  };

  /** Holds a number inside min and max. @param {number} n */
  clamp(n) { const self = /** @type {any} */ (this); return Math.min(self.max, Math.max(self.min, round(n))); }

  /** The separators of the language in force when the locale asks for locale numbers (ui-locale numbers, D130), else null: the text is the value. */
  #signs() {
    let locale;
    try { locale = this.locale.value; } catch { locale = localeAt(this); } // not connected yet: a one-time read
    return locale.numbers === 'locale' ? signsOf(langOf(this)) : null;
  }

  /** The seam (text-field.js): canonical decimal text shows with the language's minus and decimal sign; any other text shows as it is. @param {string} value */
  textFor(value) {
    const forms = this.#signs();
    if (!forms) return value;
    const [, lead, core, trail] = /** @type {RegExpExecArray} */ (/^(\s*)([^]*?)(\s*)$/.exec(value));
    return CANONICAL.test(core) ? lead + core.replace(/^-/, forms.minus).replace('.', forms.decimal) + trail : value;
  }

  /** The seam: a text in the language's form, or in canonical form, gives canonical text; a text that reads as no number (a group sign, a letter) is the value as it is, so it is badInput. @param {string} text */
  valueFor(text) {
    const forms = this.#signs();
    if (!forms) return text;
    const [, lead, core, trail] = /** @type {RegExpExecArray} */ (/^(\s*)([^]*?)(\s*)$/.exec(text));
    let read = core.replace(BIDI, '');
    if (read.startsWith(forms.minus)) read = `-${read.slice(forms.minus.length)}`;
    // Only a decimal comma is swapped: a "," under en is a group sign and is not read.
    if (forms.decimal !== '.') read = read.replace(forms.decimal, '.');
    return CANONICAL.test(read) ? lead + read + trail : text;
  }

  formValue() { return /** @type {any} */ (this).value.trim(); }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    const found = super.problem();
    if (found) return found;
    const self = /** @type {any} */ (this), text = self.value.trim();
    const anchor = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="text"]')) ?? undefined;
    if (text === '') return self.required ? { flags: { valueMissing: true }, message: this.phrase('fillIn'), anchor } : null;
    const n = Number(text);
    if (!Number.isFinite(n)) return { flags: { badInput: true }, message: this.phrase('numberBad'), anchor };
    if (n < self.min) return { flags: { rangeUnderflow: true }, message: this.phrase('numberUnder', { min: this.textFor(String(self.min)) }), anchor };
    if (n > self.max) return { flags: { rangeOverflow: true }, message: this.phrase('numberOver', { max: this.textFor(String(self.max)) }), anchor };
    return null;
  }

  /**
   * Steps the value: `step` first (cancel it to take the step over), then the change path, key `value`.
   * A keyboard step passes its event (reason `step-key`); a call with none is an action (reason `imperative`).
   * @param {1 | -1} direction @param {number} [factor] @param {Event} [event] @returns {boolean} True if the value changed.
   */
  stepBy(direction, factor = 1, event) {
    const self = /** @type {any} */ (this);
    if (!this.editable) return false;
    const from = Number(self.value);
    const value = this.clamp((Number.isFinite(from) ? from : 0) + direction * self.step * factor);
    if (!this.emit('step', { direction, value })) return false;
    // A step that changes nothing (at a limit) is no edit: it fires neither input nor change, and a typed edit before it still commits at blur.
    // Written as a page write is: a step is no user edit for minlength, so it never makes the box too short and clears what typing made.
    return this.proposeText(String(value), { reason: event ? 'step-key' : 'imperative', event, input: { inputType: 'insertReplacementText', data: String(value) }, touch: true, edit: false });
  }

  /** An action: one step up. @returns {boolean} True if the value changed. */
  increment() { return this.stepBy(1); }

  /** An action: one step down. @returns {boolean} True if the value changed. */
  decrement() { return this.stepBy(-1); }

  connected() {
    const self = /** @type {any} */ (this), part = this.textPart;
    this.effect(() => {
      const text = self.unit;
      const unit = text ? this.ensurePart('unit') : /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="unit"]'));
      if (text && unit) { unit.textContent = text; unit.hidden = false; }
      else if (unit?.hasAttribute('data-created')) /** @type {HTMLElement} */ (unit).hidden = true;
    });
    this.effect(() => {
      const text = String(self.value).trim();
      put(part, 'aria-valuenow', text === '' || !Number.isFinite(Number(text)) ? null : text);
    });
    // What is shown, when it is not the value: a screen reader says "2,5" where aria-valuenow keeps 2.5.
    this.effect(() => {
      const text = String(self.value).trim(), shown = text !== '' && Number.isFinite(Number(text)) ? this.textFor(text) : text;
      put(part, 'aria-valuetext', shown !== text ? shown : null);
    });
    this.effect(() => { put(part, 'aria-valuemin', finite(self.min)); });
    this.effect(() => { put(part, 'aria-valuemax', finite(self.max)); });
    // The keyboard hint is decimal unless the author wrote their own on the element, which the base copies.
    const hint = () => { if (!this.hasAttribute('inputmode')) put(part, 'inputmode', 'decimal'); };
    this.effect(hint);
    this.observe(this, { attributes: true, attributeFilter: ['inputmode'] }, hint);
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.target !== part || e.isComposing || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      this.stepBy(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : e.altKey ? 0.2 : 1, e);
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const own = /** @type {Element} */ (event.target).closest(INTERACTIVE);
      if (own && own !== this && this.contains(own)) return;
      event.preventDefault();
      this.focus();
      // The unit is before the text: a press on it puts the caret at the start, as a press in an empty start does (caretFromPress, L-093).
      caretFromPress(this.textPart, event.clientX, event.clientY, this.matches(':dir(rtl)'));
    });
  }
}
