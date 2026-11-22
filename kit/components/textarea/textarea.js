// @ts-check
/**
 * <ui-textarea mono rows="3" name="note" placeholder="Why" aria-label="Note"></ui-textarea>
 * A multi-line text control, grown from UITextElement with `static multiline` (read text/text.js for the value, the
 * events, the validity and how line breaks are read). The element is the form control and the box: the same
 * border, radius, focus ring and text edge as a one-line control. The part it creates, <span data-part="text">, is
 * typed into and carries the textbox role, aria-multiline and the name. Enter inserts a line break and never submits.
 * `rows` sets the height the box has at least (the CSS reads it as --rows, which this class writes); the box grows
 * with its lines and the user can drag its lower edge. `mono` sets the text in the monospace face at the label size.
 */
import { define } from '../../core/index.js';
import { UITextElement } from '../text/text.js';

export class UITextarea extends UITextElement {
  static multiline = true;
  static props = { mono: Boolean, rows: { type: Number, default: 2 } };
  static parts = { text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'textbox', 'aria-multiline': 'true' } } };

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const rows = String(self.rows);
      if (this.style.getPropertyValue('--rows') !== rows) this.style.setProperty('--rows', rows);
    });
  }
}
define('ui-textarea', UITextarea);
