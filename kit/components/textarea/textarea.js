// @ts-check
/**
 * <ui-textarea mono rows="3" name="note" placeholder="Why" aria-label="Note"></ui-textarea>
 * A multi-line text control, grown from UITextElement with `static multiline` (read text-field/text-field.js for the value, the
 * events, the validity and how line breaks are read). The element is the form control and the box: the same
 * border, radius, focus ring and text edge as a one-line control. The part it creates, <span data-part="text">, is
 * typed into and carries the textbox role, aria-multiline and the name. Enter inserts a line break and never submits.
 * `rows` sets the height the box has at least (the CSS reads it as --rows, which this class writes); the box grows
 * with its lines and the user can drag its lower edge. The text part fills the box; the text part carries the padding; a press on the border focuses the text, caret at the end. `mono` sets the text in the monospace face at the label size.
 */
import { UITextElement, caretToEnd } from '../text-field/text-field.js';

export class UITextarea extends UITextElement {
  static multiline = true;
  static props = { mono: Boolean, rows: { type: Number, default: 2 } };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. */
  static agent = Object.freeze({ component: 'textarea', key: 'value', state: Object.freeze(['placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']) });
  static parts = { text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'textbox', 'aria-multiline': 'true' } } };

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const rows = String(self.rows);
      if (this.style.getPropertyValue('--rows') !== rows) this.style.setProperty('--rows', rows);
    });
    // The text part fills the box inside the border and carries the padding, so a press on it is the browser's: it places the caret, drags a
    // selection, takes a drop and leaves the scrollbar and the resize corner alone. Only a press on the border itself (the element's own
    // ring, outside the scrollbars) is ours: it keeps or gives focus to the text, caret at the end, and fires no change.
    // The element scrolls once its lines overflow, and Firefox makes a scroll container a Tab stop of its own: a second stop before the text.
    // tabindex -1 takes it out of the order (an author's tabindex is kept), and focus that lands on the element itself goes on to the text.
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');
    this.listen(this, 'focus', () => { if (document.activeElement === this) this.focus(); });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (this.isDisabled) { event.preventDefault(); return; }
      if (event.target !== this) return;
      const box = this.getBoundingClientRect();
      const x = event.clientX - box.left - this.clientLeft, y = event.clientY - box.top - this.clientTop;
      const wide = this.offsetWidth - this.clientWidth - 2 * this.clientLeft, high = this.offsetHeight - this.clientHeight - 2 * this.clientTop;
      if (!(x < 0 || y < 0 || x >= this.clientWidth + wide || y >= this.clientHeight + high)) return;
      event.preventDefault();
      this.focus();
      caretToEnd(this.textPart);
    });
  }
}
