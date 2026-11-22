// @ts-check
/**
 * <ui-icon name="user" size="md"></ui-icon>: one icon in a slot-sized box.
 * The box is always S square, so an icon lines up with text controls; the glyph inside is sm (F), md or lg (S).
 * The element draws a registered icon as an svg it creates (data-part="glyph"). With no name, or a name that is
 * not registered, it draws nothing and leaves its children alone, so an author can put their own svg inside.
 */
import { UIElement, define, signal } from '../../core/index.js';

/** @type {import('../../core/signals.js').Signal<Record<string, string>>} */
const registry = signal({});
const SVG = 'http://www.w3.org/2000/svg';

/** Adds icons: a name and its path data on a 256 by 256 grid. Icons already on the page update. @param {Record<string, string>} icons */
export const registerIcons = (icons) => { registry.value = { ...registry.peek(), ...icons }; };

export class UIIcon extends UIElement {
  static props = {
    name: String,
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
  };

  connected() {
    this.effect(() => {
      const d = registry.value[/** @type {any} */ (this).name];
      let glyph = this.querySelector(':scope > svg[data-part="glyph"]');
      if (!d) { glyph?.remove(); return; }
      if (!glyph) {
        glyph = document.createElementNS(SVG, 'svg');
        glyph.setAttribute('data-part', 'glyph');
        glyph.setAttribute('viewBox', '0 0 256 256');
        glyph.setAttribute('aria-hidden', 'true');
        glyph.append(document.createElementNS(SVG, 'path'));
        this.prepend(glyph);
      }
      glyph.firstElementChild?.setAttribute('d', d);
    });
  }
}
define('ui-icon', UIIcon);
