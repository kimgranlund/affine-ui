// @ts-check
/**
 * <ui-icon name="user" size="md">: one icon in a slot-sized box.
 * The box is always S square, so an icon lines up with text controls; the glyph inside is sm (F), md or lg (S).
 */
import { UIElement, css, define, html, signal } from '../../core/index.js';

/** @type {import('../../core/signals.js').Signal<Record<string, string>>} */
const registry = signal({});

/** Adds icons: a name and its path data on a 256 by 256 grid. Icons already on the page update. @param {Record<string, string>} icons */
export const registerIcons = (icons) => { registry.value = { ...registry.peek(), ...icons }; };

export class UIIcon extends UIElement {
  static props = {
    name: String,
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
  };
  static styles = css`
    :host { display: inline-flex; align-items: center; justify-content: center; flex: none; width: var(--slot); height: var(--slot); }
    svg { display: block; width: var(--icon-md); height: var(--icon-md); fill: currentColor; }
    :host([size="sm"]) svg { width: var(--icon-sm); height: var(--icon-sm); }
    :host([size="lg"]) svg { width: var(--icon-lg); height: var(--icon-lg); }
  `;
  render() {
    const d = registry.value[/** @type {any} */ (this).name];
    return d ? html`<svg viewBox="0 0 256 256" aria-hidden="true"><path d=${d}></path></svg>` : null;
  }
}
define('ui-icon', UIIcon);
