// Tests of ui-locale (kit/components/locale): the markup form of provideLocale (docs/loops/locale/plan.md, P4; D127).
// The consumers are real: the calendar's month controls are named by phrases; a small test element reads a plural phrase.
import '../components/locale/locale.define.js';
import '../components/calendar/calendar.define.js';
import '../components/date-picker/date-picker.define.js';
import '../components/number/number.define.js';
import '../components/input/input.define.js';
import '../components/textarea/textarea.define.js';
import '../components/carousel/carousel.define.js';
import '../components/upload/upload.define.js';
import { UIElement, define } from '../core/element.js';
import { settled, signal } from '../core/signals.js';
import { provideLocale } from '../core/locale.js';
import { eq, test, mount, px, soon, drive, wait, form, data, typed, press, textOf } from './harness.js';

class LocaleSays extends UIElement {
  static phrases = { items: { default: { one: '{count} item', other: '{count} items' } } };
  connected() { this.effect(() => { this.textContent = this.phrase('items', { count: Number(this.getAttribute('count')) }); }); }
}
define('locale-says', LocaleSays);
class LocaleCounts extends UIElement {
  runs = 0;
  connected() { this.effect(() => { void this.locale.value; this.runs++; }); }
}
define('locale-counts', LocaleCounts);

const table = (json) => `<script type="application/json" data-part="phrases">${typeof json === 'string' ? json : JSON.stringify(json)}</script>`;
const FR = { fr: { previousMonth: 'Mois précédent', nextMonth: 'Mois suivant' } };
const cal = (lang = 'fr') => `<div lang="${lang}"><ui-calendar aria-label="Jour" value="2026-11-18"></ui-calendar></div>`;
const names = (root, i = 0) => { const c = root.querySelectorAll('ui-calendar')[i]; return [c.querySelector('[data-part="prev"]').getAttribute('aria-label'), c.querySelector('[data-part="next"]').getAttribute('aria-label')]; };

await test('ui-locale geometry at 10, 14 and 22px: it draws no box, and a calendar inside it is as wide and as tall as outside it', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px"><ui-locale>${table(FR)}${cal()}</ui-locale><div id="out">${cal()}</div></div>`);
    const loc = root.querySelector('ui-locale');
    eq([getComputedStyle(loc).display, loc.getClientRects().length], ['contents', 0], `${F}px: display: contents draws no box`);
    const inside = root.querySelector('ui-locale ui-calendar').getBoundingClientRect(), outside = root.querySelector('#out ui-calendar').getBoundingClientRect();
    eq([inside.width, inside.height], [outside.width, outside.height], `${F}px: a calendar's box is the same inside it`);
    eq(px(root.querySelector('ui-locale ui-calendar'), 'paddingLeft'), px(root.querySelector('#out ui-calendar'), 'paddingLeft'), `${F}px: same padding`);
  }
});

await test('ui-locale: a table in the markup gives the kit\'s words in French, English stays English, an author\'s own name is kept', async () => {
  const root = await mount(`<ui-locale>${table(FR)}${cal('fr')}${cal('en')}<div lang="fr"><ui-calendar aria-label="Jour"><span data-part="prev" role="button" aria-label="Retour"></span></ui-calendar></div></ui-locale>`);
  eq(names(root, 0), ['Mois précédent', 'Mois suivant'], 'fr');
  eq(names(root, 1), ['Previous month', 'Next month'], 'en: the class default');
  eq(names(root, 2)[0], 'Retour', 'an author\'s own name is kept');
});

await test('ui-locale: a locale inside another merges key by key, the inner winning', async () => {
  const root = await mount(`<ui-locale>${table(FR)}<div lang="fr"><ui-locale>${table({ fr: { nextMonth: 'Mois prochain' } })}<ui-calendar aria-label="Jour"></ui-calendar></ui-locale><ui-calendar aria-label="Jour"></ui-calendar></div></ui-locale>`);
  eq(names(root, 0), ['Mois précédent', 'Mois prochain'], 'inside both: the outer key kept, the inner overrides one');
  eq(names(root, 1), ['Mois précédent', 'Mois suivant'], 'beside the inner one: the outer table alone');
});

await test('ui-locale: an edited table updates the names, a table added after the element is read, and removing it takes the words back', async () => {
  const root = await mount(`<ui-locale>${cal('fr')}</ui-locale>`);
  eq(names(root), ['Previous month', 'Next month'], 'no table yet');
  root.insertAdjacentHTML('afterbegin', table(FR));
  await soon();
  eq(names(root), ['Mois précédent', 'Mois suivant'], 'a table that arrives later');
  root.querySelector('script').textContent = JSON.stringify({ fr: { previousMonth: 'Avant', nextMonth: 'Après' } });
  await soon();
  eq(names(root), ['Avant', 'Après'], 'edited text');
  root.querySelector('script').remove();
  await soon();
  eq(names(root), ['Previous month', 'Next month'], 'removed');
});

await test('ui-locale: a table that does not parse, or has the wrong shape, provides nothing', async () => {
  for (const bad of ['{"fr":{"nextMonth":"Suivant",}}', '[1]', '{"fr":"x"}', '{"fr":{"nextMonth":3}}', '']) {
    const root = await mount(`<ui-locale>${table(bad)}${cal()}</ui-locale>`);
    eq(names(root), ['Previous month', 'Next month'], `provides nothing: ${bad}`);
  }
  const typed = await mount(`<ui-locale><script type="text/plain" data-part="phrases">${JSON.stringify(FR)}</script>${cal()}</ui-locale>`);
  eq(names(typed)[0], 'Previous month', 'a script that is not application/json');
  const outer = await mount(`<ui-locale>${table(FR)}<ui-locale>${table('{bad')}<div lang="fr"><ui-calendar aria-label="Jour"></ui-calendar></div></ui-locale></ui-locale>`);
  eq(names(outer), ['Mois précédent', 'Mois suivant'], 'a bad inner table leaves the outer one showing through');
});

await test('ui-locale: a plural phrase is chosen from a markup table by the language\'s rules', async () => {
  const root = await mount(`<ui-locale>${table({ fr: { items: { one: '{count} élément', other: '{count} éléments' } }, '*': { items: { other: '{count} x' } } })}<div lang="fr"><locale-says count="0"></locale-says><locale-says count="1"></locale-says><locale-says count="2"></locale-says></div><div lang="de"><locale-says count="2"></locale-says></div></ui-locale>`);
  const t = [...root.querySelectorAll('locale-says')].map((e) => e.textContent);
  eq(t, ['0 élément', '1 élément', '2 éléments', '2 x'], 'fr plural one covers 0 and 1; "*" is any other language');
});

await test('ui-locale: leaving the document stops it providing, and it comes back when added again', async () => {
  const root = await mount(`<div><ui-locale>${table(FR)}${cal()}</ui-locale></div>`);
  const loc = root.firstElementChild;
  loc.remove(); await settled();
  root.append(loc); await soon();
  eq(names(root), ['Mois précédent', 'Mois suivant'], 'a reconnected locale provides again');
});

// P10: the clock and the week start (docs/loops/locale/plan.md; D87, D127, D130).
const first = (root, i = 0) => root.querySelectorAll('ui-calendar')[i].querySelector('[data-part="weekday"]').getAttribute('aria-label');
const timeText = (root, i = 0) => root.querySelectorAll('ui-date-picker')[i].querySelector('[data-part="text"]').textContent;
const time = (lang = 'en', attrs = '') => `<div lang="${lang}"><ui-date-picker aria-label="At" mode="time" value="21:30"${attrs}></ui-date-picker></div>`;
const week = (attrs = '') => `<div lang="en"><ui-calendar aria-label="Jour" value="2026-11-18"${attrs}></ui-calendar></div>`;

await test('ui-locale clock and week start: with no provider the time is 9:30 PM under en, 21:30 under fr, and Monday is first', async () => {
  const root = await mount(`<div>${time('en')}${time('fr')}${time('ko')}${week()}</div>`);
  eq([timeText(root, 0), timeText(root, 1), timeText(root, 2), first(root)], ['9:30 PM', '21:30', '오후 9:30', 'Monday'], 'today\'s clock and week');
  const inherit = await mount(`<ui-locale>${time('en')}${week()}</ui-locale>`);
  eq([timeText(inherit), first(inherit)], ['9:30 PM', 'Monday'], 'a locale that sets neither provides neither');
});

await test('ui-locale clock: hour-cycle h23 shows 21:30 under en, h12 shows 9:30 PM under fr and de, locale is the language\'s own', async () => {
  const h23 = await mount(`<ui-locale hour-cycle="h23">${time('en')}${time('ko')}</ui-locale>`);
  eq([timeText(h23, 0), timeText(h23, 1)], ['21:30', '21:30'], 'h23');
  const h12 = await mount(`<ui-locale hour-cycle="h12">${time('fr')}${time('de')}</ui-locale>`);
  eq([timeText(h12, 0), timeText(h12, 1)].map((t) => t.replace(/\s/g, ' ')), ['9:30 PM', '9:30 PM'], 'h12');
  const own = await mount(`<ui-locale hour-cycle="locale">${time('en')}${time('fr')}</ui-locale>`);
  eq([timeText(own, 0), timeText(own, 1)], ['9:30 PM', '21:30'], 'locale');
  const typed = await mount(`<ui-locale hour-cycle="h23">${time('en')}</ui-locale>`);
  const el = typed.querySelector('ui-date-picker');
  el.value = ''; el.focus(); await drive([{ type: '08:15' }]); await settled();
  eq([el.value, el.validity.valid], ['08:15', true], 'ISO is typed and read under h23');
  eq(el.querySelector('[data-part="text"]').textContent, '08:15', 'shown as typed');
  const bad = await mount(`<ui-locale hour-cycle="h23">${time('en')}</ui-locale>`);
  const b = bad.querySelector('ui-date-picker'); b.value = ''; b.focus(); await drive([{ type: '9:30 PM' }]); await settled();
  eq(b.validity.badInput, true, 'a 12-hour text is no time under h23');
  eq(b.value, '9:30 PM', 'the value is the text as it is');
  const stored = await mount(`<ui-locale hour-cycle="h12">${time('en')}</ui-locale>`);
  const st = stored.querySelector('ui-date-picker');
  st.value = '9:30 PM';
  eq([st.value, st.validity.valid], ['21:30', true], 'a time written in the 12-hour form is kept as ISO under h12');
  st.value = '9:30 PM';
});

await test('ui-locale clock: the nearer provider wins, and an element\'s clock follows a live change of hour-cycle', async () => {
  const root = await mount(`<ui-locale hour-cycle="h23">${time('en')}<ui-locale hour-cycle="h12">${time('de')}</ui-locale><ui-locale>${time('en')}</ui-locale></ui-locale>`);
  eq([timeText(root, 0), timeText(root, 1).replace(/\s/g, ' '), timeText(root, 2)], ['21:30', '9:30 PM', '21:30'], 'inner h12, inherit leaves the outer h23');
  const live = await mount(`<ui-locale>${time('en')}</ui-locale>`);
  const loc = live, el = live.querySelector('ui-date-picker');
  eq(timeText(live), '9:30 PM', 'before');
  loc.setAttribute('hour-cycle', 'h23'); await soon();
  eq([timeText(live), el.value], ['21:30', '21:30'], 'h23 applies live; the value is the same');
  loc.setAttribute('hour-cycle', 'h12'); await soon();
  eq(timeText(live), '9:30 PM', 'and back');
  loc.removeAttribute('hour-cycle'); loc.setAttribute('hour-cycle', 'h23'); await soon();
  loc.setAttribute('hour-cycle', 'x'); await soon();
  eq(timeText(live), '9:30 PM', 'an unknown value reads as inherit');
  loc.setAttribute('hour-cycle', 'h23'); await soon();
  eq([timeText(live), el.value], ['21:30', '21:30'], 'and h23 again after an unknown value');
});

await test('ui-locale clock: a change of the clock reads the value again, so a control is never valid with a value that is not ISO (a live change, and a value read before its provider)', async () => {
  const f = await form(`<ui-locale id="L" hour-cycle="h23"><div lang="en"><ui-date-picker aria-label="At" name="at" mode="time" required></ui-date-picker></div></ui-locale>`);
  const el = f.querySelector('ui-date-picker'), loc = f.querySelector('ui-locale'), seen = [];
  for (const n of ['beforechange', 'input', 'change']) el.addEventListener(n, () => seen.push(n));
  el.focus(); await drive([{ type: '9:30 PM' }]); textOf(el).blur(); await settled();
  eq([el.value, el.validity.badInput, data(f).at], ['9:30 PM', true, '9:30 PM'], 'under h23 a 12-hour text is no time: bad input, the text is the value');
  seen.length = 0;
  loc.setAttribute('hour-cycle', 'h12'); await soon();
  eq([el.value, el.validity.valid, data(f).at, timeText(f)], ['21:30', true, '21:30', '9:30 PM'], 'h12 reads it: ISO value, valid, submitted as ISO, shown in the new clock');
  eq(seen, [], 'the clock changing is no edit: nothing fires');
  loc.setAttribute('hour-cycle', 'h23'); await soon();
  eq([el.value, timeText(f)], ['21:30', '21:30'], 'and back: the ISO value shows in h23');
  // While the person types: the value is read at once, the text is rewritten when focus leaves.
  el.value = ''; el.focus(); await drive([{ type: '10:15 PM' }]);
  eq(el.value, '10:15 PM', 'typing under h23: still the text');
  loc.setAttribute('hour-cycle', 'h12'); await soon();
  eq([el.value, el.validity.valid, timeText(f)], ['22:15', true, '10:15 PM'], 'while typing: the value is read at once and the text is left');
  textOf(el).blur(); await settled();
  eq([el.value, timeText(f)], ['22:15', '10:15 PM'], 'and at focusout it shows the clock\'s form');
  // Read before a provider: built apart from the page, so no provider is reached when the value is read; connected under h12, it is read again.
  const apart = document.createElement('div');
  apart.innerHTML = '<ui-locale hour-cycle="h12"><div lang="fr"><ui-date-picker aria-label="At" mode="time" value="9:30 PM"></ui-date-picker></div></ui-locale>';
  const late = apart.querySelector('ui-date-picker');
  eq(late.value, '9:30 PM', 'read with no provider reached: fr is the 24-hour clock, so the text stays');
  f.append(apart); await soon();
  eq([late.value, late.validity.valid, timeText(apart).replace(/\s/g, ' ')], ['21:30', true, '9:30 PM'], 'connected under h12: read again as ISO');
});

await test('ui-locale clock: a date picker built apart from the page reads its value by the lang it has, as one time and no more', async () => {
  const apart = document.createElement('div');
  apart.innerHTML = '<div lang="en"><ui-date-picker aria-label="At" mode="time" value="9:30 PM"></ui-date-picker></div><div lang="fr"><ui-date-picker aria-label="At" mode="time" value="9:30 PM"></ui-date-picker></div>';
  const [en, fr] = apart.querySelectorAll('ui-date-picker');
  eq([en.value, fr.value], ['21:30', '9:30 PM'], 'not connected: en reads the 12-hour form, fr leaves it');
});

await test('ui-locale: the clock and the week reach a real calendar and picker through provideLocale, and follow a live change', async () => {
  const root = await mount(`<div><div lang="fr"><ui-date-picker aria-label="At" mode="time" value="21:30"></ui-date-picker></div>${week()}</div>`);
  const state = signal({ phrases: {}, hourCycle: 'h12', weekStart: 0 });
  const stop = new AbortController();
  provideLocale(root, state, stop.signal);
  await soon();
  eq([timeText(root).replace(/\s/g, ' '), first(root, 1)], ['9:30 PM', 'Sunday'], 'h12 and Sunday first');
  state.value = { phrases: {}, hourCycle: 'h23', weekStart: 3 };
  await soon();
  eq([timeText(root), first(root, 1)], ['21:30', 'Wednesday'], 'h23 and Wednesday first');
  stop.abort();
});

await test('ui-locale week start: week-start 0 puts Sunday first, an element\'s own attribute wins, a live change redraws', async () => {
  const root = await mount(`<ui-locale week-start="0">${week()}${week(' week-start="3"')}${week(' week-start="1"')}<ui-locale week-start="6">${week()}</ui-locale></ui-locale>`);
  eq([0, 1, 2, 3].map((i) => first(root, i)), ['Sunday', 'Wednesday', 'Monday', 'Saturday'], 'locale 0; own 3; own 1 pins Monday; the inner locale 6');
  const live = await mount(`<ui-locale>${week()}</ui-locale>`);
  const loc = live;
  eq(first(live), 'Monday', 'before');
  loc.setAttribute('week-start', '5'); await soon();
  eq(first(live), 'Friday', 'a live change');
  loc.setAttribute('week-start', '9'); await soon();
  eq(first(live), 'Monday', 'an unknown value reads as inherit');
  loc.setAttribute('week-start', '0'); await soon();
  const cal = live.querySelector('ui-calendar');
  cal.setAttribute('week-start', '2'); await soon();
  eq(first(live), 'Tuesday', 'an own attribute added later wins');
  cal.removeAttribute('week-start'); await soon();
  eq(first(live), 'Sunday', 'and removed, the locale shows again');
});

await test('ui-locale: inherit provides nothing and locale provides the language\'s own, for the week and the clock, inside an outer provider', async () => {
  const w = await mount(`<ui-locale week-start="0"><ui-locale>${week()}</ui-locale><ui-locale week-start="inherit">${week()}</ui-locale></ui-locale>`);
  eq([first(w, 0), first(w, 1)], ['Sunday', 'Sunday'], 'a bare inner locale and week-start="inherit" leave the outer Sunday');
  const c = await mount(`<div><ui-locale hour-cycle="h23"><ui-locale hour-cycle="locale">${time('en')}${time('fr')}</ui-locale></ui-locale><ui-locale hour-cycle="h12"><ui-locale hour-cycle="locale">${time('fr')}</ui-locale></ui-locale></div>`);
  eq([timeText(c, 0), timeText(c, 1), timeText(c, 2)], ['9:30 PM', '21:30', '21:30'], 'hour-cycle="locale" inside h23 or h12 is the language\'s own: en 12-hour, fr 24-hour');
});

await test('ui-locale week start: the arrow keys, Home and End follow the week that starts on Sunday', async () => {
  const root = await mount(`<ui-locale week-start="0">${week()}</ui-locale>`);
  const cal = root.querySelector('ui-calendar'), at = () => document.activeElement?.getAttribute('data-date');
  const press = async (key) => { await drive([{ press: key }]); await wait(0); };
  cal.querySelector('[data-date="2026-11-18"]').focus();
  await press('ArrowRight'); eq(at(), '2026-11-19', 'right');
  await press('ArrowDown'); eq(at(), '2026-11-26', 'down is a week on');
  await press('ArrowLeft'); eq(at(), '2026-11-25', 'left');
  await press('Home'); eq(at(), '2026-11-22', 'Home is the Sunday');
  await press('End'); eq(at(), '2026-11-28', 'End is the Saturday');
  await press('ArrowUp'); eq(at(), '2026-11-21', 'up is a week back');
});

await test('ui-locale week start: a date picker passes its own week-start to its calendar only, else the calendar reads the locale', async () => {
  const root = await mount(`<ui-locale week-start="0"><div lang="en"><ui-date-picker aria-label="A"></ui-date-picker><ui-date-picker aria-label="B" week-start="3"></ui-date-picker></div></ui-locale>`);
  const [a, b] = root.querySelectorAll('ui-date-picker');
  const cal = (el) => el.querySelector('ui-calendar');
  eq([cal(a).getAttribute('week-start'), cal(b).getAttribute('week-start')], [null, '3'], 'attributes passed on');
  eq([cal(a).querySelector('[data-part="weekday"]').getAttribute('aria-label'), cal(b).querySelector('[data-part="weekday"]').getAttribute('aria-label')], ['Sunday', 'Wednesday'], 'first columns');
});

// P11: number text in the locale (docs/loops/locale/plan.md; D127, D130). The text is the language's; the value stays canonical.
const num = (lang, attrs = '', value = '2.5') => `<div lang="${lang}"><ui-number aria-label="Width" name="w" value="${value}"${attrs}></ui-number></div>`;
const textOfNum = (root, i = 0) => root.querySelectorAll('ui-number')[i].querySelector('[data-part="text"]');
const shown = (root, i = 0) => textOfNum(root, i).textContent;
const events = (el) => { const log = []; for (const n of ['beforechange', 'input', 'change']) el.addEventListener(n, (e) => { if (e.target === el) log.push(n === 'beforechange' ? `${n}:${e.detail.value}` : `${n}:${el.value}`); }); return log; };
const onlyNum = async (attrs, lang = 'de', value = '2.5', locale = ' numbers="locale"') => { const f = await form(`<ui-locale${locale}>${num(lang, attrs, value)}</ui-locale>`); return [f, f.querySelector('ui-number')]; };

await test('ui-locale numbers: with no provider, a bare ui-locale, an unknown value, de without the opt-in, and plain inside locale, the text is the value', async () => {
  const root = await mount(`<div>${num('de')}${num('fr', '', '-0.5')}<ui-locale>${num('de')}</ui-locale><ui-locale numbers="x">${num('de')}</ui-locale><ui-locale numbers="plain">${num('de')}</ui-locale><ui-locale numbers="locale"><ui-locale numbers="plain">${num('de')}</ui-locale></ui-locale></div>`);
  eq([0, 1, 2, 3, 4, 5].map((i) => shown(root, i)), ['2.5', '-0.5', '2.5', '2.5', '2.5', '2.5'], 'no comma anywhere');
  eq([0, 2, 5].map((i) => textOfNum(root, i).getAttribute('aria-valuetext')), [null, null, null], 'no aria-valuetext');
  const el = root.querySelector('ui-number'); el.value = ''; el.focus(); await drive([{ type: '3,75' }]); await settled();
  eq([el.value, el.validity.badInput], ['3,75', true], 'a comma is no number without the opt-in');
  const en = await mount(`<ui-locale numbers="locale">${num('en')}</ui-locale>`);
  eq(shown(en), '2.5', 'en reads as it always did');
});

await test('ui-locale numbers: under de, fr and sv the box shows the language\'s signs and the value, form value and aria-valuenow stay canonical; nothing is rounded or grouped', async () => {
  const f = await form(`<ui-locale numbers="locale">${num('de', ' step="0.5"')}${num('fr', '', '-0.5')}${num('sv', '', '-1.5')}${num('de', '', '1.50')}${num('de', '', '0.1234567')}${num('de', '', '1234567.5')}${num('de', '', '1e-7')}${num('de', '', 'abc')}${num('de', '', '.5')}${num('de', '', '5.')}</ui-locale>`);
  const els = [...f.querySelectorAll('ui-number')];
  eq(els.map((_, i) => shown(f, i)), ['2,5', '-0,5', '\u22121,5', '1,50', '0,1234567', '1234567,5', '1e-7', 'abc', ',5', '5,'], 'the decimal comma and the language\'s minus; "1.50" keeps its zero; no group sign; text that is no canonical decimal shows as it is');
  eq(els.map((e) => e.value), ['2.5', '-0.5', '-1.5', '1.50', '0.1234567', '1234567.5', '1e-7', 'abc', '.5', '5.'], 'the values are canonical');
  eq([textOfNum(f, 0).getAttribute('aria-valuenow'), textOfNum(f, 0).getAttribute('aria-valuetext'), textOfNum(f, 6).getAttribute('aria-valuetext')], ['2.5', '2,5', null], 'aria-valuetext when the text differs; none when it does not');
  eq(new FormData(f).getAll('w')[0], '2.5', 'the form gets the canonical value');
  const under = await form(`<ui-locale numbers="locale"><div lang="de"><ui-number aria-label="W" min="2.5" max="7.5" value="1"></ui-number><ui-number aria-label="W" min="2.5" max="7.5" value="9"></ui-number></div></ui-locale>`);
  const [lo, hi] = under.querySelectorAll('ui-number');
  eq([lo.validationMessage, hi.validationMessage], ['Please enter 2,5 or more.', 'Please enter 7,5 or less.'], 'the message\'s numbers are shown in the language\'s form');
});

await test('ui-locale numbers: typing in the language\'s form commits the canonical value; a point is read as a point; a group sign is bad input', async () => {
  const [f, el] = await onlyNum('', 'de', '');
  const log = events(el);
  await typed(el, '3,75');
  eq([el.value, shown(f), data(f).w, log], ['3.75', '3,75', '3.75', ['beforechange:3', 'input:3', 'beforechange:3.', 'input:3.', 'beforechange:3.7', 'input:3.7', 'beforechange:3.75', 'input:3.75']], 'value, text and form value; every beforechange and input carries the canonical value');
  textOfNum(f).blur(); await settled();
  eq([log.at(-1), log.filter((x) => x.startsWith('change')).length], ['change:3.75', 1], 'one change, canonical');
  const [g, e2] = await onlyNum('', 'de', '');
  const l2 = events(e2);
  await typed(e2, '3.75');
  eq([e2.value, shown(g), e2.validity.valid], ['3.75', '3.75', true], 'a point is a decimal point in every language');
  const before = l2.length;
  textOfNum(g).blur(); await settled();
  eq([shown(g), e2.value, l2.slice(before)], ['3,75', '3.75', ['change:3.75']], 'at focusout the text is rewritten in the language\'s form, and only the commit fires');
  for (const bad of ['1.234,5', '1,234.5', '1 234,5', '1,2,3']) {
    const [h, e3] = await onlyNum('', 'de', '');
    await typed(e3, bad);
    eq([e3.value, e3.validity.badInput], [bad, true], `${bad}: no group sign is read`);
    textOfNum(h).blur(); await settled();
  }
  const [h, e4] = await onlyNum('', 'en', '');
  await typed(e4, '1,234');
  eq([e4.value, e4.validity.badInput], ['1,234', true], 'under en a comma is a group sign and is not read');
  const [s, e5] = await onlyNum('', 'sv', '');
  await typed(e5, '\u22123,5');
  eq([e5.value, e5.validity.valid], ['-3.5', true], 'the language\'s own minus is read');
  const [w, e6] = await onlyNum('', 'de', '');
  await typed(e6, '-3,5');
  eq(e6.value, '-3.5', 'and so is the ASCII hyphen');
  const [sp, e7] = await onlyNum('', 'de', '');
  await typed(e7, ' 2,5 ');
  textOfNum(sp).blur(); await settled();
  eq([e7.value, shown(sp)], [' 2.5 ', ' 2,5 '], 'outer white space is kept both ways');
});

await test('ui-locale numbers: the arrow keys step by the canonical value and keep the language\'s text; Shift steps by ten', async () => {
  const [f, el] = await onlyNum(' step="1"', 'de', '3.75');
  const log = events(el);
  el.focus(); await drive([{ press: 'ArrowUp' }]); await settled();
  eq([el.value, shown(f), log], ['4.75', '4,75', ['beforechange:4.75', 'input:4.75', 'change:4.75']], 'up');
  await drive([{ press: 'Shift+ArrowDown' }]); await settled();
  eq([el.value, shown(f)], ['-5.25', '-5,25'], 'Shift down by ten, past zero');
  const sv = await onlyNum('', 'sv', '0.5'); sv[1].focus(); await drive([{ press: 'ArrowDown' }]); await settled();
  eq([sv[1].value, shown(sv[0])], ['-0.5', '\u22120,5'], 'the language\'s minus after a step');
});

await test('ui-locale numbers: a write takes the canonical form only: locale text written is kept, invalid, and stays so through focus, blur and a live change', async () => {
  const [f, el] = await onlyNum('', 'de', '');
  el.value = '1,5'; await settled();
  eq([el.value, shown(f), el.validity.badInput], ['1,5', '1,5', true], 'the property');
  el.focus(); textOfNum(f).blur(); await settled();
  eq([el.value, shown(f), el.validity.badInput], ['1,5', '1,5', true], 'a focus and blur with no edit keeps it');
  const loc = f.querySelector('ui-locale');
  loc.setAttribute('numbers', 'plain'); await soon(); loc.setAttribute('numbers', 'locale'); await soon();
  eq([el.value, shown(f), el.validity.badInput], ['1,5', '1,5', true], 'and a live change');
  el.value = '1.5'; await settled();
  eq([el.value, shown(f), el.validity.valid], ['1.5', '1,5', true], 'canonical text shows in the language\'s form');
  const g = await onlyNum('', 'de', '1,5');
  eq([g[1].value, shown(g[0]), g[1].validity.badInput], ['1,5', '1,5', true], 'the value attribute');
  const [h, e2] = await onlyNum('', 'de', '');
  eq([e2.setValue('1,5'), e2.value, shown(h), e2.validity.badInput], [true, '1,5', '1,5', true], 'setValue');
  eq([e2.setValue('1.25'), e2.value, shown(h)], [true, '1.25', '1,25'], 'setValue of canonical text');
  const log = events(e2); e2.setValue('2.5');
  eq(log, ['beforechange:2.5', 'input:2.5', 'change:2.5'], 'an agent\'s write carries the canonical value');
});

await test('ui-locale numbers: a live change of the provider shows the text again, except while the person is typing, and then at focusout, in both directions', async () => {
  const f = await form(`<ui-locale>${num('de')}</ui-locale>`);
  const loc = f.querySelector('ui-locale'), el = f.querySelector('ui-number'), log = events(el);
  eq(shown(f), '2.5', 'before');
  loc.setAttribute('numbers', 'locale'); await soon();
  eq([shown(f), el.value, textOfNum(f).getAttribute('aria-valuetext')], ['2,5', '2.5', '2,5'], 'locale applies');
  loc.setAttribute('numbers', 'plain'); await soon();
  eq([shown(f), textOfNum(f).getAttribute('aria-valuetext')], ['2.5', null], 'plain again');
  loc.removeAttribute('numbers'); loc.setAttribute('numbers', 'locale'); await soon();
  eq(log, [], 'the changes fire nothing');
  el.focus(); await settled();
  loc.setAttribute('numbers', 'plain'); await soon();
  eq([shown(f), el.value], ['2,5', '2.5'], 'focused: the text waits');
  textOfNum(f).blur(); await settled();
  eq([shown(f), el.value, log], ['2.5', '2.5', []], 'and is rewritten at focusout, with nothing fired (a text that no longer reads as the value too)');
  el.focus(); await settled();
  loc.setAttribute('numbers', 'locale'); await soon();
  eq(shown(f), '2.5', 'focused: waits the other way');
  textOfNum(f).blur(); await settled();
  eq([shown(f), log], ['2,5', []], 'rewritten at focusout');
  const lang = await mount(`<ui-locale numbers="locale"><div lang="de"><ui-number aria-label="W" value="2.5"></ui-number></div><div lang="en"><ui-number aria-label="W" value="2.5"></ui-number></div></ui-locale>`);
  eq([shown(lang, 0), shown(lang, 1)], ['2,5', '2.5'], 'each takes its own nearest lang');
});

await test('ui-locale numbers: right to left works, a language whose Intl wraps signs in bidi marks shows and reads none, and input and textarea are untouched', async () => {
  const rtl = await form(`<ui-locale numbers="locale"><div dir="rtl" lang="de"><ui-number aria-label="W" name="w" value="2.5"></ui-number></div></ui-locale>`);
  const el = rtl.querySelector('ui-number');
  eq([shown(rtl), el.matches(':dir(rtl)')], ['2,5', true], 'rtl shows the decimal comma');
  el.value = ''; await typed(el, '-3,75');
  eq([el.value, shown(rtl), data(rtl).w], ['-3.75', '-3,75', '-3.75'], 'typing in rtl');
  el.focus(); await drive([{ press: 'ArrowUp' }]); await settled();
  eq([el.value, shown(rtl)], ['-2.75', '-2,75'], 'a step in rtl');
  for (const lang of ['ar', 'he', 'fa']) {
    const r = await mount(`<ui-locale numbers="locale"><div dir="rtl" lang="${lang}"><ui-number aria-label="W" value="-2.5"></ui-number></div></ui-locale>`);
    const n = r.querySelector('ui-number');
    eq([/[\u200e\u200f\u061c]/.test(shown(r)), /^[-\u2212]2[.,]5$/.test(shown(r)), n.value, n.valueFor(`\u200e${shown(r)}\u200f`)], [false, true, '-2.5', '-2.5'], `${lang}: no bidi mark in the text, and one round the text is read`);
  }
  const plain = await mount(`<ui-locale numbers="locale"><div lang="de"><ui-input aria-label="I" value="2.5"></ui-input><ui-textarea aria-label="T" value="2.5"></ui-textarea></div></ui-locale>`);
  eq([...plain.querySelectorAll('[data-part="text"]')].map((p) => p.textContent), ['2.5', '2.5'], 'input and textarea show their value');
});

// Reconnect (L-259): the kit's memory of its own last write lives on the element, so an element removed and appended again, under a provider or out of one,
// still follows the table. Each case is born outside (English), moved in (French), its table edited, then moved out (English).
const RE = { fr: { chooseDate: 'Choisir une date', previousSlide: 'Précédente', slideRole: 'diapo', slideLabel: 'Diapo {n}', clearFiles: 'Effacer' } };
const RE2 = { fr: Object.fromEntries(Object.entries(RE.fr).map(([k, v]) => [k, v + ' 2'])) };
const REOPEN = {
  'ui-date-picker': { html: '<ui-date-picker aria-label="d"></ui-date-picker>', read: (e) => [e.querySelector('[data-part="calendar"]').getAttribute('aria-label')], en: ['Choose date'], fr: (t) => [t.chooseDate] },
  'ui-carousel': { html: '<ui-carousel aria-label="c"><div data-part="slides"><figure value="a">A</figure></div></ui-carousel>', read: (e) => [e.querySelector(':scope > [data-part="prev"]').getAttribute('aria-label'), e.querySelector('figure').getAttribute('aria-label'), e.querySelector('figure').getAttribute('aria-roledescription')], en: ['Previous slide', 'Slide 1', 'slide'], fr: (t) => [t.previousSlide, t.slideLabel.replace('{n}', '1'), t.slideRole] },
  'ui-upload': { html: '<ui-upload aria-label="u"></ui-upload>', read: (e) => [e.querySelector('[data-part="clear"]').textContent], en: ['Clear'], fr: (t) => [t.clearFiles] },
};
for (const [tag, { html, read, en, fr }] of Object.entries(REOPEN)) {
  await test(`${tag}: removed and appended again it follows the table: born outside, moved in, the table edited, moved out`, async () => {
    const root = await mount(`<div lang="fr"><div id="out">${html}</div><ui-locale>${table(RE)}<div id="in"></div></ui-locale></div>`);
    const el = root.querySelector(tag), into = root.querySelector('#in'), out = root.querySelector('#out');
    const move = async (to) => { el.remove(); await settled(); await wait(20); to.append(el); await soon(); };
    eq(read(el), en, 'outside: English');
    await move(into);
    eq(read(el), fr(RE.fr), 'moved in: French');
    root.querySelector('ui-locale > script').textContent = JSON.stringify(RE2);
    await soon();
    eq(read(el), fr(RE2.fr), 'the table edited after the move');
    await move(out);
    eq(read(el), en, 'moved out: English again');
  });
}

await test('ui-locale: a child script that gains or loses data-part="phrases" is followed, and a read of the same text changes nothing', async () => {
  const root = await mount(`<ui-locale><script type="application/json">${JSON.stringify(FR)}</script>${cal('fr')}</ui-locale>`);
  const script = root.querySelector('script');
  eq(names(root), ['Previous month', 'Next month'], 'a script with no data-part is no table');
  script.setAttribute('data-part', 'phrases'); await soon();
  eq(names(root), ['Mois précédent', 'Mois suivant'], 'it becomes the table');
  script.setAttribute('data-part', 'other'); await soon();
  eq(names(root), ['Previous month', 'Next month'], 'and stops being it');
  // The same text read again is no new table: a reader of the locale does not run again.
  script.setAttribute('data-part', 'phrases'); await soon();
  const probe = root.appendChild(document.createElement('locale-counts'));
  await soon();
  const before = probe.runs;
  script.textContent = script.textContent; await soon();
  script.setAttribute('type', 'application/json'); await soon();
  eq(probe.runs, before, 'the same text: no round');
  script.textContent = JSON.stringify({ fr: { previousMonth: 'Avant' } }); await soon();
  eq(probe.runs > before, true, 'other text: a round');
});
