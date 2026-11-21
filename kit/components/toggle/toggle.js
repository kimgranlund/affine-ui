// @ts-check
/**
 * UIToggleElement: what a checkbox and a switch share, grown from UIFormElement. Not an element itself.
 * It is the pattern for growing a family: the base holds the value, validity, keyboard and ARIA;
 * each element adds a role, a template and a stylesheet (see ../checkbox and ../switch).
 */
import { UIFormElement, css } from '../../core/index.js';
import { change, focusable } from '../shared.js';

export class UIToggleElement extends UIFormElement {
  static props = {
    checked: Boolean,
    value: { type: String, default: 'on' },
  };
  static resets = ['checked'];
  static styles = [focusable, css`
    :host { display: inline-flex; align-items: center; gap: var(--gutter); min-height: var(--slot); cursor: pointer; border-radius: var(--nested-radius); -webkit-user-select: none; user-select: none; }
    .box { display: flex; align-items: center; justify-content: center; flex: none; height: var(--slot); }
  `];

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
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    change(this);
  }

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => { this.tabIndex = this.isDisabled ? -1 : 0; });
    this.effect(() => {
      this.internals.ariaChecked = String(self.checked);
      this.state('checked', self.checked);
    });
    this.listen(this, 'click', () => this.toggle());
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key === ' ' || (e.key === 'Enter' && this.internals.role === 'switch')) { e.preventDefault(); this.toggle(); }
    });
  }
}

