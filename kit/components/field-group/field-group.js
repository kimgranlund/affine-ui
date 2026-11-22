// @ts-check
/**
 * <ui-field-group heading="Sign in" layout="inline"> <ui-field label="Username">…</ui-field> … </ui-field-group>
 * A titled group of fields: a rule, a title, and the fields one group gap apart. Every ui-field inside takes its
 * label layout from the group unless it sets its own; the stylesheets do that, not script.
 * The element creates its title (data-part="heading") from the attribute.
 * The gap between two groups belongs to what holds them (ui-stack gap="surface", or a card).
 */
import { UIElement, define } from '../../core/index.js';

export class UIFieldGroup extends UIElement {
  static role = 'group';
  static props = {
    heading: String,
    layout: { type: String, values: ['stacked', 'inline', 'hidden'], default: 'stacked' },
  };
  static parts = { heading: { tag: 'strong', at: /** @type {const} */ ('start') } };

  connected() {
    const self = /** @type {any} */ (this);
    this.effect(() => {
      const text = self.heading;
      this.internals.ariaLabel = text || null;
      const part = text ? this.ensurePart('heading') : this.querySelector(':scope > [data-part="heading"]');
      if (text && part) { part.textContent = text; part.hidden = false; }
      else if (part?.hasAttribute('data-created')) /** @type {HTMLElement} */ (part).hidden = true;
    });
  }
}
define('ui-field-group', UIFieldGroup);
