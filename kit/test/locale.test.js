// Tests of ui-locale (kit/components/locale): the markup form of provideLocale (docs/loops/locale/plan.md, P4; D127).
// The consumers are real: the calendar's month controls are named by phrases; a small test element reads a plural phrase.
import '../components/locale/locale.define.js';
import '../components/calendar/calendar.define.js';
import '../components/date-picker/date-picker.define.js';
import { UIElement, define } from '../core/element.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, px, soon, drive, wait } from './harness.js';

class LocaleSays extends UIElement {
  static phrases = { items: { default: { one: '{count} item', other: '{count} items' } } };
  connected() { this.effect(() => { this.textContent = this.phrase('items', { count: Number(this.getAttribute('count')) }); }); }
}
define('locale-says', LocaleSays);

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
  eq(stored.querySelector('ui-date-picker').value, '21:30', 'the value stays ISO under every cycle');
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
