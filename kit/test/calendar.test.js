// Tests of ui-calendar (kit/components/calendar), a member of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Keys and presses are trusted, through drive(). November 2026 is the fixture: its 1st is a Sunday, so with Monday first the month is ragged
// (six cells of October's tail, and the 30th in the second column of the last row): a move by cell index lands on the wrong weekday there.
import '../components/calendar/calendar.define.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';
import { signal } from '../core/signals.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, wait, form } from './harness.js';

const cal = (attrs = ' value="2026-11-18"') => `<ui-calendar aria-label="Departure"${attrs}></ui-calendar>`;
const wrap = (attrs, lang = 'en', dir = 'ltr') => `<div lang="${lang}" dir="${dir}">${cal(attrs)}</div>`;
const day = (el, iso) => el.querySelector(`[data-part="day"][data-date="${iso}"]`);
const days = (el) => [...el.querySelectorAll('[data-part="day"]')];
const real = (el) => days(el).filter((c) => c.getAttribute('aria-hidden') !== 'true');
const here = () => document.activeElement?.getAttribute?.('data-date') ?? document.activeElement?.getAttribute?.('data-part') ?? null;
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(0); };
const stops = (el) => [...el.querySelectorAll('[tabindex]')].filter((n) => n.tabIndex >= 0).map((n) => n.getAttribute('data-date') ?? n.getAttribute('data-part'));
const chosen = (el) => real(el).filter((c) => c.getAttribute('aria-selected') === 'true').map((c) => c.dataset.date);
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const log = (el) => { const out = []; el.addEventListener(BEFORECHANGE, (e) => out.push(['before', e.detail.value, e.detail.reason])); el.addEventListener('change', () => out.push(['change', el.value])); return out; };

await test('ui-calendar: geometry at 10, 14 and 22px: each day, header and month control is H square; the grid is seven columns of H and seven rows of H', async () => {
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26;
    const root = await mount(`<div class="scope" style="font-size:${F}px" lang="en">${cal()}</div>`);
    const el = root.firstElementChild, grid = el.querySelector('[data-part="grid"]');
    const g = grid.getBoundingClientRect();
    near(g.width, 7 * H, `${F}px: seven columns`);
    near(g.height, 7 * H, `${F}px: a header row and six weeks`);
    for (const cell of [...days(el), el.querySelector('[data-part="weekday"]'), el.querySelector('[data-part="prev"]'), el.querySelector('[data-part="next"]')]) {
      const b = cell.getBoundingClientRect();
      near(b.width, H, `${F}px: ${cell.dataset.part} wide`);
      near(b.height, H, `${F}px: ${cell.dataset.part} tall`);
    }
    near(el.getBoundingClientRect().height, 8 * H, `${F}px: the header row and the grid`);
  }
});

await test('ui-calendar: the month is drawn from the value: ragged first week, Monday first, names from Intl in the nearest lang', async () => {
  const root = await mount(wrap());
  const el = root.firstElementChild;
  const heads = [...el.querySelectorAll('[data-part="weekday"]')];
  eq([el.querySelector('[data-part="title"]').textContent, heads.map((h) => h.getAttribute('aria-label'))], ['November 2026', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']], 'en: title and weekdays');
  eq([heads.map((h) => h.textContent).join(''), days(el).findIndex((c) => c.getAttribute('aria-hidden') !== 'true'), real(el).length, chosen(el)], ['MTWTFSS', 6, 30, ['2026-11-18']], 'the 1st is the seventh cell; thirty real days; the 18th chosen');
  eq([day(el, '2026-11-18').getAttribute('aria-label'), day(el, '2026-11-18').textContent, el.querySelector('[role="grid"]').getAttribute('aria-labelledby') === el.querySelector('[data-part="title"]').id], ['Wednesday, November 18, 2026', '18', true], 'a day is named by its full date; the grid by the title');
  const outside = days(el).filter((c) => c.getAttribute('aria-hidden') === 'true');
  eq(outside.map((c) => c.textContent), ['26', '27', '28', '29', '30', '31', '1', '2', '3', '4', '5', '6'], 'the twelve cells of other months: the last days of October and the first of December');
  eq(outside.map((c) => [getComputedStyle(c).visibility, c.hasAttribute('tabindex'), c.hasAttribute('aria-label'), c.hasAttribute('data-date'), c.hasAttribute('aria-selected')]), Array(12).fill(['visible', false, false, false, false]), 'drawn, with no tabindex, name, date or selection');
  el.setAttribute('week-start', '0');
  await el.settled;
  eq([[...el.querySelectorAll('[data-part="weekday"]')].map((h) => h.getAttribute('aria-label')[0]).join(''), days(el).findIndex((c) => c.getAttribute('aria-hidden') !== 'true')], ['SMTWTFS', 0], 'week-start 0: Sunday first, and the 1st in the first cell');
  el.setAttribute('week-start', 'x');
  await el.settled;
  eq(el.weekStart, 1, 'a week-start that is not a number reads as the default');
  el.setAttribute('week-start', '9');
  await el.settled;
  eq(days(el).findIndex((c) => c.getAttribute('aria-hidden') !== 'true'), 6, 'a week-start out of 0 to 6 reads as Monday');
  const de = (await mount(wrap(' value="2026-03-05"', 'de'))).firstElementChild;
  eq([de.querySelector('[data-part="title"]').textContent, de.querySelector('[data-part="weekday"]').getAttribute('aria-label')], ['März 2026', 'Montag'], 'de: the title and weekdays are German');
  const bad = (await mount(wrap(' value="nonsense lang"', 'zz-bogus-!!'))).firstElementChild;
  eq(typeof bad.querySelector('[data-part="title"]').textContent, 'string', 'a lang tag Intl does not know does not throw');
});

await test('ui-calendar: a value that is not a real date selects nothing; one set before the parts exist is shown', async () => {
  for (const v of ['2026-02-30', '2026-2-3', 'x', '2026-13-01', '0000-01-01']) {
    const el = (await mount(wrap(` value="${v}"`))).firstElementChild;
    eq([chosen(el), el.setValue(v)], [[], false], `${JSON.stringify(v)}: no selection, and setValue refuses it`);
  }
  const el = document.createElement('ui-calendar');
  el.value = '2027-03-05';
  const holder = await mount('<div lang="en"></div>');
  holder.append(el);
  await el.settled;
  eq([el.querySelector('[data-part="title"]').textContent, chosen(el)], ['March 2027', ['2027-03-05']], 'a property written before it connected');
  const late = document.createElement('div');
  late.innerHTML = '<ui-calendar value="2024-02-29"></ui-calendar>';
  holder.append(late);
  await late.firstElementChild.settled;
  eq(chosen(late.firstElementChild), ['2024-02-29'], 'a leap day is a real date');
  el.value = '2027-04-09';
  await el.settled;
  eq([el.querySelector('[data-part="title"]').textContent, chosen(el)], ['April 2027', ['2027-04-09']], 'a later write brings the grid to its month');
});

await test('ui-calendar: a day of another month is dimmed in the faint role, takes no hover, and a press on it neither focuses nor chooses it', async () => {
  const root = await mount(`<div lang="en">${cal()}</div>`);
  const el = root.querySelector('ui-calendar');
  const probe = document.createElement('i'); probe.style.color = 'var(--color-faint, darkgray)'; root.append(probe);
  const faint = getComputedStyle(probe).color, ink = getComputedStyle(real(el)[0]).color; probe.remove();
  const oct31 = days(el).find((c) => c.getAttribute('aria-hidden') === 'true' && c.textContent === '31');
  eq([getComputedStyle(oct31).color, faint === ink], [faint, false], 'the faint text role, not the ink of the month\'s days');
  const changes = log(el);
  await drive([{ move: mid(oct31) }]);
  eq(getComputedStyle(oct31).backgroundColor, 'rgba(0, 0, 0, 0)', 'no hover ground under the pointer');
  const was = document.activeElement;
  await drive([{ click: mid(oct31) }]); await el.settled;
  eq([document.activeElement === oct31, el.value, changes], [false, '2026-11-18', []], 'a press does not focus it or choose it');
  eq(document.activeElement === was || document.activeElement === document.body, true, 'focus stays where it was');
  day(el, '2026-11-02').focus();
  await keys('Home');
  eq(here(), '2026-11-02', 'Home on Monday the 2nd stays: the week starts there');
  await keys('ArrowLeft');
  eq([here(), el.querySelector('[data-part="title"]').textContent], ['2026-11-01', 'November 2026'], 'Left from the 2nd is the 1st, as before');
  await keys('ArrowLeft');
  eq([here(), el.querySelector('[data-part="title"]').textContent], ['2026-10-31', 'October 2026'], 'and Left again reaches the 31st in its own month');
});

await test('ui-calendar: Tab visits the previous control, the next control and one day; a day of another month is never a stop', async () => {
  const f = await mount(`<div lang="en"><span id="before" tabindex="0">b</span>${cal()}<span id="after" tabindex="0">a</span></div>`);
  const el = f.querySelector('ui-calendar');
  eq(stops(el), ['prev', 'next', '2026-11-18'], 'three tab stops: the day that holds focus is the chosen one');
  f.querySelector('#before').focus();
  await keys('Tab');
  eq(here(), 'prev', 'Tab enters at the previous control');
  await keys('Tab', 'Tab');
  eq(here(), '2026-11-18', 'then the next control, then the day');
  await keys('Tab');
  eq(document.activeElement.id, 'after', 'and out: the days are not each a stop');
  await keys('Shift+Tab');
  eq(here(), '2026-11-18', 'Shift+Tab comes back to the day');
  el.focus();
  eq(here(), '2026-11-18', 'focus() lands on the day that holds focus');
  const none = (await mount(wrap(' value="2026-11-18" disabled'))).firstElementChild;
  eq([stops(none), none.matches(':state(disabled)')], [[], true], 'disabled: no stop at all');
  const was = document.activeElement;
  none.focus();
  eq(document.activeElement, was, 'disabled: focus() does nothing');
});

await test('ui-calendar: the tab stop is the chosen day, else today, else the first allowed day', async () => {
  const el = (await mount(wrap(' min="2026-11-10" max="2026-11-20"'))).firstElementChild;
  const today = new Date();
  const iso = `${String(today.getFullYear()).padStart(4, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const [lo, hi] = ['2026-11-10', '2026-11-20'];
  const want = iso < lo ? lo : iso > hi ? hi : iso;
  eq(stops(el).filter((s) => /^\d/.test(s)), [want], 'no value: today clamped into min and max (a past limit pair stops at max)');
});

await test('ui-calendar: every move is by date, across the short first and last week and across months', async () => {
  const el = (await mount(wrap(' value="2026-11-01"'))).firstElementChild;
  el.focus();
  const go = async (k, want, what) => { await keys(k); eq(here(), want, what); };
  eq(here(), '2026-11-01', 'starts on the 1st, a Sunday: the last column of the first row');
  await go('ArrowDown', '2026-11-08', 'Down from the 1st is the next Sunday, not the cell below by index');
  await go('ArrowUp', '2026-11-01', 'Up is back');
  await go('ArrowUp', '2026-10-25', 'Up from the 1st crosses into October');
  eq(el.querySelector('[data-part="title"]').textContent, 'October 2026', 'the month followed the focus');
  await go('ArrowDown', '2026-11-01', 'Down returns to November');
  await go('ArrowLeft', '2026-10-31', 'Left from the 1st is the 31st of October');
  await go('ArrowRight', '2026-11-01', 'Right returns');
  await go('Home', '2026-10-26', 'Home on a Sunday goes to the Monday before it');
  await go('End', '2026-11-01', 'End is the Sunday');
  await go('End', '2026-11-01', 'End on the last day of the week stays');
  await go('ArrowRight', '2026-11-02', 'Right is the next day');
  await go('Home', '2026-11-02', 'Home on the first day of the week stays');
  await go('PageDown', '2026-12-02', 'Page Down is the same day of next month');
  await go('PageUp', '2026-11-02', 'Page Up is back');
  eq([document.activeElement.closest('ui-calendar') === el, document.activeElement.matches('[data-part="day"]'), stops(el).slice(2)], [true, true, ['2026-11-02']], 'focus stays on a day of the grid, and it is the one stop');
  await go('Shift+PageDown', '2027-11-02', 'Shift+Page Down is a year');
  await go('Shift+PageUp', '2026-11-02', 'Shift+Page Up is back');
  // The last row: the 30th is a Monday, the second column of its row; Down from the 23rd lands on it, and Down again on the 7th.
  el.value = '2026-11-23';
  await el.settled;
  el.focus();
  await go('ArrowDown', '2026-11-30', 'Down to the 30th, the only day of the last row');
  await go('ArrowDown', '2026-12-07', 'Down again leaves the month by seven days');
});

await test('ui-calendar: Page Down keeps the day of the month as far as the month has it, and a leap day goes to the 28th by year', async () => {
  const el = (await mount(wrap(' value="2026-01-31"'))).firstElementChild;
  el.focus();
  await keys('PageDown');
  eq(here(), '2026-02-28', '31 January goes to the last day of February');
  await keys('PageDown');
  eq(here(), '2026-03-28', 'and carries on from there');
  const leap = (await mount(wrap(' value="2028-02-29"'))).firstElementChild;
  leap.focus();
  await keys('Shift+PageDown');
  eq(here(), '2029-02-28', 'the leap day, a year on');
  await keys('Shift+PageUp', 'Shift+PageUp');
  eq(here(), '2027-02-28', 'two years back');
});

await test('ui-calendar: Right and Left are mirrored where the direction is rtl, and so are the controls', async () => {
  const el = (await mount(wrap(' value="2026-11-18"', 'en', 'rtl'))).firstElementChild;
  el.focus();
  await keys('ArrowRight');
  eq(here(), '2026-11-17', 'Right is the previous day under rtl');
  await keys('ArrowLeft', 'ArrowLeft');
  eq(here(), '2026-11-19', 'Left is the next');
  const p = el.querySelector('[data-part="prev"]').getBoundingClientRect(), n = el.querySelector('[data-part="next"]').getBoundingClientRect();
  eq(p.left > n.left, true, 'the previous control is on the right');
  const ltr = (await mount(wrap(' value="2026-11-18"'))).firstElementChild;
  const lp = ltr.querySelector('[data-part="prev"]').getBoundingClientRect(), ln = ltr.querySelector('[data-part="next"]').getBoundingClientRect();
  eq(lp.left < ln.left, true, 'and on the left under ltr');
});

await test('ui-calendar: min and max stop a move, and no key, click or action chooses a day outside them', async () => {
  const el = (await mount(wrap(' value="2026-11-18" min="2026-11-10" max="2026-11-20"'))).firstElementChild;
  const seen = log(el);
  eq([day(el, '2026-11-09').getAttribute('aria-disabled'), day(el, '2026-11-10').getAttribute('aria-disabled'), day(el, '2026-11-20').getAttribute('aria-disabled'), day(el, '2026-11-21').getAttribute('aria-disabled')], ['true', null, null, 'true'], 'aria-disabled marks the days outside');
  el.focus();
  await keys('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight');
  eq(here(), '2026-11-20', 'Right stops at max');
  await keys('PageDown');
  eq(here(), '2026-11-20', 'Page Down toward a month wholly after max stays');
  await keys('End');
  eq(here(), '2026-11-20', 'End stops at max');
  await keys('Shift+PageUp');
  eq(here(), '2026-11-10', 'a year back stops at min');
  await keys('ArrowLeft');
  eq(here(), '2026-11-10', 'Left stops at min');
  await keys('PageDown');
  eq(here(), '2026-11-20', 'a month on from the 10th is December, wholly after max: it lands on the nearest allowed day, the 20th');
  seen.length = 0;
  day(el, '2026-11-21').focus();
  await el.settled;
  eq(stops(el).filter((s) => /^\d/.test(s)), ['2026-11-20'], 'focus on a disabled day does not move the tab stop to it');
  await keys('Enter', 'Space');
  await drive([{ click: mid(day(el, '2026-11-09')) }]);
  eq([el.setValue('2026-11-25'), el.setValue('2026-11-05'), el.value, seen], [false, false, '2026-11-18', []], 'Enter, Space, a click and setValue on a disabled day choose nothing and fire nothing');
  eq([el.setValue('2026-11-19'), el.value], [true, '2026-11-19'], 'a day inside is chosen');
  el.value = '2026-12-31';
  await el.settled;
  eq([el.value, chosen(el), stops(el).filter((s) => /^\d/.test(s))], ['2026-12-31', [], ['2026-11-20']], 'a script write outside is kept as written and clamped for the grid; the day outside is not shown');
});

await test('ui-calendar: the month controls move the view a month, keep focus on themselves, and are disabled where no allowed day lies', async () => {
  const el = (await mount(wrap(' value="2026-11-18" min="2026-11-10" max="2027-01-31"'))).firstElementChild;
  const prev = el.querySelector('[data-part="prev"]'), next = el.querySelector('[data-part="next"]');
  eq([prev.getAttribute('aria-disabled'), prev.tabIndex, next.getAttribute('aria-disabled')], ['true', -1, null], 'min is in this month: previous is disabled and no stop');
  await drive([{ click: mid(prev) }]);
  eq(el.querySelector('[data-part="title"]').textContent, 'November 2026', 'a click on a disabled previous control does nothing');
  await drive([{ click: mid(next) }]);
  await el.settled;
  eq([el.querySelector('[data-part="title"]').textContent, el.value, stops(el).slice(2)], ['December 2026', '2026-11-18', ['2026-12-18']], 'next shows December; the tab stop is the same day; the value is unchanged');
  next.focus();
  await keys('Enter');
  eq([el.querySelector('[data-part="title"]').textContent, document.activeElement === next, next.getAttribute('aria-disabled'), next.tabIndex], ['January 2027', true, 'true', -1], 'Enter on the control; focus stays on it; max is in January, so next is now disabled');
  await keys('Space');
  eq([el.querySelector('[data-part="title"]').textContent, document.activeElement === next], ['January 2027', true], 'Space on the disabled control does nothing');
  await drive([{ click: mid(prev) }]);
  await el.settled;
  eq(el.querySelector('[data-part="title"]').textContent, 'December 2026', 'previous goes back');
});

await test('ui-calendar: Enter, Space and a click choose a day through beforechange, input and change; the same day is no change; a refusal leaves it', async () => {
  const f = await form(`<div lang="en">${cal(' value="2026-11-18"')}</div>`);
  const el = f.querySelector('ui-calendar');
  const seen = [];
  for (const t of ['beforechange', 'input', 'change']) el.addEventListener(t, (e) => seen.push([t, e.target === el, e.detail?.reason ?? null, e.detail?.source ?? null]));
  el.focus();
  await keys('ArrowRight', 'Enter');
  eq([el.value, seen, chosen(el), here()], ['2026-11-19', [['beforechange', true, 'item-press', 'keyboard'], ['input', true, null, null], ['change', true, null, null]], ['2026-11-19'], '2026-11-19'], 'Enter');
  seen.length = 0;
  await keys('Enter');
  eq([seen, el.value], [[], '2026-11-19'], 'the same day is no change');
  await keys('ArrowRight', 'Space');
  eq([el.value, seen.map((s) => s[0])], ['2026-11-20', ['beforechange', 'input', 'change']], 'Space');
  seen.length = 0;
  await drive([{ click: mid(day(el, '2026-11-24')) }]);
  eq([el.value, seen[0][2], seen[0][3], here()], ['2026-11-24', 'item-press', 'mouse', '2026-11-24'], 'a real click: source mouse, focus on the day');
  el.addEventListener('beforechange', (e) => e.preventDefault());
  seen.length = 0;
  await keys('ArrowRight', 'Enter');
  eq([el.value, chosen(el), seen.map((s) => s[0])], ['2026-11-24', ['2026-11-24'], ['beforechange']], 'a refusal leaves the chosen day');
});

await test('ui-calendar: a held Enter on a day chooses it once: the repeats choose nothing', async () => {
  const f = await form(`<div lang="en">${cal()}<input name="n" value="x"></div>`);
  const el = f.querySelector('ui-calendar'), submits = [], heard = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') heard.push(e.repeat); }, { capture: true });
  el.addEventListener('change', () => heard.push('change'));
  el.focus();
  await keys('ArrowRight');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  eq([heard, el.value, submits], [[false, 'change', true, true], '2026-11-19', []].map((x) => x), 'three keydowns, the later two repeats: one change');
});

await test('ui-calendar: setValue and clear are actions (reason imperative); disabled, they do nothing; a write and a reset fire nothing', async () => {
  const el = (await mount(wrap(' value="2026-11-18"'))).firstElementChild;
  const seen = log(el);
  eq([el.setValue('2026-11-19'), el.value, el.setValue('2026-11-19'), el.clear(), el.value], [true, '2026-11-19', false, true, ''], 'setValue then the same, then clear');
  eq(seen.map((s) => s.join(':')), ['before:2026-11-19:imperative', 'change:2026-11-19', 'before::imperative', 'change:'], 'each action went through the change path');
  seen.length = 0;
  el.value = '2026-11-22';
  el.setAttribute('value', '2026-11-23');
  eq(seen, [], 'a property write and an attribute fire nothing');
  el.disabled = true;
  seen.length = 0;
  eq([el.setValue('2026-11-01'), el.clear(), seen], [false, false, []], 'disabled: no action works');
});

await test('ui-calendar: the names and the title are Gregorian whatever the language\'s own calendar: fa, ar-SA and th label the 18th of a month of 2026', async () => {
  for (const lang of ['fa', 'ar-SA', 'th', 'en']) {
    const el = (await mount(wrap(' value="2026-11-18"', lang))).firstElementChild;
    const fmt = (o) => new Intl.DateTimeFormat(lang, { ...o, calendar: 'gregory', timeZone: 'UTC' });
    const at = new Date(Date.UTC(2026, 10, 18)), num = new Intl.NumberFormat(lang, { useGrouping: false });
    const label = day(el, '2026-11-18').getAttribute('aria-label'), title = el.querySelector('[data-part="title"]').textContent;
    eq([label, title], [fmt({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(at), fmt({ month: 'long', year: 'numeric' }).format(at)], `${lang}: label and title are the Gregorian ones`);
    const parts = fmt({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).formatToParts(at);
    const want = (type) => parts.find((p) => p.type === type).value;
    eq([want('day'), want('year')], [num.format(18), num.format(2026)], `${lang}: the expectation itself names the 18th of 2026`);
    eq([label.includes(want('day')), label.includes(want('year')), title.includes(want('year')), day(el, '2026-11-18').textContent], [true, true, true, num.format(18)], `${lang}: the label holds the 18th and 2026, the title 2026, the cell its numeral`);
  }
});

await test('ui-calendar: no key walks out of 0001-01-01 to 9999-12-31', async () => {
  const last = (await mount(wrap(' value="9999-12-31"'))).firstElementChild;
  last.focus();
  const nextBtn = last.querySelector('[data-part="next"]');
  eq([here(), nextBtn.getAttribute('aria-disabled')], ['9999-12-31', 'true'], 'at the last day, next is disabled');
  for (const k of ['ArrowRight', 'ArrowDown', 'End', 'PageDown', 'Shift+PageDown']) { await keys(k); eq([k, here()], [k, '9999-12-31'], `${k} at the last day stays`); }
  eq(days(last).every((c) => !/^\d{5}/.test(c.dataset.date ?? '')), true, 'no cell is dated past 9999');
  await keys('ArrowLeft');
  eq(here(), '9999-12-30', 'and a move inside still works');
  await drive([{ click: mid(nextBtn) }]);
  eq(last.querySelector('[data-part="title"]').textContent.includes('9999'), true, 'a click on the disabled next does nothing');
  const first = (await mount(wrap(' value="0001-01-01"'))).firstElementChild;
  first.focus();
  eq([here(), first.querySelector('[data-part="prev"]').getAttribute('aria-disabled')], ['0001-01-01', 'true'], 'at the first day, previous is disabled');
  for (const k of ['ArrowLeft', 'ArrowUp', 'Home', 'PageUp', 'Shift+PageUp']) { await keys(k); eq([k, here()], [k, '0001-01-01'], `${k} at the first day stays`); }
  eq([...first.querySelectorAll('[data-date]')].every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.dataset.date)), true, 'every date is well formed');
  await keys('ArrowRight');
  eq(here(), '0001-01-02', 'and a move inside still works');
});

await test('ui-calendar: reveal() brings the grid back to the value\'s month, with the tab stop on its day', async () => {
  const el = (await mount(wrap(' value="2026-11-18"'))).firstElementChild;
  el.focus();
  await keys('PageDown');
  eq([el.querySelector('[data-part="title"]').textContent, here()], ['December 2026', '2026-12-18'], 'moved a month on');
  el.reveal();
  await el.settled;
  eq([el.querySelector('[data-part="title"]').textContent, stops(el).filter((x) => /^\d/.test(x))], ['November 2026', ['2026-11-18']], 'reveal: the value\'s month and its day');
});

await test('ui-calendar: Space on a day chooses it and does not scroll the page', async () => {
  const root = await mount(`<div style="height: 4000px" lang="en">${cal()}</div>`);
  const el = root.firstElementChild;
  document.scrollingElement.scrollTop = 0;
  el.focus();
  await keys('ArrowRight', 'Space');
  await wait(60);
  eq([el.value, document.scrollingElement.scrollTop], ['2026-11-19', 0], 'chosen, and the page stayed where it was');
});

await test('ui-calendar: the weekday names and month controls read muted, the month title strong (L-196, D113)', async () => {
  const root = await mount(`<div lang="en">${cal()}</div>`);
  const el = root.querySelector('ui-calendar');
  const role = (name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; root.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
  const color = (sel) => getComputedStyle(el.querySelector(sel)).color;
  eq([color('[data-part="weekday"]'), color('[data-part="prev"]'), color('[data-part="next"]'), color('[data-part="title"]')], [role('--color-muted'), role('--color-muted'), role('--color-muted'), role('--color-strong')], 'weekday names and month controls muted, the title strong');
  eq(role('--color-muted') === role('--color-faint'), false, 'muted and faint differ, so the line above can fail');
});

// A locale provider for the tests: its table is a signal a test writes.
class LocaleHere extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  table = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.table, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('cal-locale', LocaleHere);

const names = (el) => [el.querySelector('[data-part="prev"]').getAttribute('aria-label'), el.querySelector('[data-part="next"]').getAttribute('aria-label')];

await test('ui-calendar: the month controls are named by phrases: English with no provider, French under a fr table, live, an author name kept (L-229)', async () => {
  const none = (await mount(`<div lang="fr">${cal()}</div>`)).querySelector('ui-calendar');
  eq(names(none), ['Previous month', 'Next month'], 'no provider: today\'s names, whatever the lang');
  const root = await mount(`<cal-locale><div lang="fr">${cal()}</div><div lang="en">${cal()}</div></cal-locale>`);
  const [fr, en] = root.querySelectorAll('ui-calendar');
  eq(names(fr), ['Previous month', 'Next month'], 'a provider with no table');
  root.table.value = { phrases: { fr: { previousMonth: 'Mois précédent', nextMonth: 'Mois suivant' } } };
  await wait(30);
  eq([names(fr), names(en)], [['Mois précédent', 'Mois suivant'], ['Previous month', 'Next month']], 'a fr table names the fr calendar only');
  root.table.value = { phrases: { fr: { previousMonth: 'Précédent', nextMonth: 'Suivant' } } };
  await wait(30);
  eq(names(fr), ['Précédent', 'Suivant'], 'a live change of the table renames');
  const own = (await mount(`<cal-locale><div lang="fr"><ui-calendar aria-label="Départ" value="2026-11-18"><span data-part="prev" role="button" aria-label="Retour"></span></ui-calendar></div></cal-locale>`));
  own.table.value = { phrases: { fr: { previousMonth: 'Mois précédent', nextMonth: 'Mois suivant' } } };
  await wait(30);
  eq(names(own.querySelector('ui-calendar')), ['Retour', 'Mois suivant'], 'an author\'s own name on a part is kept, the other is the table\'s');
  const mine = own.querySelector('[data-part="next"]');
  mine.setAttribute('aria-label', 'Plus tard');
  own.table.value = { phrases: { fr: { previousMonth: 'a', nextMonth: 'b' } } };
  await wait(30);
  eq(mine.getAttribute('aria-label'), 'Plus tard', 'a name an author sets later is not overwritten');
});

await test('ui-calendar: when the first column moves while a day has focus, focus follows the date, not the cell', async () => {
  const here2 = () => document.activeElement?.getAttribute?.('data-date') ?? document.activeElement?.tagName;
  const own = await mount(`<div lang="en">${cal(' value="2026-11-18" week-start="1"')}</div>`);
  const a = own.querySelector('ui-calendar');
  day(a, '2026-11-18').focus();
  for (const w of ['0', '3', '6', '1']) {
    a.setAttribute('week-start', w); await wait(0);
    eq([here2(), a.contains(document.activeElement), document.activeElement.getAttribute('aria-hidden'), document.activeElement.getAttribute('tabindex')], ['2026-11-18', true, null, '0'], `own week-start ${w}: the 18th keeps focus`);
  }
  // Last day, and a day of the first row: a cell that becomes another month's day or another weekday.
  for (const iso of ['2026-11-30', '2026-11-01']) {
    day(a, iso).focus();
    a.setAttribute('week-start', '0'); await wait(0);
    eq(here2(), iso, `${iso} under Sunday first`);
    a.setAttribute('week-start', '2'); await wait(0);
    eq(here2(), iso, `${iso} under Tuesday first`);
    a.setAttribute('week-start', '1'); await wait(0);
  }
  const prov = await mount(`<div lang="en">${cal(' value="2026-11-01"')}</div>`);
  const b = prov.querySelector('ui-calendar'), state = signal({ phrases: {}, weekStart: 1 }), stop = new AbortController();
  provideLocale(prov, state, stop.signal); await wait(0);
  day(b, '2026-11-01').focus();
  state.value = { phrases: {}, weekStart: 0 }; await wait(0);
  eq(here2(), '2026-11-01', 'the page\'s locale moves the first column: the 1st keeps focus');
  await keys('ArrowRight');
  eq(here(), '2026-11-02', 'and the keys go on from it');
  stop.abort();
});

await test('ui-calendar: an own week-start attribute added or removed while the page\'s locale holds the same number as the default still redraws the first column', async () => {
  const prov = await mount(`<div lang="en">${cal(' value="2026-11-18"')}</div>`);
  const c = prov.querySelector('ui-calendar'), state = signal({ phrases: {}, weekStart: 0 }), stop = new AbortController();
  provideLocale(prov, state, stop.signal); await wait(0);
  const first = () => c.querySelector('[data-part="weekday"]').getAttribute('aria-label');
  eq(first(), 'Sunday', 'the locale');
  c.setAttribute('week-start', '1'); await wait(0);
  eq(first(), 'Monday', 'an own 1 (the default, so the property does not move) wins');
  c.removeAttribute('week-start'); await wait(0);
  eq(first(), 'Sunday', 'removed: the locale again');
  stop.abort();
});

await test('ui-calendar: an author\'s own prev and next with no aria-label get none from the kit (their content names them); a created part is named', async () => {
  const own = await mount(`<div lang="en"><ui-calendar aria-label="Départ" value="2026-11-18"><span data-part="prev" role="button">Back</span><span data-part="next" role="button">Forward</span></ui-calendar></div>`);
  const c = own.querySelector('ui-calendar');
  eq([c.querySelector('[data-part="prev"]').getAttribute('aria-label'), c.querySelector('[data-part="next"]').getAttribute('aria-label')], [null, null], 'author parts: no name written');
  const made = await mount(`<div lang="en">${cal()}</div>`);
  eq([made.querySelector('[data-part="prev"]').getAttribute('aria-label'), made.querySelector('[data-part="next"]').getAttribute('aria-label')], ['Previous month', 'Next month'], 'created parts: named');
});

await test('ui-calendar: moving the first column while a day holds focus does not scroll the page to it', async () => {
  const root = await mount(`<div lang="en"><div style="height:3000px"></div>${cal(' value="2026-11-18" week-start="1"')}<div style="height:3000px"></div></div>`);
  const a = root.querySelector('ui-calendar');
  day(a, '2026-11-18').focus({ preventScroll: true });
  window.scrollTo(0, 0); await wait(0);
  const at = window.scrollY;
  a.setAttribute('week-start', '0'); await wait(0);
  eq([here(), window.scrollY], ['2026-11-18', at], 'focus followed the date and the page stayed where it was');
  window.scrollTo(0, 0);
});

await test('ui-calendar: one set of formatters per language, however often it paints', async () => {
  const made = [];
  const Real = Intl.DateTimeFormat;
  Intl.DateTimeFormat = new Proxy(Real, { construct(target, args, nt) { made.push(args[0]); return Reflect.construct(target, args, nt); } });
  try {
    const el = await mount(cal(' lang="is" value="2026-11-18"'));
    await el.settled;
    const first = made.length;
    for (const day of ['2026-11-19', '2026-11-20', '2026-12-01', '2026-11-18']) { el.value = day; await el.settled; }
    eq([first > 0, made.length - first], [true, 0], 'four more paints of the same language build no formatter');
    made.length = 0;
    const de = await mount('<ui-calendar lang="hu" aria-label="Indulás" value="2026-11-18"></ui-calendar>');
    await de.settled;
    eq([made.length > 0, made.every((l) => l === 'hu')], [true, true], 'another language builds its own set once');
  } finally {
    Intl.DateTimeFormat = Real;
  }
});

const ranged = (el) => days(el).filter((c) => c.dataset.range).map((c) => `${c.dataset.date.slice(8)} ${c.dataset.range}`);

await test('ui-calendar range: the mouse picks the first and the last day: the days between follow the pointer, only the start is selected until the second press, and a reversed pick is put in order', async () => {
  const el = (await mount(wrap(' range value="2026-11-02/2026-11-04"'))).firstElementChild, out = log(el);
  eq([ranged(el), chosen(el), el.querySelector('[role="grid"]').getAttribute('aria-multiselectable')], [['02 start', '03 middle', '04 end'], ['2026-11-02', '2026-11-03', '2026-11-04'], 'true'], 'the value is drawn');
  await drive([{ click: mid(day(el, '2026-11-18')) }, { move: mid(day(el, '2026-11-20')) }]); await el.settled;
  eq([ranged(el), chosen(el), el.value, out], [['18 start', '19 middle', '20 end'], ['2026-11-18'], '2026-11-02/2026-11-04', []], 'one day pressed, two along: marked, not chosen');
  await drive([{ move: mid(day(el, '2026-11-16')) }]); await el.settled;
  eq([ranged(el), chosen(el)], [['16 start', '17 middle', '18 end'], ['2026-11-18']], 'before the start: the start is the end');
  await drive([{ click: mid(day(el, '2026-11-16')) }]); await el.settled;
  eq([el.value, chosen(el).length, out], ['2026-11-16/2026-11-18', 3, [['before', '2026-11-16/2026-11-18', 'item-press'], ['change', '2026-11-16/2026-11-18']]], 'one change, in order');
});

await test('ui-calendar range: across months by keys the focus stays on the day that ended it; the same day twice is one day; a day outside min and max ends nothing; a written value drops the start', async () => {
  const el = (await mount(wrap(' range value="2026-11-30/2026-11-30" max="2026-12-10"'))).firstElementChild;
  el.focus();
  eq([ranged(el), chosen(el)], [[], ['2026-11-30']], 'one day, no ends to join');
  await keys('Enter', 'ArrowDown', 'Enter');
  eq([el.value, here(), el.querySelector('[data-part="title"]').textContent], ['2026-11-30/2026-12-07', '2026-12-07', 'December 2026'], 'ended in December, where the focus is');
  eq([ranged(el)[0], ranged(el).at(-1)], ['01 middle', '07 end'], 'the month shows its part of the range');
  await keys('Enter');
  day(el, '2026-12-12').click(); await el.settled;
  eq([el.value, chosen(el)], ['2026-11-30/2026-12-07', ['2026-12-07']], 'a day past max ends nothing: still choosing');
  el.value = '2026-12-01/2026-12-02'; await el.settled;
  eq(chosen(el), ['2026-12-01', '2026-12-02'], 'a written value drops the start');
  el.value = '2026-12-02/2026-12-01'; await el.settled;
  eq(chosen(el), [], 'out of order is none');
});

await test('ui-calendar: in a box narrower than seven cells its days share the width, each still one control tall, and nothing sticks out; in a wide one a day is square', async () => {
  for (const [width, cell] of [[280, 40], [600, 62]]) {
    const root = await mount(`<div class="scope" style="font-size:22px;width:${width}px"><ui-calendar aria-label="Day" value="2026-11-18"></ui-calendar></div>`), el = root.firstElementChild;
    await el.settled;
    const b = el.getBoundingClientRect(), days = [...el.querySelectorAll('[data-part="day"], [data-part="weekday"]')].map((d) => d.getBoundingClientRect());
    eq([Math.round(b.width), days.every((d) => Math.abs(d.width - cell) < 0.1 && Math.abs(d.height - 62) < 0.1), Math.max(...days.map((d) => d.right)) <= b.right + 0.1, el.scrollWidth <= el.clientWidth + 1], [7 * cell, true, true, true], `${width}px`);
  }
});
