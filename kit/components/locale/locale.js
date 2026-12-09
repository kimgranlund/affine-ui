// @ts-check
/**
 * <ui-locale> <script type="application/json" data-part="phrases">{ "fr": { "previousMonth": "Mois précédent" } }</script> … </ui-locale>
 * The markup form of provideLocale (kit/core/locale.js): a scope that gives the kit's own words, in the page's languages, to every
 * element inside it. The table is the text of its first `script[data-part="phrases"]`: JSON, an object keyed by language tag or "*",
 * each a phrase key mapped to text with {param} holes, or to an object keyed by plural category. Markup holds no functions.
 * `hour-cycle` (inherit, locale, h12, h23), `week-start` (inherit, 0 to 6), `numbers` (inherit, plain, locale) and `dates` (inherit, iso, locale) give the clock, the first
 * weekday, the form of ui-number's text and the form of ui-date-picker's date text (D130: locale text is opt-in); inherit provides none.
 * The language is never this element's: it is the nearest `lang` of whoever reads a phrase. A table that does not parse, or does not
 * have that shape, provides no phrases (a locale above it still shows through). The text is followed when it is edited.
 */
import { UIElement } from '../../core/element.js';
import { provideLocale } from '../../core/locale.js';
import { computed, signal } from '../../core/signals.js';

/** @param {unknown} v */
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** A phrase's text: a string, or an object of strings by plural category. @param {unknown} v */
const isText = (v) => typeof v === 'string' || (isObject(v) && Object.values(/** @type {object} */ (v)).every((x) => typeof x === 'string'));

/** The phrases a JSON text holds, or none. @param {string} text @returns {Record<string, Record<string, any>>} */
export function parsePhrases(text) {
  try {
    const table = JSON.parse(text);
    if (!isObject(table)) return {};
    for (const lang of Object.values(table)) if (!isObject(lang) || !Object.values(lang).every(isText)) return {};
    return table;
  } catch { return {}; }
}

export class UILocale extends UIElement {
  static props = {
    hourCycle: { type: String, values: ['inherit', 'locale', 'h12', 'h23'], default: 'inherit', attribute: 'hour-cycle' },
    numbers: { type: String, values: ['inherit', 'plain', 'locale'], default: 'inherit' },
    dates: { type: String, values: ['inherit', 'iso', 'locale'], default: 'inherit' },
    weekStart: { type: String, values: ['inherit', '0', '1', '2', '3', '4', '5', '6'], default: 'inherit', attribute: 'week-start' },
  };

  /** @type {import('../../core/signals.js').Signal<{ phrases: Record<string, Record<string, any>> }>} */
  #table = signal({ phrases: {} });
  /** @type {AbortController | null} */
  #stop = null;
  /** @type {MutationObserver | null} */
  #observer = null;

  /** The text last read: a read of the same text changes nothing, so what the table's readers write inside this element cannot start another round. */
  #seen = /** @type {string | null} */ (null);

  #read() {
    const part = [...this.children].find((c) => c.localName === 'script' && c.getAttribute('data-part') === 'phrases');
    const json = part && /^application\/json\s*(;|$)/i.test(part.getAttribute('type') ?? '');
    const text = json ? part.textContent ?? '' : null;
    // Only the part's own text, type and children are watched below this element, never what the page holds: a reader inside renames its own parts,
    // and those writes must not come back here (see the filter in connected()).
    if (part && part !== this.#watched) { this.#watched = part; this.#observer?.observe(part, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['type'] }); }
    if (text === this.#seen) return;
    this.#seen = text;
    this.#table.value = { phrases: text === null ? {} : parsePhrases(text) };
  }

  /** @type {Element | null} */
  #watched = null;

  connected() {
    this.#stop = new AbortController();
    const self = /** @type {any} */ (this);
    // "inherit" provides nothing, so the locale above shows through; the table and the four formats are one value.
    const provided = computed(() => {
      const { hourCycle, weekStart, numbers, dates } = self;
      return { phrases: this.#table.value.phrases, ...(hourCycle !== 'inherit' ? { hourCycle } : {}), ...(weekStart !== 'inherit' ? { weekStart: Number(weekStart) } : {}), ...(numbers !== 'inherit' ? { numbers } : {}), ...(dates !== 'inherit' ? { dates } : {}) };
    });
    provideLocale(this, provided, this.#stop.signal);
    // The part may arrive after the element (a parser reaches it later), be replaced, or have its text edited by a script or an agent.
    // A child script that gains or loses data-part="phrases" (or its type) is a change of the table: its attributes are watched, and only a direct child's counts.
    // A characterData record is the part's own text (only the part is observed for it), whose parent is the script, not this element.
    this.#observer = new MutationObserver((records) => { if (records.some((r) => r.type === 'characterData' || r.target === this || r.target.parentNode === this)) this.#read(); });
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'data-part'] });
    this.#read();
  }

  disconnected() {
    this.#observer?.disconnect();
    this.#observer = null;
    this.#watched = null;
    this.#seen = null;
    this.#stop?.abort();
    this.#stop = null;
  }
}
