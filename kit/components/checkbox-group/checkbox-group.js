// @ts-check
/**
 * <ui-checkbox-group name="toppings" value="basil dill" min="1" max="3" aria-label="Toppings">
 *   <ui-checkbox value="basil">Basil</ui-checkbox> <ui-checkbox value="dill">Dill</ui-checkbox> … </ui-checkbox-group>
 * Several choices as one value: the group holds the array of checked values, `values`, and the form gets one entry per value under
 * its `name`. The boxes are the author's ui-checkbox elements, at any depth; the group sets each one's `checked` from its value,
 * and a box inside it should have no `name` of its own (it would be submitted twice).
 *
 * `values` changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `values`, a frozen array in box order:
 *   a box's click, or Space on it    the box's own beforechange is taken over: it is cancelled and not heard past the group, and the
 *                                    group proposes the new list with reason `item-press` and the box's event; input and change fire
 *                                    on the group, not on the box. A refusal leaves the list and the box as they were;
 *   setValues(list)                  the action a script or an agent calls: reason `imperative`, no event. It leaves out disabled and
 *                                    unknown boxes. A script's `box.setChecked()` is taken over the same way, with its reason;
 *   (a box's `setChecked()` by a script or an agent goes through: the group takes the list, then the box writes its own `checked`, and its
 *   input and change stop at the group.)
 *   a check past `max`, or any press while the group or the box is disabled   nothing: no beforechange, no event.
 * A property write (`values`, `value`), the `value` attribute and a form reset fire nothing. The `value` attribute is the values written
 * as words, separated by whitespace (so a value with a space cannot be written there, only by property). It sets the list until the
 * first write, and again when it changes or the form resets.
 * `value` reads the first checked value or '', and a write checks that one alone. Values that name no box are dropped.
 * Validity: `required` needs at least one checked, `min` at least that many (rangeUnderflow), `max` at most that many (rangeOverflow); a
 * `min` or `max` of 0 is none. Where `required` and `min` are both set the larger count counts.
 * Part of the group's range is held by the boxes: while `max` boxes are checked a further press does nothing, and a box stays unchecked.
 */
import { UIFormElement } from '../../core/form.js';
import { signal } from '../../core/signals.js';
import { disabledOf } from '../../core/roving.js';

/** @param {readonly string[]} a @param {readonly string[]} b */
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export class UICheckboxGroup extends UIFormElement {
  static role = 'group';
  static phrases = { chooseOne: 'Please choose at least one.', chooseAtLeast: 'Please choose at least {min}.', chooseAtMost: 'Please choose at most {max}.' };
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 0 },
  };
  static resets = [];
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'checkbox-group', key: 'values', state: Object.freeze(['required', 'min', 'max']), actions: Object.freeze(['setValues']), items: 'items' });

  /** The values written, or undefined to follow the value attribute. @type {import('../../core/signals.js').Signal<readonly string[] | undefined>} */
  #chosen = signal(/** @type {readonly string[] | undefined} */ (undefined));
  /** Bumped when a box is added, removed, given a value or disabled, or is defined. */
  #tick = signal(0);
  /** @type {MutationObserver | undefined} */
  #observer;

  /** The boxes of this group (not of a group inside it), in order. Reactive. @returns {HTMLElement[]} */
  get boxes() { this.#tick.value; return [...this.querySelectorAll('ui-checkbox')].map((b) => /** @type {HTMLElement} */ (b)).filter((b) => b.closest('ui-checkbox-group') === this); }
  /** @param {HTMLElement} box */
  #valueOf(box) { const own = /** @type {any} */ (box).value; return own !== undefined ? own : box.getAttribute('value') ?? 'on'; }
  /** @param {HTMLElement} box */
  #off(box) { return disabledOf(box); }

  /** What is kept: the values written, else the value attribute's words. Reactive. @returns {readonly string[]} */
  #kept() {
    const chosen = this.#chosen.value;
    if (chosen) return chosen;
    return (/** @type {any} */ (this).defaultValue ?? '').split(/\s+/).filter(Boolean);
  }

  /** The values of the checked boxes, in box order, each once. Reactive. @returns {readonly string[]} */
  get values() {
    const kept = this.#kept(), out = [];
    for (const b of this.boxes) { const v = this.#valueOf(b); if (kept.includes(v) && !out.includes(v)) out.push(v); }
    return Object.freeze(out);
  }
  set values(list) {
    this.#store([...(list ?? [])].map(String));
    this.publish();
  }

  /** Stores a chosen list, keeping the stored one when its contents are equal: a write of what is already chosen notifies nobody, so a signal bound to this property settles (a fresh list each time looped to the 100-round error on a value no child matches). @param {readonly string[]} list */
  #store(list) { const now = this.#chosen.peek(); if (!now || !same(now, list)) this.#chosen.value = Object.freeze(list); }

  /** The first checked value, or ''. Reactive. */
  get value() { return this.values[0] ?? ''; }
  set value(value) {
    this.#store(value == null || value === '' ? [] : [String(value)]);
    this.publish();
  }

  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute === 'value' && before !== text) this.#chosen.value = undefined;
  }

  formResetCallback() { this.#chosen.value = undefined; super.formResetCallback(); }

  /** @returns {FormData | null} One entry per checked value under `name`; nothing when none is checked or the group has no name. */
  formValue() {
    const values = this.values, name = /** @type {any} */ (this).name;
    if (!values.length || !name) return null;
    const data = new FormData();
    for (const v of values) data.append(name, v);
    return data;
  }

  problem() {
    const self = /** @type {any} */ (this), n = this.values.length;
    const least = Math.max(self.min > 0 ? self.min : 0, self.required ? 1 : 0);
    if (n < least) return n === 0 && self.required ? { flags: { valueMissing: true }, message: this.phrase('chooseOne') } : { flags: { rangeUnderflow: true }, message: this.phrase('chooseAtLeast', { min: least }) };
    if (self.max > 0 && n > self.max) return { flags: { rangeOverflow: true }, message: this.phrase('chooseAtMost', { max: self.max }) };
    return null;
  }

  /** @param {string | File | FormData | null} state */
  restore(state) {
    if (typeof state === 'string') this.value = state;
    else if (state instanceof FormData) this.values = /** @type {string[]} */ (state.getAll(/** @type {any} */ (this).name).filter((v) => typeof v === 'string'));
  }

  /** Proposes a new list, put in box order: key `values`. @param {string[]} list @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] */
  #propose(list, reason, event) {
    if (this.isDisabled) return false;
    const order = this.boxes.map((b) => this.#valueOf(b)).filter((v, i, all) => all.indexOf(v) === i && list.includes(v));
    if (same(order, this.values)) return false;
    return this.proposeChange('values', Object.freeze(order), { reason, event });
  }

  /** An action: checks exactly the boxes a list of values or labels names; disabled and unknown ones are left out. @param {string[]} list @returns {boolean} True if the list changed. */
  setValues(list) {
    const found = [];
    for (const t of list ?? []) {
      const text = String(t), want = text.trim().toLowerCase();
      const box = this.boxes.find((b) => this.#valueOf(b) === text) ?? this.boxes.find((b) => (b.textContent ?? '').trim().toLowerCase() === want);
      if (box && !this.#off(box)) found.push(this.#valueOf(box));
    }
    if (!found.length && list?.length) return false;
    const max = /** @type {any} */ (this).max;
    return this.#propose(max > 0 ? found.slice(0, max) : found, 'imperative');
  }

  /** What an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.boxes.map((b) => ({ value: this.#valueOf(b), label: (b.textContent ?? '').trim(), ...(this.#off(b) && { disabled: true }) })); }

  connected() {
    const self = /** @type {any} */ (this);
    // A box's own change is taken over: the group proposes the new list and the box follows it.
    this.listen(this, 'beforechange', (/** @type {CustomEvent} */ event) => {
      const box = /** @type {HTMLElement} */ (event.target);
      if (box === this || box.localName !== 'ui-checkbox' || box.closest('ui-checkbox-group') !== this) return;
      event.stopPropagation();
      const { value: checked, reason, event: cause } = event.detail;
      const now = this.values, v = this.#valueOf(box);
      const refuse = this.isDisabled || this.#off(box) || (checked && self.max > 0 && now.length >= self.max);
      const done = !refuse && this.#propose(checked ? [...now, v] : now.filter((x) => x !== v), reason === 'press' ? 'item-press' : reason, cause);
      // A press is taken over: the box's own change is cancelled, and the group's list sets the box. A script's or an agent's
      // `setChecked` (reason imperative) is let through once the group has taken the new list, so the caller sees it done, not refused.
      if (reason !== 'imperative' || !done) event.preventDefault();
    }, { capture: true });
    // The box's own input and change (an imperative change that went through) are not heard past the box: the group fired them.
    for (const type of ['input', 'change']) this.listen(this, type, (/** @type {Event} */ event) => {
      const box = /** @type {HTMLElement} */ (event.target);
      if (box !== this && box.localName === 'ui-checkbox' && box.closest('ui-checkbox-group') === this) event.stopPropagation();
    });
    // The boxes follow the list, and a box that arrives, is defined or changes its value is read again.
    this.#observer = new MutationObserver(() => { this.#tick.value++; });
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'disabled'] });
    customElements.whenDefined('ui-checkbox').then(() => { this.#tick.value++; });
    this.effect(() => {
      const values = this.values;
      for (const b of this.boxes) {
        const box = /** @type {any} */ (b);
        if (box.checked === undefined) continue;
        const want = values.includes(this.#valueOf(b));
        if (box.checked !== want) box.checked = want;
      }
    });
    this.effect(() => this.publish());
  }

  disconnected() { this.#observer?.disconnect(); }
}
