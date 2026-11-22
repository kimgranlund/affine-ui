// @ts-check
/**
 * <ui-input>
 *   <ui-icon name="user"></ui-icon>
 *   <input data-part="input" name="email" type="email" placeholder="Work email" required>
 * </ui-input>
 * The box around a native input the author writes and marks data-part="input". The input carries the name, the
 * value, the type and every constraint, and takes part in the form by itself: typing, autofill, validation,
 * Enter to submit and a disabled fieldset are the browser's own.
 * What is written before the input sits at the start of the box, what is written after it at the end: an icon,
 * a text affix (<span>http://</span>), a key hint (<kbd>), or a nested control (<ui-button size="sm">,
 * <ui-switch>), which sits one margin from the top, side and bottom.
 * The anatomy is a button's: icon boxes one margin from the edge, text two.
 * The stylesheet reads the input's own state (:disabled, :user-invalid, focus); this class only moves the
 * focus to the input on a press elsewhere in the box.
 */
import { UIElement, define } from '../../core/index.js';
import { inputOf } from '../shared.js';

const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable], ui-button, ui-switch, ui-checkbox';

export class UIInput extends UIElement {
  /** The author's input. @returns {HTMLInputElement | null} */
  get input() { return inputOf(this); }
  /** Focus goes to the native control: the box itself is not focusable. @param {FocusOptions} [options] */
  focus(options) { this.input?.focus(options); }

  connected() {
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const input = this.input, target = /** @type {Element} */ (event.target);
      if (!input || input.disabled || target.closest(INTERACTIVE)) return;
      event.preventDefault();
      input.focus();
    });
  }
}
define('ui-input', UIInput);
