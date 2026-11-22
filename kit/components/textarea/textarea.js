// @ts-check
/**
 * <ui-textarea mono><textarea data-part="input" name="note" rows="3" placeholder="Why"></textarea></ui-textarea>
 * A multi-line control: the same border, radius and text edge as a one-line one, around a native textarea the
 * author writes. The textarea carries the name, the value and every constraint. Styled by textarea.css alone.
 */
import { UIElement, define } from '../../core/index.js';
import { inputOf } from '../shared.js';

export class UITextarea extends UIElement {
  static props = { mono: Boolean };
  /** The author's textarea. @returns {HTMLTextAreaElement | null} */
  get input() { return inputOf(this); }
  /** Focus goes to the native control: the box itself is not focusable. @param {FocusOptions} [options] */
  focus(options) { this.input?.focus(options); }
}
define('ui-textarea', UITextarea);
