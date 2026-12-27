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
 * A click whose target is, or is inside, an interactive descendant (a link, a native button or form control, an element with a tabindex,
 * a kit form control, or editable content) is that element's: it does not toggle and is not prevented, so a link still navigates.
 * A click on the element's own text or its mark toggles.
 * A subclass with a mixed state declares the prop `indeterminate` (ui-checkbox): it reads as aria-checked="mixed" whatever `checked` is, a press or an
 * action that changes `checked` ends it, and setChecked to the value `checked` has ends it alone, firing nothing: the value is the same.
 * A subclass declares `static agent` with its own `component`; key, state and actions are the same for both.
 */
import { UIFormElement } from '../../core/form.js';
import { press, tabStop } from '../shared.js';

/** What inside the label takes its own click (L-025): a link, a native control, anything with a tabindex, editable content; and any other kit form control, whose host may have none. */
const OWN_CLICK = 'a[href], area[href], button, input, select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

/** @typedef {{ indeterminate?: boolean }} Mixed What a toggle with a third state adds (ui-checkbox); undefined on one with two. */

export class UIToggleElement extends UIFormElement {
  /** @type {Record<string, import('../../core/element.js').PropDeclaration>} */
  static props = {
    checked: Boolean,
    value: { type: String, default: 'on' },
  };
  static resets = ['checked'];
  /** @type {Record<string, import('../../core/locale.js').PhraseDeclaration>} */
  static phrases = { turnOn: 'Please turn this on to continue.' };

  formValue() { return this.checked ? this.value : null; }
  problem() {
    return this.required && !this.checked ? { flags: { valueMissing: true }, message: this.phrase('turnOn') } : null;
  }
  /** @param {string | File | FormData | null} state */
  restore(state) { this.checked = state != null; }

  /** Proposes `checked`; written, it ends the mixed state in the same step, so a listener reads both as they now are. @param {boolean} checked @param {{ reason: 'press' | 'imperative', event?: Event }} how */
  #propose(checked, how) {
    const self = /** @type {Mixed & this} */ (this);
    return this.proposeChange('checked', checked, { ...how, write: (next) => { self.checked = next; if (self.indeterminate) self.indeterminate = false; } });
  }

  /** An action: proposes `checked`, reason `imperative`. @param {boolean} checked @returns {boolean} True if it changed. */
  setChecked(checked) {
    const self = /** @type {Mixed & this} */ (this);
    if (this.isDisabled) return false;
    if (self.indeterminate && self.checked === !!checked) { self.indeterminate = false; return true; }
    return this.#propose(!!checked, { reason: 'imperative' });
  }

  /** An action: proposes the other state, reason `imperative`. @returns {boolean} True if it changed. */
  toggle() { return this.setChecked(!this.checked); }

  /** Whether a click on `target` belongs to an interactive element inside this one: OWN_CLICK, or another form control (a ui-input's padding). @param {Node} target */
  #ownedInside(target) {
    for (let el = target instanceof Element ? target : target.parentElement; el && el !== this; el = el.parentElement) {
      if (el.matches(OWN_CLICK) || el instanceof UIFormElement) return true;
    }
    return false;
  }

  connected() {
    const self = /** @type {Mixed & this} */ (this);
    // Space toggles both; Enter toggles a switch only, as the ARIA patterns have it.
    this.use(press, { disabled: () => this.isDisabled, enter: this.internals.role === 'switch' });
    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      this.internals.ariaChecked = self.indeterminate ? 'mixed' : String(self.checked);
      this.state('checked', self.checked);
    });
    // A press: press() turns Space (and Enter on a switch) into this click, so the click is the one place a user toggles it.
    this.listen(this, 'click', (event) => {
      if (this.#ownedInside(/** @type {Node} */ (event.target))) return;
      if (!this.isDisabled) this.#propose(!self.checked, { reason: 'press', event });
    });
  }
}
