// @ts-check
/**
 * <ui-card heading="Invite by link">
 *   <div data-part="head"><p data-part="description">…</p></div> … <div data-part="actions"><ui-button>Save</ui-button></div>
 * </ui-card>
 * A surface (level 3), a column with one gap between its children. level="dialog" takes the dialog padding and radius.
 * The title and its sentence sit in the head part (D51): the element creates its heading (data-part="heading") from the
 * attribute, first in the author's head, or in a head it creates first in the card when the author wrote none. The
 * description and the actions row are the author's, marked with data-part. It never moves a child the author wrote.
 */
import { UIElement } from '../../core/element.js';

export class UICard extends UIElement {
  static props = {
    heading: String,
    level: { type: String, values: ['card', 'dialog'], default: 'card' },
  };
  static parts = {
    head: { tag: 'div', at: /** @type {const} */ ('start') },
    heading: { tag: 'strong', at: /** @type {const} */ ('start'), in: 'head' },
  };

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const text = self.heading;
      const part = text ? this.ensurePart('heading') : /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="head"] > [data-part="heading"]'));
      if (!part) return;
      if (text) {
        if (part.textContent !== text) part.textContent = text;
        if (part.hidden) part.hidden = false;
      } else if (part.hasAttribute('data-created') && !part.hidden) /** @type {HTMLElement} */ (part).hidden = true;
    });
  }
}
