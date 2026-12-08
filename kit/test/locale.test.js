// Tests of ui-locale (kit/components/locale): the markup form of provideLocale (docs/loops/locale/plan.md, P4; D127).
// The consumers are real: the calendar's month controls are named by phrases; a small test element reads a plural phrase.
import '../components/locale/locale.define.js';
import '../components/calendar/calendar.define.js';
import { UIElement, define } from '../core/element.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, px, soon } from './harness.js';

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
