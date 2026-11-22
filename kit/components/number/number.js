// @ts-check
/**
 * <ui-number min="0" max="4" step="0.5" unit="×F"><input data-part="input" name="slope" value="2" aria-label="Slot slope"></ui-number>
 * A value box: a unit and a number, around a native text input the author writes. The input carries the name
 * and the value; this class gives it the spinbutton role, keeps aria-valuenow, min and max in step, and marks
 * it invalid (setCustomValidity) while it holds something that is not a number inside min and max.
 * Arrow keys step it; Shift steps by ten, Alt by a fifth. Before a step is applied the element fires a
 * cancelable `step` event ({ direction, value }), so a host can take the step over (to snap it, say).
 * The element creates the unit (data-part="unit") before the input. Geometry: a composite input, the unit two
 * margins from the edge.
 */
import { UIElement, define } from '../../core/index.js';
import { commit, inputOf } from '../shared.js';

const round = (/** @type {number} */ n) => Math.round(n * 1000) / 1000;
const finite = (/** @type {number} */ n) => (Number.isFinite(n) ? String(n) : null);
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UINumber extends UIElement {
  static props = {
    min: { type: Number, default: -Infinity },
    max: { type: Number, default: Infinity },
    step: { type: Number, default: 1 },
    unit: String,
  };
  static parts = { unit: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  /** The author's input. @returns {HTMLInputElement | null} */
  get input() { return inputOf(this); }
  /** Focus goes to the native control: the box itself is not focusable. @param {FocusOptions} [options] */
  focus(options) { this.input?.focus(options); }

  /** The input's value. Writing it here also updates what assistive technology hears. */
  get value() { return this.input?.value ?? ''; }
  set value(value) { const input = this.input; if (input) { input.value = String(value); this.update(); } }

  /** Holds a number inside min and max. @param {number} n */
  clamp(n) { const self = /** @type {any} */ (this); return Math.min(self.max, Math.max(self.min, round(n))); }

  /** Why the value is not valid, as a message, or '' when it is. */
  problem() {
    const self = /** @type {any} */ (this), text = this.value;
    if (text === '') return '';
    const n = Number(text);
    if (Number.isNaN(n)) return 'Please enter a number.';
    if (n < self.min) return `Please enter ${self.min} or more.`;
    if (n > self.max) return `Please enter ${self.max} or less.`;
    return '';
  }

  /** Brings the input's role, ARIA values and validity in step with its value and this element's limits. */
  update() {
    const self = /** @type {any} */ (this), input = this.input;
    if (!input) return;
    if (!input.hasAttribute('role')) input.setAttribute('role', 'spinbutton');
    if (!input.hasAttribute('inputmode')) input.setAttribute('inputmode', 'decimal');
    if (!input.hasAttribute('autocomplete')) input.setAttribute('autocomplete', 'off');
    const text = input.value;
    put(input, 'aria-valuenow', text === '' || Number.isNaN(Number(text)) ? null : text);
    put(input, 'aria-valuemin', finite(self.min));
    put(input, 'aria-valuemax', finite(self.max));
    input.setCustomValidity(this.problem());
  }

  /** Steps the value. @param {1 | -1} direction @param {number} [factor] */
  stepBy(direction, factor = 1) {
    const self = /** @type {any} */ (this), input = this.input;
    if (!input || input.disabled || input.readOnly) return;
    const from = Number(input.value);
    const value = this.clamp((Number.isNaN(from) ? 0 : from) + direction * self.step * factor);
    if (!this.emit('step', { direction, value })) return;
    input.value = String(value);
    this.update();
    commit(input);
  }

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const text = self.unit;
      const part = text ? this.ensurePart('unit') : this.querySelector(':scope > [data-part="unit"]');
      if (text && part) { part.textContent = text; part.hidden = false; }
      else if (part?.hasAttribute('data-created')) /** @type {HTMLElement} */ (part).hidden = true;
    });
    this.effect(() => { self.min; self.max; this.update(); });
    this.listen(this, 'input', () => this.update());
    this.listen(this.ownerDocument, 'reset', () => queueMicrotask(() => this.update()), { capture: true });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.target !== this.input || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      this.stepBy(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : e.altKey ? 0.2 : 1);
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const input = this.input;
      if (!input || input.disabled || event.target === input) return;
      event.preventDefault();
      input.focus();
    });
  }
}
define('ui-number', UINumber);
