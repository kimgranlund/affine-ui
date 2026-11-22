// @ts-check
/**
 * UIToggleElement: what a checkbox and a switch share, grown from UIFormElement. Not an element itself.
 * It is the pattern for growing a family: the base holds the value, validity, keyboard and ARIA;
 * each element adds a role, the part that draws its mark, and a stylesheet (see ../checkbox and ../switch).
 * The element is the control, and its children are its label.
 */
import { UIFormElement } from '../../core/index.js';
import { commit, press, tabStop } from '../shared.js';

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

  toggle() {
    if (this.isDisabled) return;
    const self = /** @type {any} */ (this);
    self.checked = !self.checked;
    commit(this);
  }

  connected() {
    const self = /** @type {any} */ (this);
    // Space toggles both; Enter toggles a switch only, as the ARIA patterns have it.
    this.use(press, { disabled: () => this.isDisabled, enter: this.internals.role === 'switch' });
    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      this.internals.ariaChecked = String(self.checked);
      this.state('checked', self.checked);
    });
    this.listen(this, 'click', () => this.toggle());
  }
}
