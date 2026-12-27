// @ts-check
/**
 * <ui-radio-group name="plan" value="team"> <ui-radio value="free">Free</ui-radio> … </ui-radio-group>
 * The provider pattern between siblings: the group holds the value and provides it; each radio consumes it
 * and asks the group to select. Neither imports the other's class, and a radio can sit at any depth.
 *
 * Its value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   a radio's click, or Space on it       beforechange with reason `item-press` and the event, then input and change;
 *   an arrow key on a radio               (roving(), ../../core/roving.js: Down and Right forward, Up and Left back, wrapping,
 *                                         Left and Right swapped under `direction: rtl`; nothing while the group is disabled)
 *                                         focus moves to the next enabled radio and a `click` is dispatched on it, as a
 *                                         native radio group does; that click proposes it with reason `list-navigation` and
 *                                         the key's event. A page that stops the click stops the selection. A refusal leaves
 *                                         the value and the focus there;
 *   setValue(value or label), select(value)  the actions a script or an agent calls: reason `imperative`, no event.
 * RadioContext's select(value, how?) is what a radio calls; with one argument, as before the change path, it proposes with
 * reason `imperative` and no event. It returns what proposeChange returns (false while the group is disabled).
 * An action returns true if the value changed, false if disabled, unmatched, unchanged or refused. A radio that is
 * disabled is never matched. items() lists the radios: [{ value, label, disabled }].
 * A property write, a form reset and a restore fire nothing.
 * `orientation="horizontal"` sets the radios in a row that wraps (radio-group.css) and says so (aria-orientation); the four arrows work the same in both.
 */
import { UIFormElement } from '../../core/form.js';
import { createContext } from '../../core/context.js';
import { roving, itemsOf, disabledOf } from '../../core/roving.js';

/**
 * @typedef {{ value: import('../../core/signals.js').Signal<string>, disabled: { readonly value: boolean }, select: (value: string, how?: { reason: import('../../core/change.js').ChangeReason, event?: Event }) => boolean }} RadioGroup
 * @type {import('../../core/context.js').Context<RadioGroup | null>}
 */
export const RadioContext = createContext('radio-group', null);

export class UIRadioGroup extends UIFormElement {
  static role = 'radiogroup';
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'radio-group', key: 'value', state: Object.freeze(['required']), actions: Object.freeze(['setValue', 'select']), items: 'items' });
  /** `size`, of its radios' marks: a stylesheet rule in radio.css reads the attribute; no script passes it on. */
  static props = { size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' }, orientation: { type: String, values: ['vertical', 'horizontal'], default: 'vertical' } };
  /** The arrow key whose click on the next radio is being dispatched: that click is list navigation, not a press. @type {KeyboardEvent | null} */
  #navigating = null;

  /** @returns {HTMLElement[]} */
  #all() { return itemsOf(this, 'ui-radio', 'ui-radio-group'); }

  /** The radios that are not disabled. @returns {HTMLElement[]} */
  #radios() { return this.#all().filter((r) => !disabledOf(r)); }

  /** The radios an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() {
    return this.#all().map((r) => {
      const radio = /** @type {any} */ (r);
      return { value: radio.value, label: (r.textContent ?? '').trim(), ...(disabledOf(r) ? { disabled: true } : {}) };
    });
  }

  /** An action: chooses the enabled radio with this value, reason `imperative`. @param {string} value @returns {boolean} True if the value changed. */
  select(value) {
    if (this.isDisabled || !this.#radios().some((r) => /** @type {any} */ (r).value === value)) return false;
    return this.proposeChange('value', value, { reason: 'imperative' });
  }

  /** An action: chooses the enabled radio whose value, or else whose label, is this. @param {string} valueOrLabel @returns {boolean} True if the value changed. */
  setValue(valueOrLabel) {
    const radios = this.#radios().map((r) => /** @type {any} */ (r));
    const text = String(valueOrLabel);
    const hit = radios.find((r) => r.value === text) ?? radios.find((r) => (r.textContent ?? '').trim() === text);
    return hit ? this.select(hit.value) : false;
  }

  connected() {
    this.effect(() => { this.internals.ariaOrientation = this.orientation === 'horizontal' ? 'horizontal' : null; });
    this.provide(RadioContext, {
      value: this.prop('value'),
      disabled: this.computed(() => this.isDisabled),
      select: (value, how = { reason: 'imperative' }) => {
        if (this.isDisabled) return false;
        return this.proposeChange('value', value, this.#navigating ? { reason: 'list-navigation', event: how.event ?? this.#navigating } : how);
      },
    });
    // One tab stop for the group (the checked radio, or the first enabled one when none is), and the arrow keys: roving()
    // in focus mode, wrapping, over Down and Right forward and Up and Left back, Home, End and the Page keys left alone.
    // A radio is skipped while it or the group is disabled. Radios may arrive or leave later: the tab stop follows.
    this.use(roving, {
      items: () => this.#all(),
      orientation: 'both', wrap: true, page: 0, ends: false,
      disabled: (/** @type {HTMLElement} */ r) => disabledOf(r) || this.isDisabled,
      active: { get: () => this.#radios().find((r) => /** @type {any} */ (r).value === this.value) ?? null },
      // The click a native radio group dispatches on the radio an arrow selects: the radio's click listener proposes it.
      onMove: (/** @type {HTMLElement} */ next, /** @type {KeyboardEvent} */ e) => {
        this.#navigating = e;
        try { next.click(); } finally { this.#navigating = null; }
      },
    });
  }
}
