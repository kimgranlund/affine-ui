// @ts-check
/**
 * <ui-icon name="user" size="md"></ui-icon>: one icon in a slot-sized box.
 * The box is always S square, so an icon lines up with text controls; the glyph inside is sm (F), md or lg (S).
 * The element draws an icon as an svg it creates (data-part="glyph"). A registered name is drawn at once. Any other
 * name is a Phosphor icon name: its file is fetched once from the icon source, and drawn when it arrives.
 * With no name, or a name that cannot be loaded, it draws nothing and leaves its children alone, so an author
 * can put their own svg inside.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';

/** @type {import('../../core/signals.js').Signal<Record<string, string>>} */
const registry = signal({});
const SVG = 'http://www.w3.org/2000/svg';

/** Adds icons: a name and its path data on a 256 by 256 grid. Icons already on the page update. @param {Record<string, string>} icons */
export const registerIcons = (icons) => { registry.value = { ...registry.peek(), ...icons }; };

/** Phosphor's bold weight (MIT licence, phosphoricons.com), one svg file per icon named <name>-bold.svg, at a pinned version. */
const FOLDER = 'https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/bold/';
/** The default source, as a function: setIconSource(PHOSPHOR) restores it. @param {string} name */
export const PHOSPHOR = (name) => `${FOLDER}${name}-bold.svg`;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** @type {string | ((name: string) => string) | null} */
let source = PHOSPHOR;
/** @type {Set<string>} Names already asked for: one request each, and a failed one is not retried. */
const asked = new Set();

/**
 * Where an unregistered name is loaded from: a base URL (the file is base + name + '.svg'), a function from a
 * name to a URL (for a weight whose files carry a suffix, or your own host), or null to load nothing.
 * @param {string | ((name: string) => string) | null} next
 */
export const setIconSource = (next) => { source = next; asked.clear(); };

/** Fetches one icon and registers its path data. Only the d of each path is kept: fetched markup is never inserted. @param {string} name */
const load = (name) => {
  if (!source || !NAME.test(name) || asked.has(name) || typeof fetch !== 'function') return;
  asked.add(name);
  const url = typeof source === 'function' ? source(name) : source + name + '.svg';
  fetch(url).then((response) => (response.ok ? response.text() : '')).then((text) => {
    const d = [...text.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]).join(' ');
    if (d && !(name in registry.peek())) registerIcons({ [name]: d });
  }).catch(() => {});
};

export class UIIcon extends UIElement {
  static props = {
    name: String,
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
  };

  connected() {
    this.effect(() => {
      const name = /** @type {any} */ (this).name, d = registry.value[name];
      let glyph = this.querySelector(':scope > svg[data-part="glyph"]');
      if (!d) { glyph?.remove(); if (name) load(name); return; }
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
