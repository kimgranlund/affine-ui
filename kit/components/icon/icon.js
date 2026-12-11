// @ts-check
/**
 * <ui-icon name="user" size="md"></ui-icon>: one icon in a slot-sized box.
 * The box is always S square, so an icon lines up with text controls; the glyph inside is sm (F), md or lg (S).
 * The weight follows the size (WEIGHTS): sm is bold, md regular, lg light, so a glyph's stroke reads alike at its three sizes.
 * The element draws an icon as an svg it creates (data-part="glyph"). A registered name is drawn at once: one registered
 * for the size's weight, else one registered with no weight, which draws at every size. Any other name is a Phosphor
 * icon name: the file of its weight is fetched once from the icon source, and drawn when it arrives.
 * With no name, or a name that cannot be loaded, it draws nothing and leaves its children alone, so an author
 * can put their own svg inside.
 * The host is decoration unless the page names it: with no aria-label, aria-labelledby or title on it or inside it, it writes
 * aria-hidden="true" on itself, so a leading icon in a field never reaches assistive technology. A page's own aria-hidden is
 * never overwritten; the element removes only the one it wrote.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';

const SVG = 'http://www.w3.org/2000/svg';

/** The weight each size draws in (the user's, 2026-11-24): "icon-sm: bold; icon-md: regular; icon-lg: light". */
export const WEIGHTS = Object.freeze({ sm: 'bold', md: 'regular', lg: 'light' });
/** Where an icon registered with no weight is kept: it draws at every weight. */
const ANY = '*';

/** @type {import('../../core/signals.js').Signal<Record<string, Record<string, string>>>} Weight, then name, to path data. */
const registry = signal({});

/**
 * Adds icons: a name and its path data on a 256 by 256 grid. Icons already on the page update.
 * With a weight ('bold', 'regular', 'light'), the paths draw only where an icon's size asks for that weight; with none,
 * at every size (your own drawing, one weight for all).
 * @param {Record<string, string>} icons @param {string} [weight]
 */
export const registerIcons = (icons, weight = ANY) => {
  const all = registry.peek();
  registry.value = { ...all, [weight]: { ...all[weight], ...icons } };
};

const FOLDER = 'https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/';
/**
 * The default source, as a function from a name and a weight to a URL: setIconSource(PHOSPHOR) restores it.
 * Phosphor (MIT licence, phosphoricons.com), at a pinned version: assets/<weight>/<name>-<weight>.svg, and for the regular
 * weight assets/regular/<name>.svg, with no suffix. With no weight it is the bold file.
 * @param {string} name @param {string} [weight]
 */
export const PHOSPHOR = (name, weight = 'bold') => `${FOLDER}${weight}/${name}${weight === 'regular' ? '' : `-${weight}`}.svg`;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** @type {string | ((name: string, weight: string) => string) | null} */
let source = PHOSPHOR;
/** @type {Set<string>} What was asked for, as weight/name: one request each, and a failed one is not retried. */
const asked = new Set();

/**
 * Where an unregistered name is loaded from: a base URL (the file is base + name + '.svg', one file for every weight),
 * a function from a name and a weight to a URL (your own host, or another set's files), or null to load nothing.
 * @param {string | ((name: string, weight: string) => string) | null} next
 */
export const setIconSource = (next) => { source = next; asked.clear(); };

/** Fetches one icon and registers its path data. Only the d of each path is kept: fetched markup is never inserted. @param {string} name @param {string} weight */
const load = (name, weight) => {
  if (!source || !NAME.test(name) || typeof fetch !== 'function') return;
  // A base URL serves one file whatever the weight, so it is asked for once and drawn at every size.
  const key = typeof source === 'function' ? weight : ANY;
  if (asked.has(`${key}/${name}`)) return;
  asked.add(`${key}/${name}`);
  const url = typeof source === 'function' ? source(name, weight) : source + name + '.svg';
  fetch(url).then((response) => (response.ok ? response.text() : '')).then((text) => {
    const d = [...text.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]).join(' ');
    if (d && !(name in (registry.peek()[key] ?? {}))) registerIcons({ [name]: d }, key);
  }).catch(() => {});
};

export class UIIcon extends UIElement {
  static props = {
    name: String,
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
  };

  /** Whether the aria-hidden on the host is this element's own write. */
  #hid = false;
  /** Bumped when an attribute or a child that can name the icon changes. */
  #named = signal(0);

  connected() {
    const naming = ['aria-label', 'aria-labelledby', 'aria-hidden', 'title'];
    const watch = new MutationObserver(() => { this.#named.value++; });
    watch.observe(this, { attributes: true, attributeFilter: naming, childList: true, subtree: true });
    this.effect(() => () => watch.disconnect());
    this.effect(() => {
      this.#named.value;
      const named = this.matches('[aria-label], [aria-labelledby], [title]') || !!this.querySelector('[aria-label], [aria-labelledby], title');
      if (this.#hid && this.getAttribute('aria-hidden') !== 'true') this.#hid = false;
      const own = this.hasAttribute('aria-hidden') && !this.#hid;
      if (own) return;
      if (named) { if (this.#hid) { this.removeAttribute('aria-hidden'); this.#hid = false; } }
      else if (!this.#hid) { this.setAttribute('aria-hidden', 'true'); this.#hid = true; }
    });
    this.effect(() => {
      const self = /** @type {any} */ (this), name = self.name;
      const weight = WEIGHTS[/** @type {keyof typeof WEIGHTS} */ (self.size)] ?? WEIGHTS.md, all = registry.value;
      const d = all[weight]?.[name] ?? all[ANY]?.[name];
      let glyph = this.querySelector(':scope > svg[data-part="glyph"]');
      if (!d) { glyph?.remove(); if (name) load(name, weight); return; }
      if (!glyph) {
        glyph = document.createElementNS(SVG, 'svg');
        glyph.setAttribute('data-part', 'glyph');
        glyph.setAttribute('viewBox', '0 0 256 256');
        glyph.setAttribute('aria-hidden', 'true');
        glyph.append(document.createElementNS(SVG, 'path'));
        this.prepend(glyph);
      }
      if (glyph.firstElementChild?.getAttribute('d') !== d) glyph.firstElementChild?.setAttribute('d', d);
    });
  }
}
