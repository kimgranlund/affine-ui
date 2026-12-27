// @ts-check
/**
 * locale.js: the page's locale for the kit's own words and formats. It imports context.js and signals.js only.
 *
 * A page provides it with provideLocale(); an element reads it with `this.phrase(key, params)` or `this.locale`
 * (element.js). The language is always the nearest `lang` (langOf); the kit ships English only, so a table
 * is something a page supplies. A page that provides nothing reads the defaults below, and a phrase is its
 * class's English default: exactly the text before this file existed.
 *
 * The value (every field optional):
 *   phrases   { [lang | "*"]: { [key]: string | { zero?, one?, two?, few?, many?, other } | (params, lang) => string } }
 *   hourCycle "locale" | "h12" | "h23"     weekStart 0 to 6 (0 Sunday)
 *   numbers   "plain" | "locale"           dates "iso" | "locale"
 * A provider inside another adds to it: phrases language by language and key by key, any other field overriding.
 *
 * A class declares a phrase as its English text, or `{ default, plural }`: `default` is a string, a plural
 * object or a function; `plural` names the param that picks the category (default `count`).
 * An entry that is none of a string, a plural object or a function is skipped as a missing key is; an invalid `lang` plural-selects by the browser's language.
 * Lookup: the exact tag, the tag with its subtags dropped, `"*"`, then the class default. `{name}` in a string is replaced
 * by the param; a function entry gets (params, lang) and its result is used as it is.
 */
import { createContext, consume, provide } from './context.js';
import { computed, isSignal, signal, untracked } from './signals.js';

/** @typedef {string | Record<string, string> | ((params: Record<string, unknown>, lang: string) => string)} PhraseText */
/** @typedef {{ phrases: Record<string, Record<string, PhraseText>>, hourCycle: 'locale' | 'h12' | 'h23', weekStart: number, numbers: 'plain' | 'locale', dates: 'iso' | 'locale' }} Locale */
/** @typedef {Partial<Locale>} LocaleInput */
/** @typedef {PhraseText | { default: PhraseText, plural?: string }} PhraseDeclaration */

/** @type {Locale} What nothing providing reads. */
export const LOCALE_DEFAULTS = Object.freeze({ phrases: Object.freeze({}), hourCycle: 'locale', weekStart: 1, numbers: 'plain', dates: 'iso' });

export const LocaleContext = createContext('locale', /** @type {Locale} */ (LOCALE_DEFAULTS));

/** @param {Locale} outer @param {LocaleInput} inner @returns {Locale} */
const merge = (outer, inner) => {
  /** @type {Record<string, Record<string, PhraseText>>} */
  const phrases = { ...outer.phrases };
  for (const [lang, table] of Object.entries(inner.phrases ?? {})) phrases[lang] = { ...phrases[lang], ...table };
  const { phrases: _, ...formats } = inner;
  const defined = Object.fromEntries(Object.entries(formats).filter(([, v]) => v !== undefined));
  return { ...outer, ...defined, phrases };
};

/**
 * Provides a locale from an element, over the one provided above it, until the signal aborts.
 * @param {Element} el @param {LocaleInput | import('./signals.js').Signal<LocaleInput>} value @param {AbortSignal} until
 * @returns {import('./signals.js').Signal<Locale>} The merged value its descendants read.
 */
export function provideLocale(el, value, until) {
  const above = consume(el, LocaleContext, until);
  const own = isSignal(value) ? value : signal(value);
  const merged = computed(() => merge(above.value, own.value));
  return provide(el, LocaleContext, merged, until);
}

/** Whether a tag is a well-formed language tag (`en_US`, `en-` and `x y` are not). @param {string} tag */
const validTag = (tag) => { try { Intl.getCanonicalLocales(tag); return true; } catch { return false; } };

/** The nearest `lang` above a node; empty or an invalid tag is unknown, so the browser's language. @param {Node | null} node */
export const langOf = (node) => {
  const el = node && node.nodeType !== 1 ? node.parentElement : /** @type {Element | null} */ (node);
  const tag = el?.closest('[lang]')?.getAttribute('lang');
  return (tag && validTag(tag) ? tag : '') || navigator.language || 'en';
};

/** A one-time read of the locale in force at a node: no subscription, no provider kept. @param {Node} node @returns {Locale} */
export function localeAt(node) {
  const el = node.nodeType === 1 ? /** @type {Element} */ (node) : node.parentElement;
  if (!el) return LOCALE_DEFAULTS;
  const stop = new AbortController();
  try { return untracked(() => consume(el, LocaleContext, stop.signal).value); } finally { stop.abort(); }
}

/** @param {PhraseDeclaration} d @returns {{ text: PhraseText, plural: string }} */
const declared = (d) => (typeof d === 'object' && d !== null && 'default' in d ? { text: d.default, plural: d.plural ?? 'count' } : { text: /** @type {PhraseText} */ (d), plural: 'count' });

/** The tables to try for a language, most specific first. @param {string} lang */
const tags = (lang) => {
  const parts = lang.split('-');
  const out = [];
  for (let n = parts.length; n > 0; n--) out.push(parts.slice(0, n).join('-').toLowerCase());
  return out;
};

/** Plural rules for a language; an invalid tag reads the browser's language. @param {string} lang */
const pluralRules = (lang) => {
  try { return new Intl.PluralRules(lang); } catch { return new Intl.PluralRules(navigator.language || 'en'); }
};

/**
 * The text of a phrase under a locale and a language.
 * @param {Locale} locale @param {string} lang @param {string} key @param {Record<string, unknown> | undefined} params
 * @param {Record<string, PhraseDeclaration>} defaults The class's phrases.
 */
export function phraseIn(locale, lang, key, params, defaults) {
  if (!Object.hasOwn(defaults, key)) throw new Error(`unknown phrase "${key}"`);
  const { text: base, plural } = declared(defaults[key]);
  const p = params ?? {};
  /** @param {PhraseText | undefined} entry @returns {string | null} */
  const read = (entry) => {
    if (entry === undefined) return null;
    if (typeof entry === 'function') return String(entry(p, lang));
    let text = entry;
    if (typeof entry === 'object' && entry !== null) {
      const n = Number(p[plural]);
      text = entry[pluralRules(lang).select(n)] ?? entry.other;
    }
    if (typeof text !== 'string') return null;
    return text.replace(/\{(\w+)\}/g, (hole, name) => (Object.hasOwn(p, name) ? String(p[name]) : hole));
  };
  const tables = Object.entries(locale.phrases).map(([tag, table]) => /** @type {[string, Record<string, PhraseText>]} */ ([tag.toLowerCase(), table]));
  for (const tag of [...tags(lang), '*']) {
    for (const [name, table] of tables) {
      if (name !== tag || !Object.hasOwn(table, key)) continue;
      const text = read(table[key]);
      if (text !== null) return text;
    }
  }
  return read(base) ?? '';
}

/** A one-time phrase at a node. @param {Node} node @param {string} key @param {Record<string, unknown> | undefined} params @param {Record<string, PhraseDeclaration>} defaults */
export const phraseAt = (node, key, params, defaults) => phraseIn(localeAt(node), langOf(node), key, params, defaults);
