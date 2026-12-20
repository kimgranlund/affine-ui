// Tests of ui-date-picker (kit/components/date-picker), the last of the lists-pickers family's three (docs/loops/parity/plan.md, F4).
// Keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/calendar/calendar.define.js';
import '../components/date-picker/date-picker.define.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';
import { signal, settled } from '../core/signals.js';
import { eq, test, mount, drive, mid, wait, form, textOf, data, mirrored, typed, soon } from './harness.js';

// The tests on a language that writes year-day-month (kk-Arab and its kind) need the engine's data for it: Chromium, Firefox and WebKit on macOS have it, WebKit on Linux (its ICU) writes kk-Arab as day.month.year
// (L-397, D196). Where it does not, off macOS, such a test returns at once and holds nothing; on macOS it runs and fails as it did.
const KK_YDM = new Intl.DateTimeFormat('kk-Arab').formatToParts(new Date(2026, 11, 10)).filter((p) => ['year', 'day', 'month'].includes(p.type)).map((p) => p.type).join() === 'year,day,month';
const noYdm = !KK_YDM && !/Mac/.test(navigator.platform);
const ydmTest = (name, fn) => test(name, async () => { if (noYdm) return; await fn(); });

const picker = (attrs = ' value="2026-11-18"') => `<ui-date-picker aria-label="Departure" name="d"${attrs}></ui-date-picker>`;
const calOf = (el) => el.querySelector(':scope > [data-part="calendar"]');
const triggerOf = (el) => el.querySelector(':scope > [data-part="trigger"]');
const isOpen = (el) => calOf(el).matches(':popover-open');
const day = (el, iso) => calOf(el).querySelector(`[data-part="day"][data-date="${iso}"]`);
const here = () => document.activeElement?.getAttribute?.('data-date') ?? document.activeElement?.getAttribute?.('data-part') ?? null;
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(40); await settled(); };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** Every beforechange, input and change that reaches the document from the element or inside it (bubbling, so a calendar's, stopped at the calendar, is not heard): [type, target is the picker]. */
const heard = (el, log = []) => { for (const t of ['beforechange', 'input', 'change']) document.addEventListener(t, (e) => { if (el.contains(e.target)) log.push([t, e.target === el]); }, { signal: AbortSignal.timeout(20000) }); return log; };

await test('ui-date-picker: geometry at 10, 14 and 22px: the box is H tall with its text two margins in and its button in an end cell (D85); the calendar opens M below it at its start edge, the days M in, 8H + 2M tall', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, E = 2 * M; // E: an empty end, two margins from the outer edge (D112)
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em" lang="en">${picker(' value="2026-11-18" style="width: 20em"')}</div>`);
    const el = root.firstElementChild, part = textOf(el), cal = calOf(el);
    eq(isOpen(el), false, `${F}px: closed at first`);
    const b = el.getBoundingClientRect();
    near(b.height, H, `${F}px: the box is H`);
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - b.left, E, `${F}px: the text starts two margins from the outer edge`);
    const trigger = triggerOf(el), t = trigger.getBoundingClientRect(), glyph = trigger.querySelector('svg').getBoundingClientRect(), B = parseFloat(getComputedStyle(el).borderTopWidth);
    near(t.width, H - 2 * B, `${F}px: the button fills the end cell, H less two borders`); near(t.height, H - 2 * B, `${F}px: a square`);
    near(t.right, b.right - B, `${F}px: at the end edge`);
    near(t.left - part.getBoundingClientRect().right, 0, `${F}px: the text ends where it starts`);
    near(b.right - (glyph.left + glyph.width / 2), H / 2, `${F}px: its glyph on H / 2`); near(glyph.top + glyph.height / 2 - b.top, H / 2, `${F}px: and on the middle of the box`);
    near(glyph.width, F, `${F}px: at the small icon size`);
    el.focus();
    await keys('ArrowDown');
    eq(isOpen(el), true, `${F}px: Down opens it`);
    const l = cal.getBoundingClientRect(), g = cal.querySelector('[data-part="grid"]').getBoundingClientRect();
    near(l.top - b.bottom, M, `${F}px: the calendar sits M below the box`);
    near(l.left, b.left, `${F}px: at the box's start edge`);
    near(g.left - l.left, M, `${F}px: the days sit M in from the outer edge`);
    near(g.top - l.top, M + H, `${F}px: below the header row, M in from the top`);
    near(l.width, 7 * H + 2 * M, `${F}px: seven columns and the margins`);
    near(l.height, 8 * H + 2 * M, `${F}px: the header, the weekdays and six weeks`);
  }
});

await test('ui-date-picker: the calendar shows the text, as attributes: typed dates move it, other text chooses nothing; it is never read back', async () => {
  const el = await mount(`<div lang="en">${picker('')}</div>`).then((r) => r.firstElementChild);
  const cal = calOf(el);
  eq([cal.getAttribute('value'), cal.getAttribute('popover'), cal.getAttribute('role'), cal.hasAttribute('data-created'), textOf(el).getAttribute('aria-controls') === cal.id && cal.id !== ''], [null, 'manual', 'dialog', true, true], 'at first: nothing chosen, a manual dialog the text controls');
  el.focus();
  await drive([{ type: '2026-12-24' }]);
  await settled();
  eq([cal.getAttribute('value'), cal.value, cal.querySelector('[data-part="title"]').textContent], ['2026-12-24', '2026-12-24', 'December 2026'], 'a typed date is the calendar\'s value and month');
  await drive([{ type: '5' }]);
  await settled();
  eq([el.value, cal.querySelector('[aria-selected="true"]')], ['2026-12-245', null], 'text that is no date chooses nothing');
  el.setAttribute('min', '2026-12-01');
  el.setAttribute('max', '2026-12-31');
  el.setAttribute('week-start', '0');
  await settled();
  eq([cal.getAttribute('min'), cal.getAttribute('max'), cal.getAttribute('week-start')], ['2026-12-01', '2026-12-31', '0'], 'min, max and week-start are passed on');
  el.setAttribute('week-start', '1');
  await settled();
  eq(cal.getAttribute('week-start'), '1', 'an own week-start of 1 is passed on too: it pins Monday over a locale (P10)');
});

await test('ui-date-picker: the text is a date or it is invalid: badInput, rangeUnderflow, rangeOverflow, valueMissing; the form gets the text; a reset returns', async () => {
  const f = await form(`${picker(' required min="2026-11-10" max="2026-11-20"')}<button type="submit">go</button>`);
  const el = f.firstElementChild;
  const flags = () => ['valueMissing', 'badInput', 'rangeUnderflow', 'rangeOverflow'].filter((k) => el.validity[k]);
  eq([el.checkValidity(), flags()], [false, ['valueMissing']], 'empty and required');
  for (const [text, want] of [['2026-11-15', []], ['2026-11-09', ['rangeUnderflow']], ['2026-11-21', ['rangeOverflow']], ['2026-02-30', ['badInput']], ['tomorrow', ['badInput']], ['2026-11-20', []]]) {
    el.setValue(text);
    eq([flags(), el.checkValidity()], [want, want.length === 0], `${JSON.stringify(text)}`);
  }
  eq(data(f).d, '2026-11-20', 'submitted under its name');
  const g = await form(picker(' value="2026-11-18"'));
  const own = g.firstElementChild;
  own.setValue('2026-12-01');
  g.reset();
  await settled();
  eq([own.value, calOf(own).getAttribute('value')], ['2026-11-18', '2026-11-18'], 'a reset returns the text and the calendar follows');
});

await test('ui-date-picker: Down and Alt+Down open the calendar on the text\'s day, with focus in it; Alt+Up and Escape close it and return focus to the text', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  el.focus();
  eq([isOpen(el), el.open, here()], [false, false, 'text'], 'before');
  await keys('ArrowDown');
  eq([isOpen(el), el.open, el.matches(':state(open)'), here(), textOf(el).getAttribute('aria-expanded')], [true, true, true, '2026-11-18', 'true'], 'Down: open, focus on the 18th');
  const outside = [...calOf(el).querySelectorAll('[data-part="day"][aria-hidden="true"]')];
  eq([outside.map((c) => c.textContent).join(' '), outside.every((c) => c.checkVisibility() && !c.hasAttribute('tabindex'))], ['26 27 28 29 30 31 1 2 3 4 5 6', true], 'the popup calendar shows the days of October and December, drawn, with no tabindex');
  await keys('Alt+ArrowUp');
  eq([isOpen(el), here(), textOf(el).getAttribute('aria-expanded')], [false, 'text', 'false'], 'Alt+Up: closed, focus on the text');
  await keys('Alt+ArrowDown');
  eq([isOpen(el), here()], [true, '2026-11-18'], 'Alt+Down: open, focus on the 18th');
  await keys('ArrowRight', 'Escape');
  eq([isOpen(el), here(), el.value, calOf(el).getAttribute('value')], [false, 'text', '2026-11-18', '2026-11-18'], 'Escape: closed, focus on the text, nothing chosen');
  await keys('Escape');
  eq([isOpen(el), here()], [false, 'text'], 'Escape closed: nothing');
  el.value = '';
  await settled();
  await keys('ArrowDown');
  const t = new Date(), iso = `${String(t.getFullYear()).padStart(4, '0')}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  eq(here(), iso, 'no text: the calendar opens on today');
  await keys('Escape');
  el.setAttribute('min', '2099-01-01');
  await keys('ArrowDown');
  eq(here(), '2099-01-01', 'with min after today: on the first allowed day');
});

await test('ui-date-picker: the box draws the focus ring while the text has focus, and none while focus is in the calendar, in every engine', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  const ring = () => getComputedStyle(el).outlineStyle;
  eq(ring(), 'none', 'no focus: no ring');
  el.focus();
  await settled();
  eq([here(), ring()], ['text', 'solid'], 'the text has focus: the box rings');
  await keys('ArrowDown');
  eq([here(), ring()], ['2026-11-18', 'none'], 'Down: focus on a day, the box draws no ring (the day draws its own)');
  await keys('Escape');
  eq([here(), ring()], ['text', 'solid'], 'Escape: back on the text, the box rings again');
});

await test('ui-date-picker: Enter and Space on a day choose it: closed, focus on the text, one beforechange, input and change from the picker and none from the calendar', async () => {
  const f = await form(`<div lang="en">${picker()}</div>`);
  const el = f.querySelector('ui-date-picker'), log = heard(el), seen = [];
  el.addEventListener('beforechange', (e) => seen.push([e.detail.value, e.detail.previous, e.detail.reason, e.detail.source]));
  el.focus();
  await keys('ArrowDown', 'ArrowRight', 'Enter');
  eq([el.value, isOpen(el), here(), log, seen], ['2026-11-19', false, 'text', [['beforechange', true], ['input', true], ['change', true]], [['2026-11-19', '2026-11-18', 'item-press', 'keyboard']]], 'Enter');
  eq([textOf(el).textContent, calOf(el).getAttribute('value'), data(f).d], ['2026-11-19', '2026-11-19', '2026-11-19'], 'the text, the calendar and the form follow');
  log.length = 0;
  await keys('ArrowDown', 'ArrowDown', 'Space');
  eq([el.value, log.map((l) => l[0]), log.every((l) => l[1])], ['2026-11-26', ['beforechange', 'input', 'change'], true], 'Space');
  log.length = 0;
  await keys('ArrowDown', 'Enter');
  eq([el.value, log, isOpen(el)], ['2026-11-26', [], true], 'the same day is no change, and the calendar stays');
  await keys('Escape', 'ArrowDown');
  await drive([{ click: mid(day(el, '2026-11-12')) }]);
  await wait(40);
  eq([el.value, isOpen(el), here(), seen.at(-1)[2], seen.at(-1)[3]], ['2026-11-12', false, 'text', 'item-press', 'mouse'], 'a real click');
});

await test('ui-date-picker: a refused choice leaves the text, the calendar closed and its value; a script\'s choice is the same path', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  const log = heard(el);
  el.addEventListener('beforechange', (e) => e.preventDefault());
  el.focus();
  await keys('ArrowDown', 'ArrowRight', 'Enter');
  eq([el.value, isOpen(el), calOf(el).getAttribute('value'), calOf(el).value, log.map((l) => l[0])], ['2026-11-18', false, '2026-11-18', '2026-11-18', ['beforechange']], 'refused: only the picker\'s beforechange was heard');
});

await test('ui-date-picker: a press in the box opens it with focus in the text; a press outside or focus leaving closes it and moves nothing; typing while open moves the calendar', async () => {
  const f = await mount(`<div lang="en"><span id="out" tabindex="0">out</span>${picker()}<span id="after" tabindex="0">after</span></div>`);
  const el = f.querySelector('ui-date-picker');
  await drive([{ click: mid(textOf(el)) }]);
  await wait(40);
  eq([isOpen(el), here()], [true, 'text'], 'a press in the box');
  await drive([{ type: '19' }]);
  await settled();
  eq([el.value, calOf(el).getAttribute('value'), isOpen(el)], ['2026-11-1819', '2026-11-1819', true], 'typing while open: text that is no date');
  el.value = '2026-03-05';
  await settled();
  eq(calOf(el).querySelector('[data-part="title"]').textContent, 'March 2026', 'a script write moves the open calendar');
  await drive([{ click: mid(f.querySelector('#out')) }]);
  await wait(40);
  eq([isOpen(el), document.activeElement.id], [false, 'out'], 'a press outside: closed, and focus is where the press put it');
  await keys('Shift+Tab');
  await drive([{ click: mid(textOf(el)) }]);
  await wait(40);
  eq(isOpen(el), true, 'opened again');
  f.querySelector('#after').focus();
  await settled();
  eq([isOpen(el), document.activeElement.id], [false, 'after'], 'focus leaving: closed, focus stays where it went');
});

await test('ui-date-picker: click a day, type a different date, reopen: the calendar shows the typed date', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  el.focus();
  await keys('ArrowDown');
  await drive([{ click: mid(day(el, '2026-11-20')) }]);
  await wait(40);
  eq(el.value, '2026-11-20', 'chosen');
  el.select();
  await drive([{ type: '2027-02-14' }]);
  await settled();
  await keys('ArrowDown');
  eq([here(), calOf(el).querySelector('[data-part="title"]').textContent, calOf(el).querySelector('[aria-selected="true"]')?.dataset.date], ['2027-02-14', 'February 2027', '2027-02-14'], 'the typed date');
});

await test('ui-date-picker: min and max: a day outside is disabled in the calendar, and no key or click chooses it', async () => {
  const el = await mount(`<div lang="en">${picker(' value="2026-11-18" min="2026-11-10" max="2026-11-20"')}</div>`).then((r) => r.firstElementChild);
  const log = heard(el);
  el.focus();
  await keys('ArrowDown', 'End');
  eq([here(), day(el, '2026-11-21').getAttribute('aria-disabled')], ['2026-11-20', 'true'], 'End stops at max');
  await keys('Enter');
  eq([el.value, log.map((l) => l[0])], ['2026-11-20', ['beforechange', 'input', 'change']], 'the last allowed day is chosen');
  log.length = 0;
  await keys('ArrowDown');
  await drive([{ click: mid(day(el, '2026-11-25')) }]);
  await wait(40);
  eq([el.value, isOpen(el), log], ['2026-11-20', true, []], 'a click on a disabled day chooses nothing and the calendar stays');
});

await test('ui-date-picker: a held Enter chooses once and submits nothing; the next Enter on the text submits; focus leaving ends the hold', async () => {
  const f = await form(`<div lang="en">${picker()}</div>`);
  const el = f.querySelector('ui-date-picker'), log = [], submits = [], downs = [];
  el.addEventListener('change', () => log.push(el.value));
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('d')); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter') downs.push(e.repeat); }, { capture: true, signal: AbortSignal.timeout(20000) });
  el.focus();
  await keys('ArrowDown', 'ArrowRight');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  await settled();
  eq([downs, el.value, isOpen(el), log, submits], [[false, true, true], '2026-11-19', false, ['2026-11-19'], []], 'three keydowns, two repeats: chosen once, no submit');
  await keys('Enter');
  await wait(50);
  eq(submits, ['2026-11-19'], 'one Enter after the release submits');
  // A hold that never sees its keyup: focus leaves, and the next Enter is not swallowed. No keyup is sent before it (a keyup would end the hold by itself).
  await keys('ArrowDown', 'ArrowRight');
  await drive([{ keydown: 'Enter' }]);
  await settled();
  eq([el.value, isOpen(el)], ['2026-11-20', false], 'a second day chosen, the key still down');
  textOf(el).blur();
  textOf(el).focus();
  submits.length = 0;
  try {
    await keys('Enter');
    await wait(50);
    eq(submits.length, 1, 'after focus left, Enter submits');
  } finally { await drive([{ keyup: 'Enter' }]); }
});

await test('ui-date-picker: a held Space on a day chooses once and types nothing into the text; the next Space after the release types one; Enter is swallowed the same way', async () => {
  const f = await form(`<div lang="en">${picker()}</div><button type="submit" hidden>go</button>`);
  const el = f.querySelector('ui-date-picker'), log = heard(el), submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(el.value); });
  el.focus();
  await keys('ArrowDown', 'ArrowRight');
  await drive([{ keydown: 'Space' }, { keydown: 'Space' }, { keydown: 'Space' }, { keyup: 'Space' }]);
  await wait(50);
  await settled();
  eq([el.value, textOf(el).textContent, log.map((l) => l[0]), isOpen(el)], ['2026-11-19', '2026-11-19', ['beforechange', 'input', 'change'], false], 'chosen once; the repeats typed no space');
  log.length = 0;
  await keys('Space');
  eq([el.value, log.map((l) => l[0])], ['2026-11-19 ', ['beforechange', 'input']], 'after the release a Space types as in any text box');
  el.setValue('2026-11-19');
  await settled();
  log.length = 0;
  await keys('ArrowDown', 'ArrowRight');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  eq([el.value, submits], ['2026-11-20', []], 'a held Enter chose once and submitted nothing');
});

await test('ui-date-picker: Escape inside an open modal dialog closes the calendar and keeps the dialog; the next Escape closes the dialog', async () => {
  const stage = await mount(`<dialog id="dlg" lang="en"><p>Pick</p>${picker()}</dialog>`);
  const dlg = stage, el = dlg.querySelector('ui-date-picker');
  dlg.showModal();
  try {
    el.focus();
    await keys('ArrowDown');
    eq([isOpen(el), dlg.open, here()], [true, true, '2026-11-18'], 'open inside the dialog');
    await keys('Escape');
    eq([isOpen(el), dlg.open, here()], [false, true, 'text'], 'the calendar closed and the dialog stayed');
    await keys('Escape');
    eq(dlg.open, false, 'the next Escape closed the dialog');
  } finally { if (dlg.open) dlg.close(); }
});

await test('ui-date-picker: disabled never opens; open is a property that fires nothing', async () => {
  const off = await mount(`<div lang="en">${picker(' disabled')}</div>`).then((r) => r.firstElementChild);
  const log = heard(off);
  off.open = true;
  await keys('ArrowDown');
  eq([isOpen(off), off.open, calOf(off).hasAttribute('disabled'), log], [false, false, true, []], 'disabled');
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  const olog = heard(el);
  el.open = true;
  await settled();
  eq([isOpen(el), el.matches(':state(open)')], [true, true], 'open = true');
  el.open = false;
  await settled();
  eq([isOpen(el), olog], [false, []], 'open = false; no event');
});

await test('ui-date-picker: readonly, it never opens: no key, press or open = true opens it, one open when it becomes readonly closes, and Enter submits', async () => {
  // The opposite first: the same picker, not readonly, opens by each way.
  const f = await form(`<div lang="en"><span id="out" tabindex="0">out</span>${picker(' value="2026-11-18"')}</div><button type="submit" hidden>go</button>`);
  const ro = f.querySelector('ui-date-picker'), rlog = heard(ro), submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(isOpen(ro)); });
  textOf(ro).focus();
  await keys('ArrowDown');
  eq(isOpen(ro), true, 'editable: Down opens it');
  ro.toggleAttribute('readonly', true);
  await settled();
  eq([isOpen(ro), ro.open, ro.matches(':state(open)')], [false, false, false], 'readonly while open: it closes');
  textOf(ro).focus();
  await keys('ArrowDown', 'Alt+ArrowDown');
  eq([isOpen(ro), here()], [false, 'text'], 'readonly: Down and Alt+Down open nothing, focus stays in the text');
  await drive([{ click: mid(textOf(ro)) }]);
  await wait(40);
  eq(isOpen(ro), false, 'a press in the box opens nothing');
  ro.open = true;
  await settled();
  eq([isOpen(ro), ro.open], [false, false], 'open = true opens nothing');
  textOf(ro).focus();
  await keys('Enter');
  await wait(40);
  eq([ro.value, rlog, submits], ['2026-11-18', [], [false]], 'Enter submits, as a readonly input does, and nothing changed');
  ro.removeAttribute('readonly');
  await settled();
  textOf(ro).focus();
  await keys('ArrowDown');
  eq(isOpen(ro), true, 'editable again: Down opens it');
});

await test('ui-date-picker: a value set before the parts exist, and a date picker moved or removed while open', async () => {
  const el = document.createElement('ui-date-picker');
  el.setAttribute('aria-label', 'When');
  el.value = '2027-03-05';
  const holder = await mount('<div lang="en"></div>');
  holder.append(el);
  await el.settled;
  eq([textOf(el).textContent, calOf(el).getAttribute('value')], ['2027-03-05', '2027-03-05'], 'a property written before it connected');
  el.focus();
  await keys('ArrowDown');
  eq([isOpen(el), here(), calOf(el).querySelector('[data-part="title"]').textContent], [true, '2027-03-05', 'March 2027'], 'it opens on that date');
  el.remove();
  await wait(0);
  holder.append(el);
  await el.settled;
  eq(isOpen(el), false, 'removed and added again: closed');
  el.remove();
});

await test('ui-date-picker: with the calendar open by a press, Down moves focus from the text into it', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  await drive([{ click: mid(textOf(el)) }]);
  await wait(40);
  eq([isOpen(el), here()], [true, 'text'], 'opened by the press, focus in the text');
  await keys('ArrowDown');
  eq([isOpen(el), here()], [true, '2026-11-18'], 'Down: focus on the day');
  await keys('Alt+ArrowUp');
  eq([isOpen(el), here()], [false, 'text'], 'Alt+Up from inside the calendar closes it and returns to the text');
});

await test('ui-date-picker: each open shows the text\'s date, not the month the person last moved to: by Down and by a press', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  const title = () => calOf(el).querySelector('[data-part="title"]').textContent;
  el.focus();
  await keys('ArrowDown', 'PageDown');
  eq([here(), title()], ['2026-12-18', 'December 2026'], 'moved a month on');
  await keys('Escape', 'ArrowDown');
  eq([isOpen(el), here(), title()], [true, '2026-11-18', 'November 2026'], 'Down: focus on the text\'s date');
  await keys('PageDown', 'Escape');
  await drive([{ click: mid(textOf(el)) }]);
  await wait(40);
  eq([isOpen(el), here(), title(), calOf(el).querySelector('[tabindex="0"][data-date]')?.dataset.date], [true, 'text', 'November 2026', '2026-11-18'], 'a press: the text\'s month and its day as the tab stop');
});

await test('ui-date-picker: Tab from the text with the calendar open goes into it: the previous and next controls and the day are three stops', async () => {
  const f = await mount(`<div lang="en">${picker()}<span id="after" tabindex="0">after</span></div>`);
  const el = f.querySelector('ui-date-picker');
  await drive([{ click: mid(textOf(el)) }]);
  await wait(40);
  eq([isOpen(el), here()], [true, 'text'], 'open by a press, focus in the text');
  await keys('Tab');
  eq(here(), 'prev', 'Tab: the previous-month control');
  await keys('Tab');
  eq(here(), 'next', 'Tab: the next-month control');
  await keys('Tab');
  eq(here(), '2026-11-18', 'Tab: the day');
  await keys('Tab');
  eq(document.activeElement.id, 'after', 'Tab: the next field');
});

await test('ui-date-picker: a calendar the browser or the page hides is closed here too: the state, aria-expanded and open follow', async () => {
  const el = await mount(`<div lang="en">${picker()}</div>`).then((r) => r.firstElementChild);
  el.focus();
  await keys('ArrowDown');
  eq([isOpen(el), el.open, textOf(el).getAttribute('aria-expanded')], [true, true, 'true'], 'open');
  const toggled = new Promise((resolve) => calOf(el).addEventListener('toggle', resolve, { once: true }));
  calOf(el).hidePopover();
  await toggled;
  await settled();
  eq([isOpen(el), el.open, el.matches(':state(open)'), textOf(el).getAttribute('aria-expanded')], [false, false, false, 'false'], 'the page\'s hidePopover(): the record follows, with no key pressed');
});

await test('ui-date-picker: at the bottom of the viewport the calendar opens above the box, M from it', async () => {
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const root = await mount(`<div class="scope" lang="en" style="font-size:${F}px; position: fixed; left: 0; bottom: 0; width: 20em">${picker()}</div>`);
    const el = root.firstElementChild;
    el.focus();
    await keys('ArrowDown');
    const b = el.getBoundingClientRect(), l = calOf(el).getBoundingClientRect();
    eq(isOpen(el), true, `${F}px: open`);
    near(b.top - l.bottom, M, `${F}px: the calendar sits M above the box`);
    eq(l.bottom <= b.top, true, `${F}px: wholly above`);
  }
});

// L-044: right to left, the calendar mirrors ltr's placement, by one anchor() inset per axis (under rtl Firefox put its area left of the box, past the viewport).
await test('ui-date-picker: under dir=rtl the calendar is the mirror of ltr\'s: under the box from its right edge, flush with the viewport\'s left edge where it would run past it, flipped above near the bottom', async () => {
  await mirrored('the calendar', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-date-picker id="d" aria-label="Departure" value="2026-11-18" style="position:fixed;width:160px;${at}"></ui-date-picker></div>`,
    async () => { document.getElementById('d').open = true; return document.getElementById('d').querySelector('[data-part="calendar"]'); });
});

// L-083: time. A2UI's DateTimeInput (enableDate, enableTime) is `mode`: date, datetime or time.
await test('ui-date-picker: mode datetime and time: the text is yyyy-mm-ddThh:mm or ISO hh:mm (taken in every locale, en here), or invalid; the calendar shows the date part', async () => {
  const f = await mount(`<div lang="en" id="m">${picker(' mode="datetime" value="2026-11-18T09:30" min="2026-11-10" max="2026-11-20"')}${picker(' mode="time" value="09:30" min="08:00" max="17:00"')}</div>`);
  const [dt, tm] = f.querySelectorAll('ui-date-picker');
  const flags = (el) => { const v = el.validity; return ['badInput', 'rangeUnderflow', 'rangeOverflow', 'valueMissing'].filter((k) => v[k]); };
  eq([flags(dt), calOf(dt).getAttribute('value'), calOf(dt).getAttribute('min')], [[], '2026-11-18', '2026-11-10'], 'datetime: valid, the calendar has the date part');
  for (const [text, want] of [['2026-11-18T24:00', ['badInput']], ['2026-11-18 09:30', ['badInput']], ['2026-11-18', ['badInput']], ['2026-02-30T09:30', ['badInput']], ['2026-11-21T09:30', ['rangeOverflow']], ['2026-11-09T23:59', ['rangeUnderflow']], ['2026-11-20T23:59', []], ['', []]]) {
    dt.value = text; await settled();
    eq(flags(dt), want, `datetime ${JSON.stringify(text)}`);
  }
  for (const [text, want] of [['23:59', ['rangeOverflow']], ['07:59', ['rangeUnderflow']], ['9:30', ['badInput']], ['12:60', ['badInput']], ['24:00', ['badInput']], ['2026-11-18', ['badInput']], ['08:00', []], ['17:00', []]]) {
    tm.value = text; await settled();
    eq(flags(tm), want, `time ${JSON.stringify(text)}`);
  }
  const part = textOf(tm);
  eq([part.getAttribute('role'), part.getAttribute('aria-haspopup'), part.getAttribute('aria-expanded'), part.getAttribute('aria-controls')], ['textbox', null, null, null], 'time: a plain textbox');
  eq(textOf(dt).getAttribute('role'), 'combobox', 'datetime keeps the combobox');
});

await test('ui-date-picker: mode datetime: choosing a day keeps the time typed, else 00:00; mode time never opens', async () => {
  const f = await mount(`<div lang="en">${picker(' mode="datetime" value="2026-11-18T09:30"')}${picker(' mode="datetime"')}${picker(' mode="time" value="09:30"')}</div>`);
  const [a, b, t] = f.querySelectorAll('ui-date-picker');
  a.focus();
  await keys('ArrowDown', 'ArrowRight', 'Enter');
  eq(a.value, '2026-11-19T09:30', 'the time stays');
  eq(calOf(a).getAttribute('value'), '2026-11-19', 'the calendar has the date');
  b.focus();
  await keys('ArrowDown');
  await drive([{ click: mid(day(b, [...calOf(b).querySelectorAll('[data-part="day"][data-date]')].find((d) => d.dataset.date.endsWith('-15')).dataset.date)) }]);
  await wait(40);
  eq(/^\d{4}-\d{2}-15T00:00$/.test(b.value), true, `no time: 00:00 (${b.value})`);
  t.focus();
  await keys('ArrowDown');
  t.open = true; await settled();
  await drive([{ click: mid(textOf(t)) }]);
  await wait(40);
  eq([t.open, isOpen(t), t.hasAttribute('data-open')], [false, false, false], 'time: never opens');
});

await test('ui-date-picker: mode time on the 24-hour clock (lang en-GB): Up and Down step the hour before the colon and the minute after it, wrapping inside the part, one change each; empty becomes 00:00', async () => {
  const f = await mount(`<form lang="en-GB">${picker(' mode="time" value="09:30"')}${picker(' mode="time" value="23:59" id="w"')}${picker(' mode="time"  id="e"')}</form>`);
  const [el, w, e] = f.querySelectorAll('ui-date-picker');
  const log = heard(el);
  el.focus();
  getSelection().collapse(textOf(el).firstChild, 0);
  await keys('ArrowUp');
  eq([el.value, log.map((l) => l[0])], ['10:30', ['beforechange', 'input', 'change']], 'Up at the hour');
  eq(getSelection().anchorOffset, 0, 'the caret stays');
  getSelection().collapse(textOf(el).firstChild, 4);
  await keys('ArrowDown', 'ArrowDown');
  eq(el.value, '10:28', 'Down twice at the minute');
  w.focus();
  getSelection().collapse(textOf(w).firstChild, 5);
  await keys('ArrowUp');
  eq(w.value, '23:00', 'the minute wraps and the hour stays');
  getSelection().collapse(textOf(w).firstChild, 1);
  await keys('ArrowUp');
  eq(w.value, '00:00', 'the hour wraps');
  e.focus();
  await keys('ArrowDown');
  eq(e.value, '00:00', 'empty becomes 00:00');
  eq(isOpen(e), false, 'Down opens nothing');
  el.readonly = true; await settled();
  el.focus(); await keys('ArrowUp');
  eq(el.value, '10:28', 'readonly steps nothing');
});

await test('ui-date-picker: the button: named and out of the tab order, a press opens the calendar and the next closes it, the focus in the text; disabled, readonly and in mode time it opens nothing', async () => {
  const f = await mount(`<div lang="en">${picker()}<span id="after" tabindex="0">after</span></div>`);
  const el = f.querySelector('ui-date-picker'), trigger = triggerOf(el), attr = (n) => trigger.getAttribute(n);
  eq([attr('role'), attr('tabindex'), attr('aria-label'), attr('aria-haspopup'), attr('aria-controls') === calOf(el).id, attr('aria-expanded')], ['button', '-1', 'Choose date', 'dialog', true, 'false'], 'what it is');
  const log = heard(el);
  await drive([{ click: mid(trigger) }]); await wait(40); await settled();
  eq([isOpen(el), here(), attr('aria-expanded')], [true, 'text', 'true'], 'a press opens the calendar, the focus in the text');
  await drive([{ click: mid(trigger) }]); await wait(40); await settled();
  eq([isOpen(el), here(), attr('aria-expanded')], [false, 'text', 'false'], 'the next press closes it');
  eq([log, el.value], [[], '2026-11-18'], 'neither changes the value');
  await keys('Tab');
  eq(document.activeElement?.id, 'after', 'Tab from the text passes it by');
  for (const name of ['readonly', 'disabled']) {
    el.setAttribute(name, ''); await settled();
    await drive([{ click: mid(trigger) }]); await wait(40); await settled();
    eq([isOpen(el), trigger.getBoundingClientRect().width > 0], [false, true], `${name}: drawn, and opens nothing`);
    el.removeAttribute(name); await settled();
  }
  el.mode = 'time'; await settled(); eq([trigger.hidden, getComputedStyle(trigger).display], [true, 'none'], 'mode time has no calendar, so no button');
  el.mode = 'date'; await settled(); eq(trigger.hidden, false, 'and mode date has it again');
});

await test('ui-date-picker: a name the page gave its button stays, and the locale\'s phrase names the kit\'s own', async () => {
  const f = await mount('<div lang="en"><ui-date-picker aria-label="Departure"><span data-part="trigger" role="button" tabindex="-1" aria-label="Open">+</span></ui-date-picker></div>');
  const el = f.querySelector('ui-date-picker');
  eq([triggerOf(el).getAttribute('aria-label'), triggerOf(el).textContent, el.querySelectorAll('[data-part="trigger"]').length], ['Open', '+', 1], 'the author\'s part is used as written');
});

await test('ui-date-picker: mode time: geometry at 10, 14 and 22px is the date box\'s: H tall, the text two margins in', async () => {
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, E = 2 * M;
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em" lang="en">${picker(' mode="time" value="09:30" style="width: 20em"')}</div>`);
    const el = root.firstElementChild, part = textOf(el), b = el.getBoundingClientRect();
    near(b.height, H, `${F}px: H`);
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - b.left, E, `${F}px: text two margins in`);
    near(b.right - part.getBoundingClientRect().right, E, `${F}px: and ends two margins from the end, with no button`);
    eq(triggerOf(el).getBoundingClientRect().width, 0, `${F}px: the button is hidden`);
  }
});

// L-089: the time follows the locale (D87): the 12-hour clock with AM and PM where the nearest lang uses it; the value ISO on the 24-hour clock (UITextElement's seam).
await test('ui-date-picker: mode time follows the nearest lang: en shows h:mm AM or PM and takes it and ISO hh:mm, en-GB and de take hh:mm alone, ko puts the period first; the value is ISO', async () => {
  const tp = (name, attrs) => `<ui-date-picker aria-label="When" name="${name}" mode="time"${attrs}></ui-date-picker>`;
  const f = await form(`<div lang="en">${tp('d', ' value="21:30" min="08:00" max="22:00"')}<div lang="de">${tp('de', ' value="9:30 PM"')}</div></div><div lang="ko">${tp('ko', ' value="21:30"')}</div><div lang="en-GB">${tp('gb', ' value="9:30 PM"')}</div>`);
  const [en, de, ko, gb] = f.querySelectorAll('ui-date-picker');
  const flags = (el) => { const v = el.validity; return ['badInput', 'rangeUnderflow', 'rangeOverflow', 'valueMissing'].filter((k) => v[k]); };
  eq([en.value, textOf(en).textContent, flags(en), data(f).d], ['21:30', '9:30 PM', [], '21:30'], 'en: the attribute\'s 21:30 is the value and shows as 9:30 PM');
  eq([de.value, flags(de), gb.value, flags(gb)], ['21:30', [], '21:30', []], 'de, the nearest lang, and en-GB write no period but read one (D142): a 12-hour time is its ISO value');
  eq([ko.value, textOf(ko).textContent, flags(ko)], ['21:30', '오후 9:30', []], 'ko: the period first');
  for (const [write, value, shown, want] of [['9:30 pm', '21:30', '9:30 PM', []], ['9:30PM', '21:30', '9:30 PM', []], ['09:30 a', '09:30', '9:30 AM', []], ['12:00 AM', '00:00', '12:00 AM', ['rangeUnderflow']], ['12:00 PM', '12:00', '12:00 PM', []], ['10:30 PM', '22:30', '10:30 PM', ['rangeOverflow']], ['9:30', '9:30', '9:30', ['badInput']], ['13:00 PM', '13:00 PM', '13:00 PM', ['badInput']], ['0:30 AM', '0:30 AM', '0:30 AM', ['badInput']], ['AM 9:30 PM', 'AM 9:30 PM', 'AM 9:30 PM', ['badInput']]]) {
    en.value = write; await settled();
    eq([en.value, textOf(en).textContent, flags(en), data(f).d], [value, shown, want, value], `en: a write of ${JSON.stringify(write)}`);
  }
  en.value = '22:30'; await settled();
  eq(en.validationMessage.includes('10:00 PM'), true, `the limit is named in the locale's form (${en.validationMessage})`);
  gb.value = '21:30'; await settled();
  eq([textOf(gb).textContent, flags(gb), data(f).gb], ['21:30', [], '21:30'], 'en-GB: hh:mm');
  const g = await form(`<div lang="en">${tp('r', ' value="9:30 AM"')}</div>`), r = g.querySelector('ui-date-picker');
  r.value = '13:15'; await settled();
  g.reset(); await settled();
  eq([r.value, textOf(r).textContent], ['09:30', '9:30 AM'], 'a reset returns to the attribute, kept as ISO and shown in the clock');
});

await test('ui-date-picker: mode time in en: typing, an agent\'s setValue and beforechange carry ISO; a time typed as 21:30 stays while typing and shows as 9:30 PM when focus leaves', async () => {
  const f = await form(`<div lang="en">${picker(' mode="time"')}</div>`);
  const el = f.querySelector('ui-date-picker'), log = heard(el), seen = [];
  el.addEventListener('beforechange', (e) => seen.push([e.detail.value, e.detail.reason]));
  el.focus();
  await drive([{ type: '7:05 pm' }]);
  await settled();
  eq([el.value, textOf(el).textContent, data(f).d, seen.at(-1)], ['19:05', '7:05 pm', '19:05', ['19:05', 'input-change']], 'typed: the value and the detail are ISO, the text stays as typed');
  el.select();
  await drive([{ type: '21:30' }]);
  await settled();
  eq([el.value, textOf(el).textContent], ['21:30', '21:30'], 'typed as ISO: kept while typing');
  log.length = 0;
  textOf(el).blur();
  await settled();
  eq([textOf(el).textContent, el.value, log.map((l) => l[0])], ['9:30 PM', '21:30', ['change']], 'focus left: one change for the edit, and the text shows the clock\'s form');
  seen.length = 0;
  eq(el.setValue('8:00 AM'), true, 'setValue in the locale\'s form');
  await settled();
  eq([el.value, textOf(el).textContent, seen], ['08:00', '8:00 AM', [['08:00', 'imperative']]], 'an agent\'s 8:00 AM is 08:00');
  el.value = '';
  await settled();
  eq(textOf(el).textContent, '', 'empty');
});

await test('ui-date-picker: mode time on the 12-hour clock (lang en): Up and Down step the hour inside its period, the minute, and AM and PM as a part of their own; the value is ISO, the text the locale\'s', async () => {
  const f = await mount(`<form lang="en">${picker(' mode="time" value="9:30 AM"')}${picker(' mode="time" value="11:15 AM" id="h"')}${picker(' mode="time" id="i"')}${picker(' mode="time" id="e"')}</form>`);
  const [el, h, i, e] = f.querySelectorAll('ui-date-picker');
  const log = heard(el), seen = [];
  el.addEventListener('beforechange', (ev) => seen.push(ev.detail.value));
  const at = (p, n) => getSelection().collapse(textOf(p).firstChild, n);
  const shown = (p) => textOf(p).textContent;
  el.focus(); at(el, 0);
  await keys('ArrowUp');
  eq([el.value, shown(el), log.map((l) => l[0]), seen, getSelection().anchorOffset], ['10:30', '10:30 AM', ['beforechange', 'input', 'change'], ['10:30'], 0], 'Up at the hour: the value and the detail ISO, the caret stays');
  at(el, 8);
  await keys('ArrowUp');
  eq([el.value, shown(el), getSelection().anchorOffset >= 6], ['22:30', '10:30 PM', true], 'Up on the period: PM, the caret still on it');
  await keys('ArrowDown');
  eq(shown(el), '10:30 AM', 'Down on the period: AM');
  await keys('ArrowDown');
  eq(shown(el), '10:30 PM', 'and Down again: PM, each key turns it');
  at(el, 4);
  await keys('ArrowDown');
  eq([el.value, shown(el)], ['22:29', '10:29 PM'], 'Down at the minute');
  h.focus(); at(h, 1);
  await keys('ArrowUp');
  eq([h.value, shown(h)], ['00:15', '12:15 AM'], '11 AM up is 12 AM: the hour wraps inside its period');
  at(h, 1);
  await keys('ArrowUp');
  eq(shown(h), '1:15 AM', '12 AM up is 1 AM');
  at(h, 0);
  await keys('ArrowDown', 'ArrowDown');
  eq(shown(h), '11:15 AM', 'down past 12 back to 11, still AM');
  i.focus();
  await drive([{ type: '21:30' }]);
  await settled();
  at(i, 4);
  await keys('ArrowUp');
  eq([i.value, shown(i), getSelection().anchorOffset], ['21:31', '9:31 PM', 3], 'a time typed as 21:30 is stepped and shown in the locale\'s form, the caret as far into the minute');
  el.value = '09:30'; await settled();
  el.focus(); // from another picker: focus() puts the caret at the end, on the part element in some engines, in the text node in others
  await keys('ArrowUp');
  eq([el.value, shown(el)], ['21:30', '9:30 PM'], 'a caret at the end, on the part itself, is on the period');
  e.focus();
  await keys('ArrowUp');
  eq([e.value, shown(e), isOpen(e)], ['00:00', '12:00 AM', false], 'empty becomes midnight in the locale\'s form, and nothing opens');
});

await test('ui-date-picker: mode time: a 12-hour time widens a box its content sizes by the measure of its longer text, and no more', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px; display: flex; flex-direction: column; align-items: start"><div lang="en">${picker(' mode="time" value="12:45 PM"')}</div><div lang="en-GB">${picker(' mode="time" value="12:45"')}</div></div>`);
    const [wide, narrow] = root.querySelectorAll('ui-date-picker');
    const measure = (el) => { const r = document.createRange(); r.selectNodeContents(textOf(el)); return r.getBoundingClientRect().width; };
    const dw = wide.getBoundingClientRect().width - narrow.getBoundingClientRect().width, dt = measure(wide) - measure(narrow);
    eq(dt > 0, true, `${F}px: the 12-hour text is longer`);
    if (!(Math.abs(dw - dt) <= 0.05)) throw new Error(`${F}px: the box widens by the text's measure: ${dw} against ${dt}`);
  }
});

// A locale provider for the tests: its table is a signal a test writes.
class DpLocale extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  table = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.table, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('dp-locale', DpLocale);

await test('ui-date-picker: the popup is named by the phrase chooseDate: English with no provider, a fr table, live, an author name kept (L-229)', async () => {
  const label = (el) => calOf(el).getAttribute('aria-label');
  const none = (await mount(`<div lang="fr">${picker()}</div>`)).querySelector('ui-date-picker');
  eq(label(none), 'Choose date', 'no provider: today\'s name');
  const root = await mount(`<dp-locale><div lang="fr">${picker()}</div><div lang="en">${picker()}</div></dp-locale>`);
  const [fr, en] = root.querySelectorAll('ui-date-picker');
  eq(label(fr), 'Choose date', 'a provider with no table');
  root.table.value = { phrases: { fr: { chooseDate: 'Choisir une date' } } };
  await wait(30);
  eq([label(fr), label(en)], ['Choisir une date', 'Choose date'], 'a fr table names the fr picker only');
  root.table.value = { phrases: { fr: { chooseDate: 'Date' } } };
  await wait(30);
  eq(label(fr), 'Date', 'a live change renames');
  const own = await mount(`<dp-locale><div lang="fr"><ui-date-picker aria-label="Départ" name="d"><ui-calendar data-part="calendar" aria-label="Mon calendrier"></ui-calendar></ui-date-picker></div></dp-locale>`);
  own.table.value = { phrases: { fr: { chooseDate: 'Choisir une date' } } };
  await wait(30);
  eq(label(own.querySelector('ui-date-picker')), 'Mon calendrier', 'an author\'s own name is kept');
});

// Datetime text in the locale (L-239, P13; D87, D130). The provider is `dp-locale` above: its table is { dates, hourCycle }.
const dt = (lang, value = '2026-12-08T21:30', attrs = '') => `<div lang="${lang}"><ui-date-picker aria-label="At" name="at" mode="datetime"${value === null ? '' : ` value="${value}"`}${attrs}></ui-date-picker></div>`;
const dtShown = (el) => textOf(el).textContent;
const BIDI_MARKS = /[‎‏؜‪-‮⁦-⁩]/u;
const BIDI_ALL = new RegExp(BIDI_MARKS.source, 'gu');
const withLocale = async (table, inner) => { const root = await mount(`<dp-locale>${inner}</dp-locale>`); root.table.value = table; await soon(); return root; };
/** Types a text into an emptied picker and leaves it, as a person does. */
const typeIn = async (el, text) => { el.value = ''; await typed(el, text); textOf(el).blur(); await settled(); };
/** Replaces the text in place (select all, type) and leaves, with no write of the value in between. */
const retype = async (el, text) => { el.focus(); el.select(); await drive([{ type: text }]); await settled(); textOf(el).blur(); await settled(); };
const dtLog = (el) => { const log = []; for (const n of ['beforechange', 'input', 'change']) el.addEventListener(n, (e) => { if (e.target === el) log.push(n === 'beforechange' ? `${n}:${e.detail.value}` : `${n}:${el.value}`); }); return log; };
const intlText = (l, h = 21, m = 5) => new Intl.DateTimeFormat(l, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', calendar: 'gregory', numberingSystem: 'latn', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 8, h, m));

await test('ui-date-picker datetime under the locale dates: en shows "12/8/2026, 9:30 PM" and reads it as 2026-12-08T21:30; the value, the form value and the calendar are ISO', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form>${dt('en')}</form>`);
  const el = root.querySelector('ui-date-picker');
  eq([dtShown(el), el.value, new FormData(root.querySelector('form')).get('at'), calOf(el).getAttribute('value')], ['12/8/2026, 9:30 PM', '2026-12-08T21:30', '2026-12-08T21:30', '2026-12-08'], 'shown in the locale, held in ISO');
  const log = dtLog(el);
  await typeIn(el, '12/9/2026, 10:05 AM');
  eq([el.value, el.validity.valid, dtShown(el), calOf(el).getAttribute('value'), log.filter((x) => x.startsWith('change')), log.at(-2), log.filter((x) => x.startsWith('beforechange:12')).length > 0 && log.filter((x) => x.startsWith('change')).length], ['2026-12-09T10:05', true, '12/9/2026, 10:05 AM', '2026-12-09', ['change:2026-12-09T10:05'], 'input:2026-12-09T10:05', 1], 'typed text is the ISO value, one change, the text kept');
  for (const [text, want] of [['12/10/2026 9:30pm', '2026-12-10T21:30'], ['2026-12-11T21:30', '2026-12-11T21:30'], ['12/8/2026T9:30 PM', '2026-12-08T21:30'], ['2026-12-12 21:30', '2026-12-12T21:30'], ['12/8/2026, 12:00 AM', '2026-12-08T00:00']]) {
    await typeIn(el, text);
    eq([text, el.value, el.validity.valid], [text, want, true], 'a form it reads');
  }
  await typeIn(el, '12/8/2026');
  eq([el.value, el.validity.badInput], ['12/8/2026', true], 'a date with no time is bad input');
  await typeIn(el, '12/8/2026, 13:00 PM');
  eq(el.validity.badInput, true, 'an hour past 12 with PM is bad input');
});

await test('ui-date-picker datetime under the locale dates: de, en-GB and en with h23 show the 24-hour clock in the language\'s date form; de with h12 shows 9:30 PM', async () => {
  const root = await withLocale({ dates: 'locale' }, `${dt('de')}${dt('en-GB')}`);
  const [de, gb] = root.querySelectorAll('ui-date-picker');
  eq([dtShown(de), dtShown(gb)], ['8.12.2026, 21:30', '08/12/2026, 21:30'], 'the language\'s own joining text and clock');
  await typeIn(de, '24.12.2026, 07:05'); eq([de.value, de.validity.valid, dtShown(de)], ['2026-12-24T07:05', true, '24.12.2026, 07:05'], 'de typed');
  await typeIn(gb, '24/12/2026, 07:05'); eq([gb.value, gb.validity.valid], ['2026-12-24T07:05', true], 'en-GB typed');
  await typeIn(de, '24.12.2026, 7:05 AM'); eq([de.value, de.validity.valid], ['2026-12-24T07:05', true], 'a 12-hour time with its period under a 24-hour clock is read (D142)');
  const h23 = await withLocale({ dates: 'locale', hourCycle: 'h23' }, dt('en'));
  const en = h23.querySelector('ui-date-picker');
  eq(dtShown(en), '12/8/2026, 21:30', 'en with h23');
  await typeIn(en, '12/9/2026, 21:45'); eq([en.value, en.validity.valid], ['2026-12-09T21:45', true], 'typed in h23');
  await typeIn(en, '12/9/2026, 9:45 PM'); eq([en.value, en.validity.valid], ['2026-12-09T21:45', true], 'a 12-hour text with its period under h23 is read (D142)');
  const h12 = await withLocale({ dates: 'locale', hourCycle: 'h12' }, dt('de'));
  eq(dtShown(h12.querySelector('ui-date-picker')), '8.12.2026, 9:30 PM', 'de with h12');
});

await test('ui-date-picker datetime under the locale dates: the joining text, the clock and the form are Intl\'s own in eight languages at 21:05 (not fa: Intl would write it in its own calendar), with no bidi mark, and read back', async () => {
  const langs = ['en', 'en-GB', 'de', 'fr', 'ko', 'hu', 'ar', 'he', 'fa'];
  const root = await withLocale({ dates: 'locale' }, langs.map((l) => dt(l, '2026-12-08T21:05')).join(''));
  const els = [...root.querySelectorAll('ui-date-picker')];
  const shownAll = els.map(dtShown);
  eq(shownAll.some((t) => BIDI_MARKS.test(t)), false, 'no bidi mark');
  for (const [i, l] of langs.entries()) {
    if (l === 'fa') continue; // fa is Gregorian in Latin digits here; Intl's own format would not be
    eq([l, shownAll[i]], [l, intlText(l).replace(BIDI_ALL, '').replace(/[  ]/g, ' ')], 'Intl\'s text');
  }
  for (const [i, l] of langs.entries()) {
    await typeIn(els[i], shownAll[i]);
    eq([l, els[i].value, els[i].validity.valid], [l, '2026-12-08T21:05', true], 'the shown text reads back');
  }
  const ar = els[langs.indexOf('ar')];
  await typeIn(ar, intlText('ar'));
  eq([ar.value, ar.validity.valid], ['2026-12-08T21:05', true], 'ar typed with its own marks');
});

await test('ui-date-picker datetime under the locale dates: right to left (ar, he) keeps the time when a day is chosen and shows no mark', async () => {
  const root = await withLocale({ dates: 'locale' }, `<div dir="rtl">${dt('ar')}</div><div dir="rtl">${dt('he')}</div>`);
  for (const el of root.querySelectorAll('ui-date-picker')) {
    el.focus();
    await drive([{ press: 'ArrowDown' }, { press: 'ArrowLeft' }, { press: 'Enter' }]); await settled();
    eq([el.value, el.open, BIDI_MARKS.test(dtShown(el))], ['2026-12-09T21:30', false, false], 'the next day by the arrow in rtl, the time kept, no mark in the text');
  }
});

await test('ui-date-picker datetime under the locale dates: choosing a day keeps the typed time and shows it in the form', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form>${dt('en', null)}</form>`);
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, '12/8/2026, 9:30 PM');
  const log = dtLog(el);
  el.focus(); await drive([{ press: 'ArrowDown' }, { press: 'ArrowRight' }, { press: 'Enter' }]); await settled();
  eq([el.value, dtShown(el), data(root.querySelector('form')).at, calOf(el).getAttribute('value'), log], ['2026-12-09T21:30', '12/9/2026, 9:30 PM', '2026-12-09T21:30', '2026-12-09', ['beforechange:2026-12-09T21:30', 'input:2026-12-09T21:30', 'change:2026-12-09T21:30']], 'the day moved, the time kept, ISO in every event');
  const bare = await withLocale({ dates: 'locale' }, dt('en', null));
  const b = bare.querySelector('ui-date-picker');
  b.focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); await settled();
  eq([/T00:00$/.test(b.value), /, 12:00 AM$/.test(dtShown(b))], [true, true], 'with no time typed, 00:00 shown as 12:00 AM');
});

await test('ui-date-picker datetime under the locale dates: a change of dates or of hour-cycle reads typed text again; a script\'s write is canonical only and stays as it was', async () => {
  const root = await withLocale({}, `${dt('de', null)}${dt('en', null)}`);
  const [de, en] = root.querySelectorAll('ui-date-picker');
  const loc = root;
  await typeIn(de, '24.12.2026, 07:05'); await typeIn(en, '12/24/2026, 7:05 AM');
  eq([de.value, de.validity.badInput, en.validity.badInput], ['24.12.2026, 07:05', true, true], 'no opt-in: bad input');
  const logs = [dtLog(de), dtLog(en)];
  loc.table.value = { dates: 'locale' }; await soon();
  eq([de.value, de.validity.valid, dtShown(de), en.value, en.validity.valid, dtShown(en), logs], ['2026-12-24T07:05', true, '24.12.2026, 07:05', '2026-12-24T07:05', true, '12/24/2026, 7:05 AM', [[], []]], 'read when dates turns to locale, nothing fired');
  loc.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
  eq([en.value, dtShown(en)], ['2026-12-24T07:05', '12/24/2026, 7:05 AM'], 'the clock changed and the picker\'s own text stays as written (D140)');
  await typeIn(en, '12/24/2026, 9:30 PM');
  eq([en.value, en.validity.valid], ['2026-12-24T21:30', true], 'a 12-hour text with its period under h23 is read (D142)');
  const heardBefore = logs[1].length;
  loc.table.value = { dates: 'locale', hourCycle: 'h12' }; await soon();
  eq([en.value, en.validity.valid, dtShown(en), logs[1].length - heardBefore], ['2026-12-24T21:30', true, '12/24/2026, 21:30', 0], 'the text typed under h23 was shown as 21:30 at focusout and stays under h12 (D140); the value stays and nothing fires when the clock changes to h12');
  en.value = '12/25/2026, 9:30 PM'; await settled();
  eq([en.value, en.validity.badInput], ['12/25/2026, 9:30 PM', true], 'locale text written is bad input');
  loc.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon(); loc.table.value = { dates: 'locale', hourCycle: 'h12' }; await soon();
  eq([en.value, en.validity.badInput], ['12/25/2026, 9:30 PM', true], 'and no change of the locale reads it');
  en.setValue('12/26/2026, 9:30 PM'); await settled();
  eq(en.validity.badInput, true, 'setValue is canonical only too');
  en.value = '2026-12-27T21:30'; await settled();
  eq([en.value, dtShown(en), en.validity.valid], ['2026-12-27T21:30', '12/27/2026, 9:30 PM', true], 'ISO written shows in the form');
  const attr = await withLocale({ dates: 'locale' }, dt('en', '12/8/2026, 9:30 PM'));
  eq(attr.querySelector('ui-date-picker').validity.badInput, true, 'locale text in the value attribute is kept and invalid');
});

await test('ui-date-picker datetime: a change of hour-cycle reads typed text again (en, h12 to h23, L-309)', async () => {
  // A change of the clock reads typed text again: "9:35" with no period is bad input under h12 and a time under h23 (the clause for datetime in the reread effect).
  const rr = await withLocale({ dates: 'locale', hourCycle: 'h12' }, dt('en', null));
  const e2 = rr.querySelector('ui-date-picker');
  await typeIn(e2, '12/8/2026, 9:35');
  eq([e2.value, e2.validity.badInput], ['12/8/2026, 9:35', true], 'under h12 a one-digit hour with no period is bad input');
  rr.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
  eq([e2.value, e2.validity.valid], ['2026-12-08T09:35', true], 'under h23 the same text reads: the hour-cycle change read it again');
});

await test('ui-date-picker datetime under the locale dates: the message names the whole form, and a limit shows its date in the form', async () => {
  const root = await withLocale({ dates: 'locale' }, `${dt('de', null, ' min="2026-12-01"')}${dt('en', null)}`);
  const [de, en] = root.querySelectorAll('ui-date-picker');
  await typeIn(de, 'x'); eq(de.validationMessage, 'Please enter a date and time as dd.mm.yyyy, hh:mm.', 'de');
  await typeIn(en, 'x'); eq(en.validationMessage, 'Please enter a date and time as mm/dd/yyyy, h:mm AM or PM.', 'en');
  await typeIn(de, '30.11.2026, 10:00'); eq(de.validationMessage, 'Please choose 1.12.2026 or a later date.', 'a limit in the language\'s form');
  const iso = await mount(dt('de', null, ' min="2026-12-01"'));
  const p = iso.querySelector('ui-date-picker');
  await typeIn(p, 'x'); eq(p.validationMessage, 'Please enter a date and time as yyyy-mm-ddThh:mm.', 'with no opt-in the message is as before');
});

await test('ui-date-picker datetime with no opt-in: nothing changes, datetime keeps ISO text on the 24-hour clock in every language and a locale form is bad input', async () => {
  for (const table of [null, {}, { dates: 'iso' }, { hourCycle: 'h12' }, { numbers: 'locale' }]) {
    const root = table ? await withLocale(table, `${dt('en')}${dt('de')}`) : await mount(`<div>${dt('en')}${dt('de')}</div>`);
    const [en, de] = root.querySelectorAll('ui-date-picker');
    eq([dtShown(en), dtShown(de)], ['2026-12-08T21:30', '2026-12-08T21:30'], `the text is ISO (${JSON.stringify(table)})`);
    await typeIn(en, '12/8/2026, 9:30 PM'); eq([en.value, en.validity.badInput], ['12/8/2026, 9:30 PM', true], 'a locale form is bad input');
    await typeIn(de, '2026-12-09T10:15'); eq([de.value, de.validity.valid, dtShown(de)], ['2026-12-09T10:15', true, '2026-12-09T10:15'], 'ISO typed');
    await typeIn(de, '2026-12-09 10:15'); eq(de.validity.badInput, true, 'a space for the T is still bad input');
  }
});

await test('ui-date-picker datetime under the locale dates: choosing a day keeps the time of text whose date part does not read (en 2/30/2026, 9:30 PM); a date alone gives midnight (L-265)', async () => {
  const root = await withLocale({ dates: 'locale' }, `${dt('en', null)}${dt('en', null)}`);
  const [bad, bare] = root.querySelectorAll('ui-date-picker');
  await typeIn(bad, '2/30/2026, 9:30 PM');
  eq(bad.validity.badInput, true, 'the date part reads as nothing');
  bad.focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); await settled();
  eq([/T21:30$/.test(bad.value), /, 9:30 PM$/.test(dtShown(bad)), bad.validity.valid], [true, true, true], 'the day chosen, the time of the text kept');
  await typeIn(bare, '12/8/2026');
  bare.focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); await settled();
  eq(/T00:00$/.test(bare.value), true, 'a date alone: midnight');
});

await test('ui-date-picker: an hour under 10 on a 24-hour clock is read in one digit (de 8.12.2026, 9:07), a time alone too, and Finnish 21.30; the 12-hour clock still needs its period (L-265)', async () => {
  const root = await withLocale({ dates: 'locale' }, `${dt('de', null)}<div lang="de"><ui-date-picker aria-label="T" mode="time"></ui-date-picker></div><div lang="fi"><ui-date-picker aria-label="T" mode="time"></ui-date-picker></div><div lang="en"><ui-date-picker aria-label="T" mode="time"></ui-date-picker></div>`);
  const [de, deTime, fi, en] = root.querySelectorAll('ui-date-picker');
  await typeIn(de, '8.12.2026, 9:07'); eq([de.value, de.validity.valid, dtShown(de)], ['2026-12-08T09:07', true, '8.12.2026, 09:07'], 'datetime, de');
  await typeIn(deTime, '9:07'); eq([deTime.value, deTime.validity.valid], ['09:07', true], 'time, de');
  await typeIn(fi, '21.30'); eq([fi.value, fi.validity.valid], ['21:30', true], 'Finnish 21.30');
  await typeIn(fi, '9.07'); eq([fi.value, fi.validity.valid], ['09:07', true], 'Finnish 9.07');
  await typeIn(deTime, '24:00'); eq(deTime.validity.badInput, true, 'hour 24 is bad input');
  await typeIn(en, '9:07'); eq([en.value, en.validity.badInput], ['9:07', true], 'a 12-hour clock with no period is bad input');
});

await test('ui-date-picker datetime under the locale dates: Intl\'s own text at 9:07 reads back in eight languages (L-265)', async () => {
  const langs = ['en', 'en-GB', 'de', 'fr', 'ko', 'hu', 'ar', 'he'];
  const root = await withLocale({ dates: 'locale' }, langs.map((l) => dt(l, null)).join(''));
  for (const [i, el] of [...root.querySelectorAll('ui-date-picker')].entries()) {
    await typeIn(el, intlText(langs[i], 9, 7));
    eq([langs[i], el.value, el.validity.valid], [langs[i], '2026-12-08T09:07', true], 'Intl\'s text with an hour under 10');
  }
});

await test('ui-date-picker datetime under the locale dates: a bidi mark in Intl\'s joining text is removed from the shown text (L-265)', async () => {
  const proto = Intl.DateTimeFormat.prototype, real = proto.formatToParts;
  // An engine whose joiner holds a mark (WebKit's Urdu holds U+200E): the date picker asks for a day and an hour together only for the joiner.
  proto.formatToParts = function (...args) {
    const parts = real.apply(this, args), o = this.resolvedOptions();
    if (!o.day || !o.hour) return parts;
    const at = parts.findIndex((p) => p.type === 'hour');
    return [...parts.slice(0, at), { type: 'literal', value: '\u200E' }, ...parts.slice(at)];
  };
  try {
    const root = await withLocale({ dates: 'locale' }, dt('nb', '2026-12-08T21:30'));
    const el = root.querySelector('ui-date-picker');
    eq([BIDI_MARKS.test(dtShown(el)), dtShown(el)], [false, '8.12.2026, 21:30'], 'no mark shown');
    await typeIn(el, dtShown(el)); eq([el.value, el.validity.valid], ['2026-12-08T21:30', true], 'and read back');
  } finally { proto.formatToParts = real; }
});

await test('ui-date-picker datetime under the locale dates: reading a long paste costs nothing (8,000 characters, ten reads under 100 ms) and reads as no date (L-265)', async () => {
  const root = await withLocale({ dates: 'locale' }, `${dt('en', null)}`);
  const el = root.querySelector('ui-date-picker');
  for (const text of ['x'.repeat(8000), '1 '.repeat(4000), `12/8/2026, ${'9'.repeat(8000)}`]) {
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) el.valueFor(text);
    const ms = performance.now() - t0;
    eq([ms < 100, el.valueFor(text)], [true, text], `ten reads of ${text.slice(0, 12)}… took ${ms.toFixed(1)}ms`);
  }
  el.focus(); const part = textOf(el); part.textContent = 'x'.repeat(8000); part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })); part.blur(); await settled();
  eq([el.validity.badInput, el.value.length], [true, 8000], 'a long paste is kept and invalid');
  await typeIn(el, '12/8/2026, 9:30 PM'); eq(el.value, '2026-12-08T21:30', 'a normal text still reads');
});

// L-267: what a chosen day keeps in datetime under the locale's dates. The time comes only from text after a joining text whose left part has the shape of a date.
const chooseDay = async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); await settled(); };
const timeOfValue = (el) => /T(\d\d:\d\d)$/.exec(el.value)?.[1];

await test('ui-date-picker datetime under the locale dates: choosing a day writes a time nobody typed from no text: a time typed alone, or a date whose separator is the time\'s, gives 00:00 (L-267)', async () => {
  const cases = [
    // A: a time typed alone, no date in the text.
    ['de', '21:30'], ['fr', '18:45'], ['en-GB', '23:59'], ['de', '10:05'], ['en', '11:30 PM'], ['en', '12:45 PM'], ['ko', '오후 11:30'],
    // B: an unread date whose separator is the time separator.
    ['fi', '8.12.26'], ['fi', '12.26'], ['da', '24.12.20'],
  ];
  const root = await withLocale({ dates: 'locale' }, cases.map(([lang]) => dt(lang, null)).join(''));
  for (const [i, el] of [...root.querySelectorAll('ui-date-picker')].entries()) {
    const [lang, text] = cases[i];
    await typeIn(el, text);
    await chooseDay(el);
    eq([lang, text, timeOfValue(el)], [lang, text, '00:00'], 'no time was typed, so midnight');
  }
});

await test('ui-date-picker datetime under the locale dates: choosing a day keeps the time after a date-shaped part and a joining text, the cap and the bidi marks held (L-267)', async () => {
  const cases = [['en', '2/30/2026, 9:30 PM', '21:30'], ['de', '30.2.2026, 21:30', '21:30'], ['en', '2/30/2026 9:30 PM', '21:30'], ['en', '2/30/2026\u200E, 9:30 PM', '21:30'], ['en', '2/30/2026,' + ' '.repeat(60) + '9:30 PM', '00:00'], ['de', '30.2.2026', '00:00']];
  const root = await withLocale({ dates: 'locale' }, cases.map(([lang]) => dt(lang, null)).join(''));
  for (const [i, el] of [...root.querySelectorAll('ui-date-picker')].entries()) {
    const [lang, text, want] = cases[i];
    el.value = text; await settled();
    await chooseDay(el);
    eq([lang, text.length, timeOfValue(el)], [lang, text.length, want], 'the time of the text, else midnight (a text over 64 characters is read as nothing)');
  }
  const none = (await mount(dt('en', null))).querySelector('ui-date-picker');
  await typeIn(none, '2/30/2026, 9:30 PM');
  await chooseDay(none);
  eq(timeOfValue(none), '00:00', 'with no opt-in the time is not read from locale text');
});

await test('ui-date-picker: a long run of white space reads fast in time mode (en and fi) (L-267; the reader was cubic in white space)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<div lang="en"><ui-date-picker aria-label="T" mode="time"></ui-date-picker></div><div lang="fi"><ui-date-picker aria-label="T" mode="time"></ui-date-picker></div>`);
  for (const el of root.querySelectorAll('ui-date-picker')) {
    for (const text of [' '.repeat(3200), `x${' '.repeat(3200)}`, `${' '.repeat(3200)}9:30`, `9:30${' '.repeat(3200)}x`]) {
      const t0 = performance.now();
      const read = el.valueFor(text);
      const ms = performance.now() - t0;
      eq([ms < 300, typeof read], [true, 'string'], `a read of ${JSON.stringify(text.slice(0, 6))}… took ${ms.toFixed(0)}ms`);
    }
  }
});

// L-269: a joining text must stand between a date and a time, a day always writes a datetime, and four lines L-267 left unheld.
await test('ui-date-picker datetime under the locale dates: a year-first partial date and a time with no joining text is unread, and a chosen day gives midnight; the designed forms still read (L-269)', async () => {
  const bad = [['ja', '2026/12/ 21:30'], ['zh', '2026/1/ 10:05'], ['sv', '2026-12- 21:30'], ['hu', '2026. 12. 21:30'], ['lt', '2026-12- 23:59'], ['fr-CA', '2026-12- 18:45'], ['en-CA', '2026-12- 11:30 p.m.']];
  const good = [['en', '2/30/2026, 9:30 PM', false], ['de', '30.2.2026, 21:30', false], ['en', '12/8/2026, 9:30 PM', '2026-12-08T21:30'], ['de', '8.12.2026, 21:30', '2026-12-08T21:30'], ['sv', '2026-12-08T21:30', '2026-12-08T21:30']];
  const root = await withLocale({ dates: 'locale' }, [...bad, ...good].map(([lang]) => dt(lang, null)).join(''));
  const els = [...root.querySelectorAll('ui-date-picker')];
  for (const [i, [lang, text]] of bad.entries()) {
    const el = els[i];
    await typeIn(el, text);
    eq([lang, text, el.validity.badInput, el.value], [lang, text, true, text], 'unread: bad input, the text kept');
    await chooseDay(el);
    eq([lang, text, /T00:00$/.test(el.value), el.validity.valid], [lang, text, true, true], 'a chosen day gives midnight');
  }
  for (const [j, [lang, text, want]] of good.entries()) {
    const el = els[bad.length + j];
    await typeIn(el, text);
    if (want) eq([lang, text, el.value], [lang, text, want], 'read');
    else eq([lang, text, el.validity.badInput], [lang, text, true], 'a date that does not exist is bad input');
  }
});

await test('ui-date-picker datetime under the locale dates: an ISO date whose parts do not read keeps the time after a joining text (en 2026-02-30, 9:30 PM, de 2026-02-30, 21:30) (L-269)', async () => {
  const cases = [['en', '2026-02-30, 9:30 PM', '21:30'], ['de', '2026-02-30, 21:30', '21:30'], ['en', '2026-02-30 9:30 PM', '21:30']];
  const root = await withLocale({ dates: 'locale' }, cases.map(([lang]) => dt(lang, null)).join(''));
  for (const [i, el] of [...root.querySelectorAll('ui-date-picker')].entries()) {
    const [lang, text, want] = cases[i];
    await typeIn(el, text);
    eq([lang, text, el.validity.badInput], [lang, text, true], 'unread');
    await chooseDay(el);
    eq([lang, text, timeOfValue(el)], [lang, text, want], 'the time after the joining text');
  }
});

await test('ui-date-picker datetime: choosing the day an ISO date alone already shows writes a datetime, T00:00, under the locale dates and with no opt-in, by key and by click (L-269)', async () => {
  const one = async (table, lang, how) => {
    const root = table ? await withLocale(table, dt(lang, null)) : await mount(dt(lang, null));
    const el = root.querySelector('ui-date-picker');
    await typeIn(el, '2026-12-08');
    eq([el.value, textOf(el).textContent, el.validity.badInput], ['2026-12-08', '2026-12-08', true], 'a date alone, kept as typed');
    if (how === 'key') await chooseDay(el);
    else { el.focus(); await drive([{ press: 'ArrowDown' }]); await settled(); await drive([{ click: mid(day(el, '2026-12-08')) }]); await settled(); }
    eq([lang, how, el.value, el.validity.valid], [lang, how, '2026-12-08T00:00', true], 'the chosen day writes the datetime');
  };
  await one({ dates: 'locale' }, 'sv', 'key');
  await one(null, 'en', 'key');
  await one({ dates: 'locale' }, 'sv', 'click');
  await one(null, 'en', 'click');
});

await test('ui-date-picker: the time\'s spans are read past leading white space: Up in the minute of "  9:30 PM" steps the minute, not the period (L-269)', async () => {
  const f = await mount('<form lang="en">' + picker(' mode="time"') + '</form>');
  const el = f.querySelector('ui-date-picker');
  el.focus();
  await typed(el, '  9:30 PM');
  getSelection().collapse(textOf(el).firstChild, 5);
  await keys('ArrowUp');
  eq([el.value, textOf(el).textContent], ['21:31', '9:31 PM'], 'the minute stepped, the period kept');
});


// ---- L-271: the review's notes on L-269 ----
const dm = (lang, mode) => `<div lang="${lang}"><ui-date-picker aria-label="At" name="at"${mode === 'date' ? '' : ` mode="${mode}"`} value="${mode === 'date' ? '2026-12-08' : '2026-12-08T21:30'}"></ui-date-picker></div>`;

// kk-Arab writes its dates year-day-month with hyphens in all three engines ("2026-10-12" for 10 December): the one language that tells ISO and the form apart in Chromium too (D132).
await ydmTest('ui-date-picker under the locale dates: the picker\'s own text reads back as its value, in a language that writes year-day-month with hyphens (kk-Arab, L-273)', async () => {
  for (const mode of ['date', 'datetime']) {
    const value = mode === 'date' ? '2026-12-10' : '2026-12-10T21:30';
    const root = await withLocale({ dates: 'locale' }, `<form>${dm('kk-Arab', mode).replace(/value="[^"]*"/, `value="${value}"`)}</form>`);
    const el = root.querySelector('ui-date-picker');
    const shown = textOf(el).textContent;
    eq([mode, shown.startsWith('2026-10-12')], [mode, true], 'Intl writes day before month, so the text is not the value');
    el.focus(); await drive([{ type: '1' }, { press: 'Backspace' }]); await settled();
    textOf(el).blur(); await settled();
    eq([mode, shown === textOf(el).textContent, el.value, new FormData(root.querySelector('form')).get('at')], [mode, true, value, value], 'a typed character erased and the field left changes nothing');
    // Replaced in place, not emptied first: an emptied field forgets what the picker wrote (L-274), so the text typed after typeIn()'s clearing reads as ISO.
    await retype(el, shown);
    eq([mode, el.value, el.validity.valid], [mode, value, true], 'the shown text reads back as the value');
  }
});

await ydmTest('ui-date-picker under the locale dates: ISO is read before the language\'s form, alone and with a T (kk-Arab, L-273)', async () => {
  for (const [mode, text] of [['date', '2026-12-10'], ['datetime', '2026-12-10T21:30'], ['datetime', '2026-12-10 21:30']]) {
    const root = await withLocale({ dates: 'locale' }, dm('kk-Arab', mode));
    const el = root.querySelector('ui-date-picker');
    await typeIn(el, text);
    eq([mode, text, el.value.replace(' ', 'T'), el.validity.valid], [mode, text, mode === 'date' ? '2026-12-10' : '2026-12-10T21:30', true], 'read as ISO');
  }
  // A month 25 ISO cannot be the form's either: still ISO's, kept.
  const root = await withLocale({ dates: 'locale' }, dm('kk-Arab', 'date'));
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, '2026-12-25');
  eq([el.value, el.validity.valid], ['2026-12-25', true], 'ISO that the form cannot read');
});

await ydmTest('ui-date-picker under the locale dates: a date typed as ISO before the opt-in applies is the same date after it, and nothing fires (kk-Arab, L-273)', async () => {
  for (const mode of ['date', 'datetime']) {
    const text = mode === 'date' ? '2026-12-10' : '2026-12-10T21:30';
    const root = await withLocale({}, dm('kk-Arab', mode));
    const el = root.querySelector('ui-date-picker');
    await typeIn(el, text);
    const log = dtLog(el);
    root.table.value = { dates: 'locale' }; await soon();
    eq([mode, el.value, el.validity.valid, log], [mode, text, true, []], 'typed ISO is kept when the language\'s form applies');
  }
});

await ydmTest('ui-date-picker under the locale dates: a value by attribute, the field focused, one character typed and erased keeps its value and fires nothing at blur (kk-Arab, L-273)', async () => {
  for (const mode of ['date', 'datetime']) {
    const value = mode === 'date' ? '2026-12-10' : '2026-12-10T21:30';
    const root = await withLocale({}, `<form>${dm('kk-Arab', mode).replace(/value="[^"]*"/, `value="${value}"`)}</form>`);
    const el = root.querySelector('ui-date-picker');
    el.focus();
    root.table.value = { dates: 'locale' }; await soon();
    const log = dtLog(el);
    await drive([{ type: '1' }, { press: 'Backspace' }]); await settled();
    textOf(el).blur(); await settled();
    eq([mode, el.value, new FormData(root.querySelector('form')).get('at'), log.filter((x) => x.startsWith('change'))], [mode, value, value, []], 'the value did not flip');
  }
});

await test('ui-date-picker datetime under the locale dates: a date typed alone in the language\'s form is the day the calendar shows, and choosing it completes it to T00:00 (L-271)', async () => {
  for (const [lang, text] of [['en', '12/8/2026'], ['de', '8.12.2026']]) {
    const root = await withLocale({ dates: 'locale' }, dt(lang, null));
    const el = root.querySelector('ui-date-picker');
    await typeIn(el, text);
    eq([lang, el.value, calOf(el).getAttribute('value')], [lang, text, '2026-12-08'], 'the calendar shows the typed date');
    await chooseDay(el);
    eq([lang, el.value, el.validity.valid], [lang, '2026-12-08T00:00', true], 'the shown day completes it');
  }
});

/** A datetime picker holding a date alone (sv, ISO text), the calendar open on it; `attrs` for limits. */
const alone = async (attrs = '', text = '2026-12-08', inner = (x) => x) => {
  const root = await withLocale({ dates: 'locale' }, inner(dt('sv', null, attrs)));
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, text);
  return el;
};
const openOnDay = async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }]); await settled(); };
const countBefore = (el) => { const log = []; el.addEventListener('beforechange', (e) => { if (e.target === el) log.push(e.detail.value); }); return log; };

await test('ui-date-picker datetime: the shown day is chosen by Space and not by a modified Enter (L-271)', async () => {
  let el = await alone();
  await openOnDay(el); await drive([{ press: ' ' }]); await settled();
  eq(el.value, '2026-12-08T00:00', 'Space chooses the shown day');
  for (const k of ['Shift+Enter', 'Alt+Enter', 'Control+Enter', 'Meta+Enter']) {
    el = await alone();
    await openOnDay(el); await drive([{ press: k }]); await settled();
    eq([k, el.value], [k, '2026-12-08'], 'a modified Enter chooses nothing');
  }
});

await test('ui-date-picker datetime: a shown day outside min and max is chosen by no click, and a click on another day is proposed once (L-271)', async () => {
  const el = await alone(' max="2026-12-01"');
  await openOnDay(el);
  const cell = day(el, '2026-12-08');
  eq([cell.getAttribute('aria-selected'), cell.getAttribute('aria-disabled')], ['true', 'true'], 'shown chosen and disabled');
  await drive([{ click: mid(cell) }]); await settled();
  eq(el.value, '2026-12-08', 'a click on it writes nothing');
  // A day other than the shown one is the calendar's to choose: the picker proposes it once (a page that cancels it sees one beforechange).
  const other = await alone();
  const log = countBefore(other);
  other.addEventListener('beforechange', (e) => { if (e.target === other) e.preventDefault(); });
  await openOnDay(other);
  await drive([{ click: mid(day(other, '2026-12-10')) }]); await settled();
  eq([log, other.value], [['2026-12-10T00:00'], '2026-12-08'], 'one proposal, refused');
});

await test('ui-date-picker datetime: choosing the day of a complete datetime leaves the calendar open and writes nothing; "T24:00" and "T99:99" are no time, so the shown day completes them (L-271)', async () => {
  const full = await alone('', '2026-12-08T21:30');
  await openOnDay(full);
  eq(full.value, '2026-12-08T21:30', 'a complete datetime');
  const log = countBefore(full);
  await drive([{ press: 'Enter' }]); await settled();
  eq([full.value, isOpen(full), log], ['2026-12-08T21:30', true, []], 'the shown day of a real time: no proposal, still open');
  for (const bad of ['2026-12-08T24:00', '2026-12-08T99:99']) {
    const el = await alone('', bad);
    await chooseDay(el);
    eq([bad, el.value, el.validity.valid], [bad, '2026-12-08T00:00', true], 'not a real time: completed');
  }
});

await test('ui-date-picker datetime: a page that cancels the Enter or the click on the shown day stops its choice, and a [data-date] outside the calendar is no day (L-271)', async () => {
  const stop = (type) => (e) => { if (e.target.closest?.('[data-part="day"]')) e.preventDefault(); void type; };
  for (const type of ['keydown', 'click']) {
    const el = await alone();
    const off = new AbortController();
    document.addEventListener(type, stop(type), { capture: true, signal: off.signal });
    await openOnDay(el);
    if (type === 'keydown') await drive([{ press: 'Enter' }]); else await drive([{ click: mid(day(el, '2026-12-08')) }]);
    await settled(); off.abort();
    eq([type, el.value], [type, '2026-12-08'], 'a cancelled event is no choice');
  }
  const el = await alone('', '2026-12-08', (x) => `<div data-date="2026-12-08" aria-selected="true">${x}</div>`);
  await openOnDay(el);
  const head = calOf(el).firstElementChild;
  head.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await settled();
  eq(el.value, '2026-12-08', 'a click in the calendar\'s header, under an ancestor marked as a day, writes nothing');
});


// ---- L-273: the review of L-271 ----
await ydmTest('ui-date-picker datetime: a date alone written by the attribute or a script is ISO and the calendar shows it as ISO; Enter writes T00:00 (kk-Arab, L-273)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10'));
  const el = root.querySelector('ui-date-picker');
  eq(calOf(el).getAttribute('value'), '2026-12-10', 'by the attribute');
  await chooseDay(el);
  eq([el.value, el.validity.valid], ['2026-12-10T00:00', true], 'Enter completes the shown day');
  el.value = ''; await settled(); el.value = '2026-12-11'; await settled();
  eq(calOf(el).getAttribute('value'), '2026-12-11', 'by a script');
  await chooseDay(el);
  eq(el.value, '2026-12-11T00:00', 'Enter completes it');
  // Locale text written is no ISO and is no day.
  el.value = ''; await settled(); el.value = '12/8/2026'; await settled();
  eq(calOf(el).getAttribute('value'), null, 'a written date in the form shows nothing');
});

await test('ui-date-picker datetime: a date typed alone with bidi marks still shows, a written one in the form does not, and a mode turned to date shows no day by the form (L-273)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('de', null));
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, '‎8.12.2026‎');
  eq([el.value, calOf(el).getAttribute('value')], ['‎8.12.2026‎', '2026-12-08'], 'marks removed for the calendar');
  el.value = '9.12.2026'; await settled();
  eq(calOf(el).getAttribute('value'), null, 'a date in the form written by a script is no day: only typed text is read by the form');
  // The same text as a date picker's value after the mode turned to date is no typed day: the calendar reads it as the date mode reads text.
  await typeIn(el, '8.12.2026');
  el.setAttribute('mode', 'date'); await settled();
  eq(calOf(el).getAttribute('value'), '8.12.2026', 'in date mode the calendar is given the text as it is (it reads it as no day)');
});

await test('ui-date-picker datetime: a page that cancels the Enter or Space before the calendar\'s grid takes it, on the calendar or the grid (capture), a row or the day (capture or bubble), stops its choice (L-273)', async () => {
  const where = { cal: (el) => calOf(el), grid: (el) => calOf(el).querySelector('[data-part="grid"]'), row: (el) => day(el, '2026-12-08').parentElement, day: (el) => day(el, '2026-12-08') };
  for (const [name, node] of Object.entries(where)) for (const capture of [true, false]) for (const key of ['Enter', ' ']) {
    if ((name === 'cal' || name === 'grid') && !capture) continue; // a bubble listener there, added after the calendar's, runs after the grid's handler: the calendar has chosen by then, and its own preventDefault looks the same
    const el = await alone();
    await openOnDay(el);
    const target = node(el);
    if (name === 'row' && target === where.grid(el)) continue;
    const off = new AbortController();
    target.addEventListener('keydown', (e) => { if (e.key === key) e.preventDefault(); }, { capture, signal: off.signal });
    await drive([{ press: key }]); await settled(); off.abort();
    eq([name, capture, key, el.value], [name, capture, key, '2026-12-08'], 'a cancelled key is no choice');
  }
  // Not cancelled, the same key completes it.
  const el = await alone();
  await openOnDay(el); await drive([{ press: 'Enter' }]); await settled();
  eq(el.value, '2026-12-08T00:00', 'uncancelled');
});


// ---- L-274: the review of L-273: what the picker last wrote is replaced by every write and emptied with the value (a reset or a mode change that leaves the text in place keeps it, L-275) ----
// kk-Arab writes 10 December 2026 as "2026-10-12": the text is a valid ISO date for another day, so which reading wins shows in the value.
const kk = (mode = 'date', value = '2026-12-10', attrs = '') => `<form><div lang="kk-Arab"><ui-date-picker aria-label="At" name="at"${mode === 'date' ? '' : ` mode="${mode}"`} value="${value}"${attrs}></ui-date-picker></div></form>`;
const SHOWN = '2026-10-12';

await ydmTest('ui-date-picker: a calendar pick a page refuses leaves what the picker wrote: one character typed and erased still keeps the value and fires no change (kk-Arab, L-274 a)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  eq(textOf(el).textContent, SHOWN, 'the text is not the value');
  let refuse = true;
  const beforeChange = (e) => { if (e.target === el && refuse && e.detail.reason === 'item-press') e.preventDefault(); };
  el.addEventListener('beforechange', beforeChange);
  el.focus(); await drive([{ press: 'ArrowDown' }, { press: 'ArrowRight' }, { press: 'Enter' }]); await settled();
  eq([el.value, textOf(el).textContent], ['2026-12-10', SHOWN], 'the refused pick changes nothing');
  refuse = false;
  const log = dtLog(el);
  textOf(el).focus(); await drive([{ type: '1' }, { press: 'Backspace' }]); await settled(); textOf(el).blur(); await settled();
  eq([el.value, log.filter((x) => x.startsWith('change'))], ['2026-12-10', []], 'the text still reads back as the value');
});

await ydmTest('ui-date-picker: dates turned off, ISO typed over the field with focus kept, dates turned on again: the typed ISO is the value (kk-Arab, L-274 b)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.focus();
  root.table.value = {}; await soon();
  el.select(); await drive([{ type: SHOWN }]); await settled();
  eq(el.value, SHOWN, 'ISO under iso dates is the value');
  const log = dtLog(el);
  root.table.value = { dates: 'locale' }; await soon();
  eq([el.value, log], [SHOWN, []], 'a value typed as ISO never changes when the locale\'s dates turn on');
});

await ydmTest('ui-date-picker: a write whose text is its value forgets the earlier pair, so the old own text then reads as ISO (kk-Arab, L-274 c)', async () => {
  for (const mode of ['date', 'datetime']) {
    const root = await withLocale({ dates: 'locale' }, kk(mode, mode === 'date' ? '2026-12-10' : '2026-12-10T21:30'));
    const el = root.querySelector('ui-date-picker');
    const old = textOf(el).textContent;
    el.value = 'abc'; await settled();
    eq([mode, textOf(el).textContent, el.value], [mode, 'abc', 'abc'], 'written as it is');
    await retype(el, old);
    eq([mode, el.value.slice(0, 10)], [mode, SHOWN], 'the old own text, typed whole (in datetime with its time), is a typed text now');
  }
});

await ydmTest('ui-date-picker: the own text of date mode is not read in datetime mode (kk-Arab, L-274 d)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.setAttribute('mode', 'datetime'); await soon();
  await retype(el, SHOWN);
  eq(el.value, SHOWN, 'ISO date alone in datetime');
});

/** One character typed at the end of the text and erased, then leave: what a person's touch does. */
const touch = async (el) => { textOf(el).focus(); await drive([{ press: 'End' }, { type: '1' }, { press: 'Backspace' }]); await settled(); textOf(el).blur(); await settled(); };
const changes = (log) => log.filter((x) => x.startsWith('change'));

await ydmTest('ui-date-picker: after a change of language the picker\'s own text stays and still reads as its value until it is edited; text typed in the new language reads in it, with a change (en-US then en-GB, kk-Arab then sv and de, D134, D140)', async () => {
  const enGb = async (prelude, route) => {
    const root = await withLocale({ dates: 'locale' }, `<form><div lang="en-US"><ui-date-picker aria-label="At" name="at" value="2026-12-08"></ui-date-picker></div></form>`);
    const el = root.querySelector('ui-date-picker');
    eq(textOf(el).textContent, '12/8/2026', 'en-US writes month first');
    el.parentElement.setAttribute('lang', 'en-GB');
    const log = dtLog(el);
    // With none, one or two touches (a character typed and erased, then focus leaves) before the typing: the text is never rewritten.
    for (let round = 1; round <= prelude; round++) {
      await touch(el);
      eq([prelude, round, el.value, textOf(el).textContent, changes(log)], [prelude, round, '2026-12-08', '12/8/2026', []], 'D140: its own text stays, still its value, nothing fired');
    }
    if (route === 'new') {
      // Typed over in the new language: "13/8/2026" is only a date in en-GB, and it is the person's text.
      await retype(el, '13/8/2026');
      eq([prelude, el.value, changes(log).length > 0], [prelude, '2026-08-13', true], 'typed in en-GB reads in en-GB, with a change');
    } else if (route === 'over') {
      // Typed over with the very text on screen (select all, then type it): the text that shows is the own text again, so its date stays (D134).
      await retype(el, '12/8/2026');
      eq([prelude, route, el.value, changes(log)], [prelude, route, '2026-12-08', []], 'the own text typed over reads as its value; no change');
    } else {
      // Erased, then the same text typed: the erase took the memory out (D132, D133), so it is the person's text and en-GB reads it: 12 August.
      el.focus(); el.select(); await drive([{ press: 'Backspace' }]); await settled();
      eq([prelude, route, el.value], [prelude, route, ''], 'erased');
      await drive([{ type: '12/8/2026' }]); await settled(); textOf(el).blur(); await settled();
      eq([prelude, route, el.value], [prelude, route, '2026-08-12'], 'erased then typed reads in the new language');
    }
  };
  for (const prelude of [0, 1, 2]) for (const route of ['new', 'over', 'erased']) await enGb(prelude, route);
  const other = async (lang, typedText, expect) => {
    const root = await withLocale({ dates: 'locale' }, kk());
    const kz = root.querySelector('ui-date-picker');
    kz.parentElement.setAttribute('lang', lang);
    const klog = dtLog(kz);
    await touch(kz); await touch(kz);
    eq([lang, kz.value, textOf(kz).textContent, changes(klog)], [lang, '2026-12-10', SHOWN, []], 'kk-Arab then ' + lang + ': its own text stays and keeps its date');
    await retype(kz, typedText);
    eq([lang, kz.value, changes(klog).length > 0], [lang, expect, true], 'typed in ' + lang + ' reads in ' + lang);
  };
  await other('sv', '2026-12-11', '2026-12-11');
  await other('de', '8.12.2026', '2026-12-08');
});

await ydmTest('ui-date-picker: an emptied value forgets the picker\'s own text, by a script and by the person (kk-Arab, L-274 f)', async () => {
  for (const how of ['script', 'person']) {
    const root = await withLocale({ dates: 'locale' }, kk());
    const el = root.querySelector('ui-date-picker');
    if (how === 'script') { el.value = ''; await settled(); }
    else { el.focus(); el.select(); await drive([{ press: 'Backspace' }]); await settled(); }
    eq([how, el.value, textOf(el).textContent], [how, '', ''], 'empty');
    await retype(el, SHOWN);
    eq([how, el.value], [how, SHOWN], 'typed ISO is ISO');
  }
});

await ydmTest('ui-date-picker: a form reset to nothing empties the value, so the picker\'s own text is forgotten with it, then shows the default (kk-Arab, L-274 f)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk('date', '').replace(' value=""', ''));
  const el = root.querySelector('ui-date-picker');
  await retype(el, '2026-12-10');
  eq([el.value, textOf(el).textContent], ['2026-12-10', SHOWN], 'typed ISO is shown in the form');
  root.querySelector('form').reset(); await settled();
  eq([el.value, textOf(el).textContent], ['', ''], 'reset to nothing');
  await retype(el, SHOWN);
  eq(el.value, SHOWN, 'the text shown before the reset reads as ISO now');
});

await test('ui-date-picker datetime: text typed before a script wrote an empty value and then the same text is not the typed text (L-274 g)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('de', null));
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, '8.12.2026');
  eq(calOf(el).getAttribute('value'), '2026-12-08', 'typed, the form shows a day');
  el.value = ''; await settled(); el.value = '8.12.2026'; await settled();
  eq(calOf(el).getAttribute('value'), null, 'written, it is no day');
  // A written value that is not empty ends it too: typed, then another date written, then the typed text written: no day.
  await typeIn(el, '8.12.2026');
  el.value = '2026-12-09'; await settled(); el.value = '8.12.2026'; await settled();
  eq(calOf(el).getAttribute('value'), null, 'a script\'s other date also ends the typed text');
});

// ---- L-275: the review of L-274 ----

await ydmTest('ui-date-picker: after a change of language the own text stays, not rewritten into the new form: a touch twice keeps the date and fires nothing (en-US then kk-Arab, D140)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form><div lang="en-US"><ui-date-picker aria-label="At" name="at" value="2026-12-10"></ui-date-picker></div></form>`);
  const el = root.querySelector('ui-date-picker');
  el.parentElement.setAttribute('lang', 'kk-Arab');
  const log = dtLog(el);
  await touch(el); await touch(el);
  eq([el.value, textOf(el).textContent, changes(log)], ['2026-12-10', '12/10/2026', []], 'the text is as written under en-US; kk-Arab would have read it as another day');
});

await test('ui-date-picker datetime: after a change of the clock (hour-cycle) the own text stays, focused or not, and its date and time are kept (en, D140)', async () => {
  for (const focused of [true, false]) {
    const root = await withLocale({ dates: 'locale' }, `<form>${dt('en', '2026-12-08T21:30')}</form>`);
    const el = root.querySelector('ui-date-picker');
    eq(dtShown(el), '12/8/2026, 9:30 PM', 'h12 writes the 12-hour clock');
    const log = dtLog(el);
    if (focused) textOf(el).focus();
    root.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
    if (focused) { await drive([{ press: 'End' }, { type: '1' }, { press: 'Backspace' }]); await settled(); textOf(el).blur(); await settled(); }
    await touch(el);
    eq([focused, el.value, dtShown(el), changes(log)], [focused, '2026-12-08T21:30', '12/8/2026, 9:30 PM', []], 'not rewritten into 21:30, value kept, nothing fired');
    await retype(el, '12/9/2026, 22:15');
    eq([focused, el.value], [focused, '2026-12-09T22:15'], 'text typed under h23 reads in h23');
  }
});

/** One character of the text on screen replaced in place: the last digit of its minutes, as a person edits a time. */
const editMinute = async (el, digit, left = 3) => { el.select(); await drive([{ press: 'ArrowRight' }, ...Array.from({ length: left }, () => ({ press: 'ArrowLeft' })), { press: 'Backspace' }, { type: digit }]); await settled(); };

await test('ui-date-picker datetime: after hour-cycle h12 to h23 the 12-hour text stays and a one-digit edit of it reads as a time, valid, one change (en, D142)', async () => {
  for (const focused of [false, true]) {
    const root = await withLocale({ dates: 'locale' }, `<form>${dt('en', '2026-12-08T21:30')}</form>`);
    const el = root.querySelector('ui-date-picker');
    const log = dtLog(el);
    if (focused) textOf(el).focus();
    root.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
    eq([focused, dtShown(el)], [focused, '12/8/2026, 9:30 PM'], 'the text stays');
    textOf(el).focus(); await editMinute(el, '5');
    eq([focused, dtShown(el), el.value, el.validity.valid, el.validity.badInput], [focused, '12/8/2026, 9:35 PM', '2026-12-08T21:35', true, false], 'read as 21:35 and valid while editing');
    textOf(el).blur(); await settled();
    eq([focused, el.value, el.validity.valid, changes(log).length], [focused, '2026-12-08T21:35', true, 1], 'and after the blur: one change (the text then shows the clock in force, as any text read in another form does)');
  }
});

await test('ui-date-picker datetime: the same in a language whose 12-hour marker is not AM or PM (ko, hour-cycle locale to h23, D142)', async () => {
  const root = await withLocale({ dates: 'locale', hourCycle: 'h12' }, `<form>${dt('ko', '2026-12-08T21:30')}</form>`);
  const el = root.querySelector('ui-date-picker');
  const shown = dtShown(el);
  eq(/오후/.test(shown), true, 'ko writes its own marker: ' + shown);
  root.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
  eq(dtShown(el), shown, 'the text stays');
  const log = dtLog(el);
  textOf(el).focus(); await editMinute(el, '5', 0); textOf(el).blur(); await settled();
  eq([el.value, el.validity.valid, changes(log).length], ['2026-12-08T21:35', true, 1], 'its marker is read under h23');
});

await test('ui-date-picker datetime: a 24-hour time typed under h12 reads where it is a plain hh:mm, and one hour of a single digit with no period is bad input (de, D142)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form>${dt('de', '2026-12-08T21:30')}</form>`);
  const el = root.querySelector('ui-date-picker');
  eq(dtShown(el), '8.12.2026, 21:30', 'de writes the 24-hour clock');
  root.table.value = { dates: 'locale', hourCycle: 'h12' }; await soon();
  eq(dtShown(el), '8.12.2026, 21:30', 'the text stays');
  textOf(el).focus(); await editMinute(el, '5', 0);
  eq([el.value, el.validity.valid], ['2026-12-08T21:35', true], 'hh:mm reads under h12 as it did');
  await retype(el, '8.12.2026, 9:35');
  eq([el.value, el.validity.badInput], ['8.12.2026, 9:35', true], 'a single-digit hour with no period is no guess: bad input');
});

await test('ui-date-picker time: a 12-hour time with its period typed under h23 reads, in en and ko, and a 24-hour time under h12 (D142)', async () => {
  for (const [lang, cycle, typed, expect] of [['en', 'h23', '9:35 PM', '21:35'], ['en', 'h23', '9:35 pm', '21:35'], ['ko', 'h23', '오후 9:35', '21:35'], ['en', 'h12', '21:35', '21:35'], ['en', 'h12', '13:05', '13:05']]) {
    const root = await withLocale({ hourCycle: cycle }, `<form><div lang="${lang}"><ui-date-picker aria-label="At" name="at" mode="time" value="08:00"></ui-date-picker></div></form>`);
    const el = root.querySelector('ui-date-picker');
    await retype(el, typed);
    eq([lang, cycle, typed, el.value, el.validity.valid], [lang, cycle, typed, expect, true], 'read');
  }
});

/** A time of day in a language's own 12-hour form, from Intl (Latin digits); null where this engine has no data for the language (Playwright's Chromium has none for as, oc, dz, nds) or the form has no day period. */
const twelveHour = (lang, h, m) => {
  const f = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', hourCycle: 'h12', timeZone: 'UTC', numberingSystem: 'latn' });
  const at = Date.UTC(2026, 0, 1, h, m);
  if (!f.resolvedOptions().locale.toLowerCase().startsWith(lang) || !f.formatToParts(at).some((p) => p.type === 'dayPeriod')) return null;
  return f.format(at).replace(/[‎‏؜‪-‮⁦-⁩]/gu, '');
};
/** The engines' languages whose 12-hour separator is neither ":" nor their 24-hour one: reached only where the engine has the language's data. */
const SEPARATE = ['as', 'oc', 'dz', 'nds'];

await test('ui-date-picker time: under h23 a language\'s own 12-hour time reads whatever its 12-hour separator is (as ".", oc "h", dz, nds; D142, L-309)', async () => {
  for (const lang of SEPARATE) {
    if (twelveHour(lang, 21, 35) === null) continue;
    // The text is the picker's own under h12 (hour, the language's separator, minute, day period), then the clock moves to h23 and that text is typed again.
    const root = await withLocale({ hourCycle: 'h12' }, `<form><div lang="${lang}"><ui-date-picker aria-label="At" name="at" mode="time" value="21:35"></ui-date-picker></div></form>`);
    const el = root.querySelector('ui-date-picker');
    const typed = textOf(el).textContent;
    root.table.value = { hourCycle: 'h23' }; await soon();
    await retype(el, typed);
    eq([lang, typed, el.value, el.validity.valid], [lang, typed, '21:35', true], 'read under h23');
    await retype(el, typed.replace('35', '3'));
    eq([lang, el.validity.badInput], [lang, true], 'a minute of one digit is no time');
  }
  // Playwright's Chromium has no data for as, oc, dz and nds: it reaches none of these assertions, Firefox and WebKit do (L-309 read which engine reached them by a throw here).
});

await test('ui-date-picker datetime: the 12-hour text of a language with its own separator stays after h12 to h23 and a one-digit edit reads as a time, one change (as, oc, dz, nds; D142, L-309)', async () => {
  for (const lang of SEPARATE) {
    if (twelveHour(lang, 21, 35) === null) continue;
    const root = await withLocale({ dates: 'locale', hourCycle: 'h12' }, `<form>${dt(lang, '2026-12-08T21:30')}</form>`);
    const el = root.querySelector('ui-date-picker');
    const shown = dtShown(el), at = shown.lastIndexOf('30');
    if (at < 0) continue;
    root.table.value = { dates: 'locale', hourCycle: 'h23' }; await soon();
    eq([lang, dtShown(el)], [lang, shown], 'the text stays');
    const log = dtLog(el);
    await retype(el, shown.slice(0, at) + '35' + shown.slice(at + 2));
    eq([lang, el.value, el.validity.valid, changes(log).length], [lang, '2026-12-08T21:35', true, 1], 'the edit reads as 21:35');
  }
});

await test('ui-date-picker: an ISO-form language\'s own text stays after a change of language too (sv then en-US, D140)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form><div lang="sv"><ui-date-picker aria-label="At" name="at" value="2026-12-08"></ui-date-picker></div></form>`);
  const el = root.querySelector('ui-date-picker');
  eq(textOf(el).textContent, '2026-12-08', 'sv writes ISO');
  el.parentElement.setAttribute('lang', 'en-US');
  const log = dtLog(el);
  await touch(el); await touch(el);
  eq([el.value, textOf(el).textContent, changes(log)], ['2026-12-08', '2026-12-08', []], 'not rewritten into 12/8/2026');
  await retype(el, '12/9/2026');
  eq(el.value, '2026-12-09', 'text typed in the new language reads in it');
});

await ydmTest('ui-date-picker: a script\'s other value replaces the text on screen while the own text shows (kk-Arab, date and datetime)', async () => {
  for (const mode of ['date', 'datetime']) {
    const root = await withLocale({ dates: 'locale' }, kk(mode, mode === 'date' ? '2026-12-10' : '2026-12-10T21:30'));
    const el = root.querySelector('ui-date-picker');
    const before = textOf(el).textContent;
    el.value = mode === 'date' ? '2026-12-11' : '2026-12-11T21:30'; await settled();
    eq(textOf(el).textContent !== before, true, mode + ': the text follows the written value: ' + textOf(el).textContent);
    eq(el.value.slice(0, 10), '2026-12-11', mode + ': the value');
  }
});

await ydmTest('ui-date-picker: a form reset to a default nobody edited leaves the picker\'s own text its value: a touch keeps the date and fires no change (kk-Arab, date and datetime, L-275 1)', async () => {
  for (const mode of ['date', 'datetime']) {
    const dflt = mode === 'date' ? '2026-12-10' : '2026-12-10T21:30';
    const root = await withLocale({ dates: 'locale' }, kk(mode, dflt));
    const el = root.querySelector('ui-date-picker');
    const shown = textOf(el).textContent;
    root.querySelector('form').reset(); await settled();
    eq([mode, el.value, textOf(el).textContent], [mode, dflt, shown], 'reset changes nothing');
    const log = dtLog(el);
    await touch(el);
    eq([mode, el.value, changes(log)], [mode, dflt, []], 'the text still reads back as the value');
  }
});

await ydmTest('ui-date-picker: a form reset that rewrites the part records the new text: after an edit and a reset to a default, a touch keeps the date (kk-Arab, L-275 1)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  await retype(el, '2026-12-11');
  eq(el.value, '2026-12-11', 'edited');
  root.querySelector('form').reset(); await settled();
  eq([el.value, textOf(el).textContent], ['2026-12-10', SHOWN], 'the default is shown again');
  const log = dtLog(el);
  await touch(el);
  eq([el.value, changes(log)], ['2026-12-10', []], 'the reset\'s write is the memory');
});

await ydmTest('ui-date-picker: a mode turned to datetime and back, the value kept, leaves the own text its value: a touch keeps the date and fires no change (kk-Arab, L-275 1)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.setAttribute('mode', 'datetime'); await soon();
  el.removeAttribute('mode'); await soon();
  const log = dtLog(el);
  const before = el.value;
  await touch(el);
  eq([el.value, changes(log)], [before, []], 'the value is what it was');
  eq(before, '2026-12-10', 'and it was kept through the mode');
});

await test('ui-date-picker: text typed before a reset or a mode change is no typed text after it, when the locale\'s dates turn on (de, L-275 4)', async () => {
  // The value is the text itself while dates are off; turning dates on reads only a value that is still what was typed.
  for (const how of ['mode', 'reset']) {
    const root = await withLocale({}, `<form><div lang="de"><ui-date-picker aria-label="At" name="at"${how === 'reset' ? ' value="8.12.2026"' : ''}></ui-date-picker></div></form>`);
    const el = root.querySelector('ui-date-picker');
    if (how === 'mode') await retype(el, '8.12.2026'); else { await retype(el, '8.12.2026'); }
    eq([how, el.value], [how, '8.12.2026'], 'typed under ISO dates');
    if (how === 'mode') { el.setAttribute('mode', 'datetime'); await soon(); el.removeAttribute('mode'); await soon(); }
    else { root.querySelector('form').reset(); await settled(); }
    eq([how, el.value], [how, '8.12.2026'], 'kept');
    root.table.value = { dates: 'locale' }; await soon();
    eq([how, el.value], [how, '8.12.2026'], 'not typed any more: a write is canonical only, so it is not read');
  }
});

await ydmTest('ui-date-picker: the own text of a datetime picker is not read in date mode, and date mode\'s is not read in datetime (kk-Arab, L-275 4)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.setAttribute('mode', 'datetime'); await soon();
  await retype(el, SHOWN);
  eq(el.value, SHOWN, 'date mode\'s text typed in datetime is ISO');
  const root2 = await withLocale({ dates: 'locale' }, kk('datetime', '2026-12-10T21:30'));
  const el2 = root2.querySelector('ui-date-picker');
  const shown = textOf(el2).textContent;
  el2.setAttribute('mode', 'date'); await soon();
  await retype(el2, shown);
  eq(el2.value === '2026-12-10T21:30', false, 'datetime\'s text typed in date mode is no longer read as its datetime');
});

await ydmTest('ui-date-picker: after the locale\'s dates turned off and the person typed another text, the pair of the old text is gone: its text typed again is ISO (kk-Arab, L-275 4)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.focus();
  root.table.value = {}; await soon();
  // The same value as ISO text, typed over the shown text: the value did not move, the text did.
  el.select(); await drive([{ type: '2026-12-10' }]); await settled();
  eq(el.value, '2026-12-10', 'typed as ISO');
  root.table.value = { dates: 'locale' }; await soon();
  el.select(); await drive([{ type: SHOWN }]); await settled(); textOf(el).blur(); await settled();
  eq(el.value, SHOWN, 'the old own text is not the memory any more');
});

await ydmTest('ui-date-picker: select all, Backspace, Undo brings the own text back and with it its date: no change (kk-Arab, date and datetime, D133, L-275 2)', async () => {
  for (const mode of ['date', 'datetime']) {
    const dflt = mode === 'date' ? '2026-12-10' : '2026-12-10T21:30';
    const root = await withLocale({ dates: 'locale' }, kk(mode, dflt));
    const el = root.querySelector('ui-date-picker');
    const shown = textOf(el).textContent;
    const log = dtLog(el);
    el.focus(); el.select(); await drive([{ press: 'Backspace' }]); await settled();
    eq([mode, el.value], [mode, ''], 'erased');
    await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
    if (textOf(el).textContent !== shown) { textOf(el).blur(); continue; } // this engine undoes no erase under automation (Firefox): nothing here can be held
    eq([mode, el.value], [mode, dflt], 'Undo gives the date back, not the ISO reading of its text');
    textOf(el).blur(); await settled();
    eq([mode, el.value, changes(log)], [mode, dflt, []], 'and fires no change');
  }
});

await ydmTest('ui-date-picker: Undo of an erase, then Redo, then Undo again, gives the date back each time (kk-Arab, D133, L-275 2)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.focus(); el.select(); await drive([{ press: 'Backspace' }]); await settled();
  await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
  if (textOf(el).textContent !== SHOWN) { textOf(el).blur(); return; } // no Undo of an erase in this engine
  eq(el.value, '2026-12-10', 'Undo');
  await drive([{ press: 'ControlOrMeta+Shift+Z' }]); await settled();
  if (textOf(el).textContent !== '') { textOf(el).blur(); return; } // no Redo
  eq(el.value, '', 'Redo erases again');
  await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
  eq(el.value, '2026-12-10', 'Undo again');
});

await ydmTest('ui-date-picker: text a person typed after an erase is theirs: erase, type the same text as ISO, erase, Undo reads it as ISO, not as the picker\'s date (kk-Arab, D133, L-275 2)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.focus(); el.select(); await drive([{ press: 'Backspace' }, { type: SHOWN }]); await settled();
  eq(el.value, SHOWN, 'typed ISO');
  el.select(); await drive([{ press: 'Backspace' }]); await settled();
  await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
  if (textOf(el).textContent !== SHOWN) { textOf(el).blur(); return; } // no Undo of an erase in this engine
  eq(el.value, SHOWN, 'the text is the person\'s own');
  textOf(el).blur();
});

await ydmTest('ui-date-picker: an Undo that brings back text the picker did not write reads as typed text, and gives no memory to the text the picker once wrote (kk-Arab, D133, L-300; Chromium only: Firefox restores nothing and Playwright\'s WebKit returns to the picker\'s original text)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  // Focus is kept while typing: a focusout would rewrite the typed ISO text into the picker's own form, and then nothing here would be text it did not write.
  el.focus(); el.select(); await drive([{ type: '2026-12-11' }]); await settled();
  eq([el.value, textOf(el).textContent], ['2026-12-11', '2026-12-11'], 'typed ISO, kept on screen');
  el.select(); await drive([{ press: 'Backspace' }]); await settled();
  await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
  if (textOf(el).textContent !== '2026-12-11') { textOf(el).blur(); return; } // this engine's Undo does not bring the typed text back (see the title)
  eq(el.value, '2026-12-11', 'its own text was not written by the picker: the value is what it reads as');
  // The erase took the picker's pair aside; an Undo to other text must not hand it back: the picker's old text, typed now, is the person's.
  el.select(); await drive([{ type: SHOWN }]); await settled();
  eq(el.value, SHOWN, 'the text the picker once wrote, typed again, is ISO');
  textOf(el).blur();
});

await ydmTest('ui-date-picker: a page calling textFor for text that is not the value leaves the memory: a touch still keeps the date (kk-Arab, L-275 5)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  eq(el.textFor('abc'), 'abc', 'the text it would show');
  const log = dtLog(el);
  await touch(el);
  eq([el.value, changes(log)], ['2026-12-10', []], 'the own text is still its value');
});

// ---- L-300: lines held (a synthetic historyUndo reaches the picker's capture listener in every engine, so these do not wait for an engine's own Undo) ----
/** Puts `text` in the part and fires the input event of an Undo, as the browser does. */
const fakeUndo = async (el, text) => { const part = textOf(el); part.textContent = text; part.dispatchEvent(new InputEvent('input', { inputType: 'historyUndo', bubbles: true })); await settled(); };

await ydmTest('ui-date-picker: the pair an erase took aside is dropped by the next non-empty write, a form reset and a mode change; an Undo then reads the text as typed (kk-Arab, D133, L-300)', async () => {
  const cases = {
    'a write': async (el) => { el.value = '2026-12-11'; await settled(); },
    'a reset to an empty default': async (el, root) => { root.querySelector('form').reset(); await settled(); },
    'a mode change and back': async (el) => { el.setAttribute('mode', 'datetime'); await soon(); el.removeAttribute('mode'); await soon(); },
  };
  for (const [how, step] of Object.entries(cases)) {
    const root = await withLocale({ dates: 'locale' }, kk('date', '2026-12-10').replace('value="2026-12-10"', how === 'a reset to an empty default' ? 'value=""' : 'value="2026-12-10"'));
    const el = root.querySelector('ui-date-picker');
    if (how === 'a reset to an empty default') { await retype(el, '2026-12-10'); }
    const own = textOf(el).textContent;
    el.value = ''; await settled();
    eq([how, el.value], [how, ''], 'emptied');
    await step(el, root);
    if (how === 'a reset to an empty default') { eq([how, el.value], [how, ''], 'reset to nothing'); }
    await fakeUndo(el, own);
    eq([how, el.value], [how, own], 'the text is read as typed (ISO), not as the picker\'s date');
  }
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  el.value = ''; await settled();
  await fakeUndo(el, SHOWN);
  eq(el.value, '2026-12-10', 'with nothing dropped the same Undo gives the picker\'s date back (the guard of the three above)');
});

await test('ui-date-picker: text typed in ISO for the date the picker wrote is not its own text: after a change of language it is shown in the new form at focusout, the date kept (en-US then en-GB, L-300)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form><div lang="en-US"><ui-date-picker aria-label="At" name="at" value="2026-12-08"></ui-date-picker></div></form>`);
  const el = root.querySelector('ui-date-picker');
  el.parentElement.setAttribute('lang', 'en-GB');
  const log = dtLog(el);
  await retype(el, '2026-12-08');
  eq([el.value, textOf(el).textContent, changes(log)], ['2026-12-08', '08/12/2026', []], 'the person\'s own text is shown in the language\'s form, as any typed text is');
});

await test('ui-date-picker: the own text is not kept when the locale\'s dates turn off: the text is written again (en-US, L-300)', async () => {
  const root = await withLocale({ dates: 'locale' }, `<form><div lang="en-US"><ui-date-picker aria-label="At" name="at" value="2026-12-08"></ui-date-picker></div></form>`);
  const el = root.querySelector('ui-date-picker');
  eq(textOf(el).textContent, '12/8/2026', 'written in the form');
  root.table.value = {}; await soon();
  eq([el.value, textOf(el).textContent], ['2026-12-08', '2026-12-08'], 'dates off: ISO again');
  root.table.value = { dates: 'locale' }; await soon();
  eq(textOf(el).textContent, '12/8/2026', 'dates on: the form again');
});

// ---- L-274: lines held ----
await ydmTest('ui-date-picker: a message that names a limit writes nothing: with a min above the value, one character typed and erased keeps the value (kk-Arab, L-274)', async () => {
  const root = await withLocale({ dates: 'locale' }, kk());
  const el = root.querySelector('ui-date-picker');
  // The limit arrives after the text was written, so building its message is all that happens to the pair.
  el.setAttribute('min', '2026-12-20'); await settled();
  eq([el.validity.rangeUnderflow, el.validationMessage.includes('2026-20-12')], [true, true], 'the limit shows in the form');
  const log = dtLog(el);
  el.focus(); await drive([{ type: '1' }, { press: 'Backspace' }]); await settled(); el.validationMessage; textOf(el).blur(); await settled();
  eq([el.value, log.filter((x) => x.startsWith('change'))], ['2026-12-10', []], 'the own text is still the picker\'s');
});

await ydmTest('ui-date-picker datetime: an ISO date typed alone is the day the calendar shows, not the form\'s reading of it (kk-Arab, L-274)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('kk-Arab', null));
  const el = root.querySelector('ui-date-picker');
  await typeIn(el, '2026-12-10');
  eq([el.value, calOf(el).getAttribute('value')], ['2026-12-10', '2026-12-10'], 'ISO first');
});

await test('ui-date-picker datetime: the key probe the picker puts on a day\'s row is taken off again after each key (L-274)', async () => {
  const el = await alone();
  await openOnDay(el);
  const cal = calOf(el), added = [], removed = [];
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, ...rest) { if (type === 'keydown' && cal.contains(this) && this !== cal) added.push(fn); return add.call(this, type, fn, ...rest); };
  EventTarget.prototype.removeEventListener = function (type, fn, ...rest) { if (type === 'keydown' && cal.contains(this) && this !== cal) removed.push(fn); return remove.call(this, type, fn, ...rest); };
  try {
    await drive([{ press: 'ArrowRight' }, { press: 'ArrowLeft' }]); await wait(40); await settled();
  } finally { EventTarget.prototype.addEventListener = add; EventTarget.prototype.removeEventListener = remove; }
  eq([added.length > 0, removed.length], [true, added.length], 'every probe put on a node in the calendar is taken off');
});

// ---- L-322 (D148): the picker's own date read back while its time or one digit of its date is edited ----
// In a year-day-month language the picker writes "2026-10-12 21:30" for 10 December. Edit the time, or one digit of the date, and the text is no longer the picker's own: ISO first read 12 October.
const YDM = ['kk-Arab', 'ky', 'ug', 'kk-CN'];
async function* ydmCases() {
  const ran = [];
  for (const lang of YDM) {
    // One page mounts at a time: the other day's text is read first.
    const other = await withLocale({ dates: 'locale' }, dt(lang, '2026-12-11T21:30'));
    const day = dtShown(other.querySelector('ui-date-picker'));
    const root = await withLocale({ dates: 'locale' }, dt(lang, '2026-12-10T21:30'));
    const el = root.querySelector('ui-date-picker'), shown = dtShown(el);
    // Only a language whose data this engine has writes year-day-month: "2026-10-12" for 10 December.
    if (!shown.startsWith('2026-10-12')) continue;
    ran.push(lang);
    yield { lang, el, shown, day };
  }
  eq(ran.includes('kk-Arab'), true, 'kk-Arab has its data in every engine, so it always ran: ' + ran);
}

await ydmTest('ui-date-picker datetime: the time edited one digit keeps the date the picker wrote, then the time as typed (kk-Arab, ky, ug, kk-CN, D148)', async () => {
  for await (const { lang, el, shown } of ydmCases()) {
    if (!/\d$/.test(shown)) continue;
    const log = dtLog(el);
    textOf(el).focus();
    // The caret goes after the last character by a range (End is the visual end in a right-to-left language, and the engines differ).
    const part = textOf(el), range = document.createRange(), sel = getSelection();
    range.selectNodeContents(part); range.collapse(false); sel.removeAllRanges(); sel.addRange(range);
    await drive([{ press: 'Backspace' }, { type: '5' }]); await settled();
    eq([lang, el.value, el.validity.valid], [lang, '2026-12-10T21:35', true], 'a time edit reads the date as written');
    textOf(el).blur(); await settled();
    eq([lang, el.value, changes(log).length], [lang, '2026-12-10T21:35', 1], 'one change, the same value after blur');
  }
});

await ydmTest('ui-date-picker datetime: one digit of the date edited reads in the language\'s form, the day not the ISO month (kk-Arab, ky, ug, kk-CN, D148)', async () => {
  for await (const { lang, el, shown, day } of ydmCases()) {
    eq(day.length === shown.length && [...day].filter((c, i) => c !== shown[i]).length === 1, true, lang + ': 11 December is one digit from 10 December: ' + day + ' / ' + shown);
    el.focus(); el.select(); await drive([{ type: day }]); await settled();
    eq([lang, el.value], [lang, '2026-12-11T21:30'], 'the form reads it');
    textOf(el).blur(); await settled();
    eq([lang, el.value], [lang, '2026-12-11T21:30'], 'and after blur');
  }
});

await ydmTest('ui-date-picker datetime: text that is not the picker\'s own edit still reads ISO first (kk-Arab, D132, D148)', async () => {
  // typed with no text of the picker's own, and a date more than one digit from it, and one digit off that is no day in the form (the month 13). Each joins its parts as kk-Arab does (", "), the picker's own joining text, so the picker's reading is what is held (L-330).
  const J = dtShown((await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'))).querySelector('ui-date-picker')).slice(10, -5);
  eq(J !== ' ' && J.trim() !== '', true, 'kk-Arab joins with more than a plain space: ' + JSON.stringify(J));
  const fresh = await withLocale({ dates: 'locale' }, dt('kk-Arab', null));
  const a = fresh.querySelector('ui-date-picker');
  await retype(a, `2026-10-12${J}21:30`);
  eq(a.value, '2026-10-12T21:30', 'a fresh text is ISO: 12 October');
  const root = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'));
  const el = root.querySelector('ui-date-picker');
  await retype(el, `2026-12-08${J}21:30`);
  eq(el.value, '2026-12-08T21:30', 'far from the own date: ISO');
  const iso = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'));
  const c = iso.querySelector('ui-date-picker');
  await retype(c, '2026-10-12T21:30');
  eq(c.value, '2026-10-12T21:30', 'the same digits as the picker\'s date text, joined by a T, not by its joining text: typed fresh, ISO');
  const again = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'));
  const b = again.querySelector('ui-date-picker');
  await retype(b, `2026-10-13${J}21:30`);
  eq(b.value, '2026-10-13T21:30', 'one digit off, but no day in the form: ISO');
});

// ---- L-330: a blur in the middle of an edit keeps the date the picker wrote; the calendar shows it for the date text alone ----
/** Selects characters [from, to) of the text part's text and leaves focus there. */
const selectText = (el, from, to) => {
  const part = textOf(el), node = part.firstChild, range = document.createRange(), sel = getSelection();
  part.focus(); range.setStart(node, from); range.setEnd(node, to ?? node.length); sel.removeAllRanges(); sel.addRange(range);
};
/** The text with its time and joining text erased, the date text's length and the joining text. */
const shape = (shown, lang) => { const m = /^(\d{4}-\d{2}-\d{2})(\D+)(\d\d:\d\d)$/.exec(shown); if (!m) throw new Error(lang + ' shows ' + shown); return { date: m[1], joiner: m[2], time: m[3] }; };

await ydmTest('ui-date-picker datetime: a minute digit erased, a blur, then the digit typed keeps the date the picker wrote (kk-Arab, ky, ug, kk-CN, L-330)', async () => {
  for await (const { lang, el, shown } of ydmCases()) {
    selectText(el, shown.length, shown.length);
    await drive([{ press: 'Backspace' }]); await settled();
    eq([lang, el.validity.badInput], [lang, true], 'an unfinished time reads as no time');
    textOf(el).blur(); await settled();
    eq([lang, dtShown(el)], [lang, shown.slice(0, -1)], 'the text stays');
    selectText(el, shown.length - 1, shown.length - 1);
    await drive([{ type: '5' }]); await settled();
    eq([lang, el.value], [lang, '2026-12-10T21:35'], 'the date is the one the picker wrote');
  }
});

await ydmTest('ui-date-picker datetime: the time selected and deleted, a blur, then a time typed keeps the date the picker wrote; the calendar shows it for the date text alone (kk-Arab, ky, ug, kk-CN, L-330)', async () => {
  for await (const { lang, el, shown } of ydmCases()) {
    const { date, joiner } = shape(shown, lang);
    selectText(el, date.length + joiner.length, shown.length);
    await drive([{ press: 'Delete' }]); await settled();
    eq([lang, dtShown(el)], [lang, date + joiner], 'the time is gone');
    // The date text and the joining text with no time yet, a blur: the calendar shows the day, then the time typed after it.
    textOf(el).blur(); await settled();
    selectText(el, dtShown(el).length, dtShown(el).length);
    await drive([{ type: '21:35' }]); await settled();
    eq([lang, el.value], [lang, '2026-12-10T21:35'], 'the date is the one the picker wrote, after a blur');
    // The joining text erased too: the date text alone is the picker's date in the calendar (not the ISO reading, 12 October).
    selectText(el, date.length, dtShown(el).length);
    await drive([{ press: 'Delete' }]); await settled();
    eq([lang, dtShown(el), calOf(el).getAttribute('value')], [lang, date, '2026-12-10'], 'the calendar shows the picker\'s date');
    textOf(el).blur(); await settled();
    eq([lang, calOf(el).getAttribute('value')], [lang, '2026-12-10'], 'and after a blur');
    // The memory stands over that blur too: the joining text and a time typed after the date text read that date.
    selectText(el, date.length, date.length);
    await drive([{ type: joiner + '21:35' }]); await settled();
    eq([lang, el.value], [lang, '2026-12-10T21:35'], 'the date text alone, a blur, then the rest typed');
  }
});

await ydmTest('ui-date-picker datetime: the memory over a blur holds for a digit of the date replaced, inserted or deleted, and drops for a text that is none of these (kk-Arab, L-330)', async () => {
  // An unreadable edit, a blur, the whole text typed over with one digit of the date changed: the form reads it only if the picker still remembers its write.
  const route = async (edit, expected, said) => {
    const root = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'));
    const el = root.querySelector('ui-date-picker'), { date, joiner } = shape(dtShown(el), 'kk-Arab');
    el.focus(); el.select(); await drive([{ type: edit(date, joiner) }]); await settled();
    textOf(el).blur(); await settled();
    el.focus(); el.select(); await drive([{ type: `2026-11-12${joiner}21:30` }]); await settled();
    eq([said, el.value], [said, expected], said);
  };
  await route((d, j) => `2026-13-12${j}21:`, '2026-12-11T21:30', 'a digit replaced: 11 December');
  await route((d, j) => `2026-110-12${j}21:`, '2026-12-11T21:30', 'a digit inserted: 11 December');
  await route((d, j) => `2026-1-12${j}21:`, '2026-12-11T21:30', 'a digit deleted: 11 December');
  await route((d, j) => `2026-10-12,${j}21:`, '2026-11-12T21:30', 'a character that is no digit inserted: the memory is gone, ISO');
  await route((d, j) => `202610-12${j}21:`, '2026-11-12T21:30', 'a character that is no digit deleted: the memory is gone, ISO');
  await route((d, j) => `2026/10-12${j}21:`, '2026-11-12T21:30', 'a character that is no digit replaced: the memory is gone, ISO reads 12 November');
  await route((d, j) => `2026-10-12 21:`, '2026-11-12T21:30', 'joined by a plain space, not the picker\'s: the memory is gone, ISO');
  await route((d, j) => `2025-10-13${j}21:`, '2026-11-12T21:30', 'two digits off: the memory is gone, ISO');
});

await ydmTest('ui-date-picker datetime: the memory of text written in another language does not decide the date (sv then kk-Arab, L-330)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('sv', '2026-12-10T21:30'));
  const el = root.querySelector('ui-date-picker');
  el.parentElement.setAttribute('lang', 'kk-Arab'); await settled();
  eq(dtShown(el).startsWith('2026-12-10'), true, 'the text stays as written: ' + dtShown(el));
  // The date text kk-Arab would write for 10 December, typed as a fresh text over sv's: ISO, 12 October, as no memory of kk-Arab's own write stands.
  el.focus(); el.select(); await drive([{ type: '2026-10-12, 21:35' }]); await settled();
  eq(el.value, '2026-10-12T21:35', 'ISO first');
});

await ydmTest('ui-date-picker datetime: a script\'s write of an unreadable text that looks like an edit is a write: it replaces the memory, and the next edit reads ISO (kk-Arab, L-330)', async () => {
  const root = await withLocale({ dates: 'locale' }, dt('kk-Arab', '2026-12-10T21:30'));
  const el = root.querySelector('ui-date-picker'), { date, joiner } = shape(dtShown(el), 'kk-Arab');
  el.value = `${date}${joiner}21:`; await settled();
  eq(dtShown(el), `${date}${joiner}21:`, 'the write shows');
  selectText(el, dtShown(el).length, dtShown(el).length);
  await drive([{ type: '30' }]); await settled();
  eq(el.value, '2026-10-12T21:30', 'the picker wrote nothing of this text: ISO first, 12 October');
});

const stay = (attrs = '', lang = 'en') => `<form lang="${lang}"><ui-date-picker aria-label="Stay" name="s" mode="range"${attrs}></ui-date-picker></form>`;

await test('ui-date-picker range: the first day leaves the calendar open and the second closes it: one change, ISO in the form, the two dates in the text', async () => {
  const root = await mount(stay(' value="2026-11-10/2026-11-12"')), el = root.querySelector('ui-date-picker'), log = heard(el);
  eq([textOf(el).textContent, calOf(el).getAttribute('value'), calOf(el).hasAttribute('range'), el.validity.valid, calOf(el).getAttribute('aria-label')], ['2026-11-10 – 2026-11-12', '2026-11-10/2026-11-12', true, true, 'Choose a first and a last date'], 'shown');
  el.focus();
  await keys('ArrowDown');
  eq([isOpen(el), here()], [true, '2026-11-10'], 'open on the first day');
  await keys('ArrowRight', 'Enter');
  eq([isOpen(el), el.value, log], [true, '2026-11-10/2026-11-12', []], 'the first day: still open, nothing proposed');
  await keys('ArrowDown', 'Enter');
  eq([isOpen(el), el.value, textOf(el).textContent, new FormData(root.querySelector('form')).get('s'), here(), log], [false, '2026-11-11/2026-11-18', '2026-11-11 – 2026-11-18', '2026-11-11/2026-11-18', 'text', [['beforechange', true], ['input', true], ['change', true]]], 'the second closes it');
  await keys('ArrowDown', 'Enter', 'Escape', 'ArrowDown');
  eq([isOpen(el), el.value, calOf(el).querySelectorAll('[aria-selected="true"]').length], [true, '2026-11-11/2026-11-18', 8], 'closed between the two, it opens on the value again');
});

await test('ui-date-picker range: two typed dates read with any dash, a tilde or a slash between, as ISO and in eight languages\' own forms; one date, a wrong order and the limits are invalid', async () => {
  const root = await mount(stay(' min="2026-11-01" max="2026-12-31"')), el = root.querySelector('ui-date-picker');
  for (const sep of [' – ', '-', ' - ', '—', '/', ' / ', '~']) { await typeIn(el, `2026-11-10${sep}2026-11-14`); eq([sep, el.value, el.validity.valid], [sep, '2026-11-10/2026-11-14', true], 'read'); }
  for (const [text, flag, message] of [['2026-11-10', 'badInput', 'Please enter a first and a last date as yyyy-mm-dd – yyyy-mm-dd.'], ['2026-11-14 – 2026-11-10', 'badInput', 'Please enter a last date on or after the first.'], ['2026-10-31 – 2026-11-10', 'rangeUnderflow', 'Please choose 2026-11-01 or a later date.'], ['2026-12-30 – 2027-01-01', 'rangeOverflow', 'Please choose 2026-12-31 or an earlier date.']]) {
    await typeIn(el, text); eq([text, el.validity[flag], el.validationMessage], [text, true, message], 'refused');
  }
  for (const lang of ['en', 'de', 'ko', 'ja', 'fr-CA', 'es', 'sv', 'ar']) {
    const there = (await withLocale({ dates: 'locale' }, stay(' value="2026-11-02/2026-12-10"', lang))).querySelector('ui-date-picker'), shown = textOf(there).textContent;
    for (const sep of [' – ', '-', '/']) { await typeIn(there, shown.replace(' – ', sep)); eq([lang, sep, there.value, there.validity.valid], [lang, sep, '2026-11-02/2026-12-10', true], `${shown} reads back`); }
  }
});
