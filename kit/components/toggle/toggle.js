// @ts-check
/**
 * UIToggleElement: what a checkbox and a switch share, grown from UIFormElement. Not an element itself.
 * It is the pattern for growing a family: the base holds the value, validity, keyboard and ARIA;
 * each element adds a role, the part that draws its mark, and a stylesheet (see ../checkbox and ../switch).
 * The element is the control, and its children are its label.
 *
 * Its value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `checked`:
 *   a click, Space, or Enter on a switch   beforechange with reason `press` and the event, then input and change;
 *   setChecked(checked), toggle()          the actions a script or an agent calls: reason `imperative`, no event.
 * Each action returns true if `checked` changed, false if it was disabled, unchanged or refused (beforechange
 * cancelled: `checked` and aria-checked stay). A property write, a form reset and a restore fire nothing.
 * A subclass declares `static agent` with its own `component`; key, state and actions are the same for both.
 */
import { UIFormElement } from '../../core/form.js';
import { press, tabStop } from '../shared.js';

export class UIToggleElement extends UIFormElement {
  static props = {
    checked: Boolean,
    value: { type: String, default: 'on' },
  };
  static resets = ['checked'];

  formValue() { const self = /** @type {any} */ (this); return self.checked ? self.value : null; }
  problem() {
    const self = /** @type {any} */ (this);
    return self.required && !self.checked ? { flags: { valueMissing: true }, message: 'Please turn this on to continue.' } : null;
  }
  /** @param {string | File | FormData | null} state */
  restore(state) { /** @type {any} */ (this).checked = state != null; }

  /** An action: proposes `checked`, reason `imperative`. @param {boolean} checked @returns {boolean} True if it changed. */
  setChecked(checked) {
    return !this.isDisabled && this.proposeChange('checked', !!checked, { reason: 'imperative' });
  }

  /** An action: proposes the other state, reason `imperative`. @returns {boolean} True if it changed. */
  toggle() { return this.setChecked(!(/** @type {any} */ (this)).checked); }

  connected() {
    const self = /** @type {any} */ (this);
    // Space toggles both; Enter toggles a switch only, as the ARIA patterns have it.
    this.use(press, { disabled: () => this.isDisabled, enter: this.internals.role === 'switch' });
    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      this.internals.ariaChecked = String(self.checked);
      this.state('checked', self.checked);
    });
    // A press: press() turns Space (and Enter on a switch) into this click, so the click is the one place a user toggles it.
    this.listen(this, 'click', (event) => {
      if (!this.isDisabled) this.proposeChange('checked', !self.checked, { reason: 'press', event });
    });
  }
}
