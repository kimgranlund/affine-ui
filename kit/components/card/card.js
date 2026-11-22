// @ts-check
/**
 * <ui-card heading="Invite by link">
 *   <p data-part="description">…</p> … <div data-part="actions"><ui-button>Save</ui-button></div>
 * </ui-card>
 * A surface (level 3). level="dialog" takes the dialog padding and radius.
 * The element creates its heading (data-part="heading") from the attribute; the description and the actions row
 * are the author's, marked with data-part.
 */
import { UIElement, define } from '../../core/index.js';

export class UICard extends UIElement {
  static props = {
    heading: String,
    level: { type: String, values: ['card', 'dialog'], default: 'card' },
  };
  static parts = { heading: { tag: 'strong', at: /** @type {const} */ ('start') } };

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const text = self.heading;
      const part = text ? this.ensurePart('heading') : this.querySelector(':scope > [data-part="heading"]');
      if (text && part) { part.textContent = text; part.hidden = false; }
      else if (part?.hasAttribute('data-created')) /** @type {HTMLElement} */ (part).hidden = true;
    });
  }
}
define('ui-card', UICard);
