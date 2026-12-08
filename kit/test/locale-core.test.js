import { settled, signal } from '../core/signals.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale, localeAt, langOf, LocaleContext } from '../core/locale.js';
import { stage, eq, test } from './harness.js';

// A provider element for the tests: its value is a signal a test writes, ended when it leaves.
class LProvider extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  source = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.source, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('l-provider', LProvider);

class LSays extends UIElement {
  static phrases = { hello: 'Hello, {name}', items: { default: { one: '{count} item', other: '{count} items' } }, fn: 'plain', own: 'base' };
  said = [];
  connected() { this.effect(() => { this.said.push(this.phrase('hello', { name: 'Ada' })); this.textContent = this.said.at(-1); }); }
}
define('l-says', LSays);
class LSaysMore extends LSays { static phrases = { own: 'derived', extra: 'Extra' }; }
define('l-says-more', LSaysMore);

const reset = () => { stage.innerHTML = ''; };

await test('locale: with no provider a phrase is the class default and localeAt gives the defaults', async () => {
  stage.innerHTML = '<div lang="fr"><l-says></l-says></div>';
  await settled();
  const el = stage.querySelector('l-says');
  eq(el.textContent, 'Hello, Ada', 'default text, whatever the lang');
  eq(el.phrase('items', { count: 1 }), '1 item', 'plural default one');
  eq(el.phrase('items', { count: 3 }), '3 items', 'plural default other');
  eq(localeAt(el), { phrases: {}, hourCycle: 'locale', weekStart: 1, numbers: 'plain', dates: 'iso' }, 'defaults');
  eq(el.locale.value === localeAt(el) || JSON.stringify(el.locale.value) === JSON.stringify(localeAt(el)), true, 'locale getter');
  eq(LocaleContext.name, 'locale', 'context');
  reset();
});

await test('locale: the nearest lang picks the table: fr-CA reads fr, an en island reads the default, "*" is any', async () => {
  stage.innerHTML = '<l-provider><div lang="fr"><l-says id="fr"></l-says></div><div lang="fr-CA"><l-says id="ca"></l-says></div><div lang="fr"><div lang="en"><l-says id="en"></l-says></div></div><div lang="de"><l-says id="de"></l-says></div></l-provider>';
  const p = stage.querySelector('l-provider');
  p.source.value = { phrases: { fr: { hello: 'Bonjour, {name}' }, '*': { hello: 'Hi {name}' }, en: { hello: 'Hello, {name}' } } };
  await settled(); await settled();
  const t = (id) => stage.querySelector('#' + id).textContent;
  eq([t('fr'), t('ca'), t('en'), t('de')], ['Bonjour, Ada', 'Bonjour, Ada', 'Hello, Ada', 'Hi Ada'], 'by language');
  eq(langOf(stage.querySelector('#ca')), 'fr-CA', 'langOf');
  reset();
});

await test('locale: nested providers merge key by key and format fields override', async () => {
  stage.innerHTML = '<l-provider id="outer"><l-provider id="inner"><div lang="fr"><l-says></l-says></div></l-provider></l-provider>';
  const outer = stage.querySelector('#outer'), inner = stage.querySelector('#inner'), says = stage.querySelector('l-says');
  outer.source.value = { weekStart: 0, numbers: 'locale', phrases: { fr: { hello: 'Salut {name}', own: 'outer own' } } };
  inner.source.value = { weekStart: 3, phrases: { fr: { own: 'inner own', other: 'x' } } };
  await settled(); await settled();
  const l = localeAt(says);
  eq([l.weekStart, l.numbers, l.dates, l.hourCycle], [3, 'locale', 'iso', 'locale'], 'formats');
  eq(l.phrases.fr, { hello: 'Salut {name}', own: 'inner own', other: 'x' }, 'phrases by key');
  eq(says.textContent, 'Salut Ada', 'outer key still read');
  eq(says.phrase('own'), 'inner own', 'inner wins');
  reset();
});

await test('locale: plural objects pick by category: one and other under en, few under pl; a markup-style table works', async () => {
  stage.innerHTML = '<l-provider><div lang="pl"><l-says id="pl"></l-says></div><div lang="en"><l-says id="en"></l-says></div></l-provider>';
  stage.querySelector('l-provider').source.value = { phrases: { pl: { items: { one: '{count} rzecz', few: '{count} rzeczy', other: '{count} rzeczy!' } }, en: { items: { one: 'a single {count}', other: 'many' } } } };
  await settled(); await settled();
  const pl = stage.querySelector('#pl'), en = stage.querySelector('#en');
  eq([pl.phrase('items', { count: 1 }), pl.phrase('items', { count: 3 }), pl.phrase('items', { count: 5 })], ['1 rzecz', '3 rzeczy', '5 rzeczy!'], 'pl');
  eq([en.phrase('items', { count: 1 }), en.phrase('items', { count: 2 })], ['a single 1', 'many'], 'en');
  reset();
});

await test('locale: a function entry receives the params and the language', async () => {
  stage.innerHTML = '<l-provider><div lang="fr-CA"><l-says></l-says></div></l-provider>';
  stage.querySelector('l-provider').source.value = { phrases: { fr: { fn: (params, lang) => `${params.n}|${lang}` } } };
  await settled(); await settled();
  eq(stage.querySelector('l-says').phrase('fn', { n: 7 }), '7|fr-CA', 'params and lang');
  reset();
});

await test('locale: a provider connected after its consumer is picked up, and a live change rewrites the phrase', async () => {
  stage.innerHTML = '<div lang="fr"><l-says></l-says></div>';
  await settled();
  const says = stage.querySelector('l-says');
  eq(says.textContent, 'Hello, Ada', 'before');
  const p = document.createElement('l-provider');
  p.source.value = { phrases: { fr: { hello: 'Bonjour {name}' } } };
  p.append(stage.firstElementChild);
  stage.append(p);
  await settled(); await settled();
  eq(says.textContent, 'Bonjour Ada', 'picked up late');
  p.source.value = { phrases: { fr: { hello: 'Salut {name}' } } };
  await settled();
  eq(says.textContent, 'Salut Ada', 'live change');
  eq(says.said.at(-1), 'Salut Ada', 'effect ran again');
  reset();
});

await test('locale: phrases merge down the class chain, an unknown key throws, and an unconnected element reads once', async () => {
  const more = document.createElement('l-says-more');
  eq([more.phrase('own'), more.phrase('hello', { name: 'B' }), more.phrase('extra')], ['derived', 'Hello, B', 'Extra'], 'merged');
  let message = '';
  try { more.phrase('nope'); } catch (e) { message = e.message; }
  eq(message, 'unknown phrase "nope"', 'unknown key');
  stage.append(more);
  await settled();
  let again = '';
  try { more.phrase('nope'); } catch (e) { again = e.message; }
  eq(again, 'unknown phrase "nope"', 'unknown key connected');
  reset();
});
