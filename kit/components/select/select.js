// @ts-check
/**
 * <ui-select>
 *   <ui-icon name="house"></ui-icon>
 *   <select data-part="input" name="region" required><option value="" disabled selected>Choose</option>…</select>
 * </ui-select>
 * The box around a native select the author writes and marks data-part="input". The select carries the name, the
 * options, the value and every constraint, and takes part in the form by itself: picking, keys, the open list,
 * validation and a disabled fieldset are the browser's own. It covers the box, so a press anywhere opens the list.
 * The element creates the chevron (data-part="chevron") after the select; an author may write their own.
 * The stylesheet reads the select's own state (:disabled, :user-invalid, focus, a chosen placeholder).
 */
import { UIElement, define } from '../../core/index.js';
import { inputOf } from '../shared.js';
import { phosphor } from '../icon/icons-phosphor.js';

export class UISelect extends UIElement {
  static parts = { chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } } };

  /** The author's select. @returns {HTMLSelectElement | null} */
  get input() { return inputOf(this); }
  /** Focus goes to the native control: the box itself is not focusable. @param {FocusOptions} [options] */
  focus(options) { this.input?.focus(options); }

  connected() {
    const chevron = /** @type {HTMLElement} */ (this.ensurePart('chevron'));
    if (!chevron.firstChild) chevron.innerHTML = `<svg viewBox="0 0 256 256"><path d="${phosphor['caret-down']}"></path></svg>`;
  }
}
define('ui-select', UISelect);
