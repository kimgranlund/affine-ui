// @ts-check
/**
 * <ui-icon name="user" size="md"></ui-icon>: one icon in a slot-sized box.
 * The box is always S square, so an icon lines up with text controls; the glyph inside is sm (F), md or lg (S).
 * The weight follows the size (WEIGHTS): sm is bold, md regular, lg light, so a glyph's stroke reads alike at its three sizes.
 * The element draws an icon as an svg it creates (data-part="glyph"). A registered name is drawn at once: one registered
 * for the size's weight, else one registered with no weight, which draws at every size. Any other name is a Phosphor
 * icon name: the file of its weight is fetched once from the icon source (the CDN by default), and drawn when it arrives.
 * With setIconSource('module') the source is a module instead: import('@affine-ui/icons/<weight>/<name>.js') once per
 * weight and name, resolved by the page's import map or a bundler, or else from the folder beside the kit at its version (D230),
 * and its exported d is registered. That path makes no fetch.
 * With no name, or a name that cannot be loaded, it draws nothing and leaves its children alone, so an author
 * can put their own svg inside.
 * The host is decoration unless something can name it or reach it: it writes aria-hidden="true" on itself only when it has
 * no text, no img alt, no aria-label, aria-labelledby or title on it or inside it, no tabindex, no link, button or input inside it,
 * and on the host no role, aria-describedby or aria-description, so a leading icon in a field never reaches assistive technology and an icon that names its button does.
 * The glyph it draws does not count. An aria-hidden the element did not write is the page's, in any order: it is never
 * overwritten or removed. A page that removes the attribute from an unnamed icon gets the element's own write back.
 * A write of the same value while the icon is detached is not seen. Content a stylesheet generates (::before, ::after) is not seen, so an icon named only by it stays hidden: a limit. A copy of an upgraded icon (cloneNode) carries the element's aria-hidden with no memory, so it is read as the page's.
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
/** What names an icon or reaches it from inside, and on the host also a role or a description. */
const INSIDE = '[aria-label]:not([aria-label=""]), [aria-labelledby], [title]:not([title=""]), img[alt]:not([alt=""]), [tabindex], a[href], button, input:not([type="hidden"])';
const HOST = `${INSIDE}, [role], [aria-describedby], [aria-description]`;
const NAMING = ['aria-label', 'aria-labelledby', 'aria-hidden', 'aria-describedby', 'aria-description', 'title', 'alt', 'tabindex', 'role', 'href', 'type'];
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** @type {string | ((name: string, weight: string) => string) | null} */
let source = PHOSPHOR;
/** @type {Set<string>} What was asked for, as weight/name: one request each, and a failed one is not retried. */
const asked = new Set();

/** The module source's specifier prefix: the package @affine-ui/icons, resolved by the page's import map or a bundler (no host, no version here). */
const MODULES = '@affine-ui/icons/';
/**
 * The folder of @affine-ui/icons beside the kit that `url` (a file two folders below the kit's root, as this one) belongs to, at the kit's version (D230):
 * a root named kit@<version> is read as icons@<version>, so @affine-ui/kit@0.46.0 on jsDelivr or unpkg finds @affine-ui/icons@0.46.0 there; one named kit
 * (node_modules/@affine-ui/kit, the repo's kit/) finds icons beside it; any other root (a file a bundle moved) a sibling folder named icons.
 * @param {string} url
 */
export const iconsBeside = (url) => {
  const root = new URL('../../', url), parts = root.pathname.split('/'), m = /^kit(@[^/]+)?$/.exec(parts.at(-2) ?? '');
  parts.splice(-2, 1, `icons${m?.[1] ?? ''}`);
  root.pathname = parts.join('/');
  return root.href;
};
/** This kit's icons folder; '' where import.meta.url is no URL (a bundle may leave it undefined, and a throw here would stop the whole bundle). */
const BESIDE = (() => { try { return iconsBeside(import.meta.url); } catch { return ''; } })();
/** @type {string | null} Where the modules are imported from, chosen at the first import: MODULES when the page's import map (or a bundler) resolves it, else BESIDE, else MODULES. */
let modulesAt = null;
const moduleBase = () => {
  if (modulesAt !== null) return modulesAt;
  let mapped = false;
  try { mapped = typeof import.meta.resolve === 'function' && !!import.meta.resolve(MODULES); } catch { /* no import map entry: a bare specifier does not resolve */ }
  return (modulesAt = mapped || !BESIDE ? MODULES : BESIDE);
};
/** Bumped by setIconSource: the draw effect reads it, so a change of source asks again for every icon not yet drawn. */
const sourceChanged = signal(0);

/**
 * Where an unregistered name is loaded from: a base URL (the file is base + name + '.svg', one file for every weight),
 * a function from a name and a weight to a URL (your own host, or another set's files), the string 'module' (the module
 * <weight>/<name>.js of @affine-ui/icons by import(), and no fetch: through the page's import map or a bundler when either resolves
 * @affine-ui/icons/, else from the folder beside the kit at its version, D230), or null to load nothing.
 * A change of source asks again for every icon not yet drawn; a drawn icon keeps its drawing.
 * @param {string | ((name: string, weight: string) => string) | null} next
 */
export const setIconSource = (next) => { source = next; asked.clear(); sourceChanged.value++; };

/** Imports one icon module and registers its d. Nothing else of the module is used. @param {string} name @param {string} weight */
const loadModule = (name, weight) => {
  // The weight alone is the key: the module is the file of that weight, and never drawn at another.
  if (asked.has(`${weight}/${name}`)) return;
  asked.add(`${weight}/${name}`);
  try {
    const spec = `${moduleBase()}${weight}/${name}.js`;
    import(/* @vite-ignore */ /* webpackIgnore: true */ spec).then((m) => {
      const d = m?.d;
      if (typeof d === 'string' && d && !(name in (registry.peek()[weight] ?? {}))) registerIcons({ [name]: d }, weight);
    }).catch(() => {});
  } catch { /* a specifier the engine refuses: nothing is drawn */ }
};

/** Fetches one icon and registers its path data. Only the d of each path is kept: fetched markup is never inserted. @param {string} name @param {string} weight */
const load = (name, weight) => {
  if (!source || !NAME.test(name)) return;
  if (source === 'module') return loadModule(name, weight);
  if (typeof fetch !== 'function') return;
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
  /** Whether the page owns the host's aria-hidden: one that is there and was not this element's write. */
  #own = false;
  /** Bumped when an attribute, a child or a text that can name the icon changes. */
  #named = signal(0);

  /** A record of aria-hidden that this element did not write is the page's, whatever its value, and so is its removal. @param {MutationRecord[]} records */
  #heard(records) {
    if (!records.some((r) => r.target === this && r.attributeName === 'aria-hidden')) return;
    this.#hid = false;
    this.#own = this.hasAttribute('aria-hidden');
  }

  /** Whether anything can name the icon or reach it: text, an alt, a label, a title, a tab stop, a role, a description. */
  #isNamed() {
    return !!(this.textContent?.trim()) || this.matches(HOST) || !!this.querySelector(INSIDE);
  }

  connected() {
    // At connect, an aria-hidden with no write of ours behind it is the page's (or a copy's: the limit in the manifest).
    // A reconnect after a write the page made while the icon was detached: what is there is no longer the element's own.
    if (this.#hid && this.getAttribute('aria-hidden') !== 'true') this.#hid = false;
    this.#own = this.hasAttribute('aria-hidden') && !this.#hid;
    const watch = this.observe(this, { attributes: true, attributeFilter: NAMING, childList: true, subtree: true, characterData: true }, (records) => { this.#heard(records); }, { count: this.#named }).observer;
    this.effect(() => {
      this.#named.value;
      this.#heard(watch.takeRecords());
      if (this.#own) return;
      if (this.#isNamed()) { if (this.#hid) { this.removeAttribute('aria-hidden'); this.#hid = false; } }
      else if (!this.#hid) { this.setAttribute('aria-hidden', 'true'); this.#hid = true; watch.takeRecords(); }
    });
    this.effect(() => {
      sourceChanged.value;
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
