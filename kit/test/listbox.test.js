// Tests of ui-listbox (kit/components/listbox), the pilot of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Keys are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/listbox/listbox.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, wait, form, ringCuts, fastTypeahead, typeaheadExpired } from './harness.js';

const opts = (list) => list.map(([v, t, extra = '']) => `<ui-option value="${v}"${extra}>${t}</ui-option>`).join('');
const REGIONS = [['eu', 'Europe'], ['us', 'United States'], ['ca', 'Canada'], ['cl', 'Chile']];
/** The values of the options that read :state(selected), and of the one that reads :state(active). */
const selected = (el) => [...el.querySelectorAll('ui-option')].filter((o) => o.matches(':state(selected)')).map((o) => o.getAttribute('value'));
const active = (el) => el.querySelector('ui-option:state(active)')?.getAttribute('value') ?? null;
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(0); };
const changes = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(JSON.stringify(el.multiple ? el.values : el.value)); }); return log; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('ui-listbox: geometry at 10, 14 and 22px: rows H tall inside M (border and inset), n·H + 2M up to eight rows, then 8H + 2M and it scrolls to the last row', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const three = opts(REGIONS.slice(0, 3)), twelve = opts('abcdefghijkl'.split('').map((c) => [c, c.toUpperCase()]));
    const root = await mount(`<div class="scope" style="font-size:${F}px"><ui-listbox id="s" aria-label="S">${three}</ui-listbox><ui-listbox id="l" aria-label="L">${twelve}</ui-listbox></div>`);
    const s = root.querySelector('#s'), l = root.querySelector('#l');
    // The padding is never under --listbox-ring-room (L-038, D66: the active option's ring at no offset needs the ring's width inside the scroll box): a row sits
    // E = the border plus the larger of the inset and that room from the outer edge, which is M at 14 and 22px and B + room at 10px, where the inset (M − B) is 0.
    const B = parseFloat(getComputedStyle(s).borderTopWidth), room = parseFloat(getComputedStyle(s).getPropertyValue('--_listbox-ring-room')), E = B + Math.max(M - B, room);
    eq([room > 0, F === 10 ? E > M : E === M], [true, true], `${F}px: the ring room raises the padding at 10px only`);
    near(s.getBoundingClientRect().height, 3 * H + 2 * E, `${F}px: three rows`);
    near(l.getBoundingClientRect().height, 8 * H + 2 * E, `${F}px: twelve rows, capped at eight`);
    // Scrolled to the end, the last row sits M above the outer edge, as the first sits M below it at the start. At 10px the row's
    // line height is the body's 20px, inherited into the scope (measured: the scope sets no line height of its own), taller than
    // H = 14, so the last row's text overflows it by 3px and the end scrolls that much further; a ui-select's list at 10px measures
    // the same. There the last row is in view, at least M above the edge.
    l.scrollTop = l.scrollHeight;
    const lb = l.getBoundingClientRect(), last = l.querySelector('ui-option:last-child').getBoundingClientRect();
    const gap = lb.bottom - last.bottom, what = `${F}px: scrolled to the end, the last row ends E above the edge (scrollHeight ${l.scrollHeight}, clientHeight ${l.clientHeight})`;
    if (F === 10) { if (!(gap >= E - 0.02 && gap <= E + 3.02)) throw new Error(`${what}: expected ${E} to ${E + 3}, got ${gap}`); } else near(gap, E, what);
    const box = s.getBoundingClientRect(), first = s.querySelector('ui-option').getBoundingClientRect();
    near(first.height, H, `${F}px: a row is H`);
    near(first.top - box.top, E, `${F}px: the first row sits E below the outer edge`);
    near(first.left - box.left, E, `${F}px: a row sits E in from the outer edge`);
  }
});

await test('ui-listbox: single mode, selection follows the active option, and the form reads it', async () => {
  const f = await form(`<ui-listbox name="r" aria-label="Region" value="us">${opts(REGIONS)}</ui-listbox>`);
  const el = f.querySelector('ui-listbox'), log = changes(el);
  eq([el.value, selected(el), active(el), new FormData(f).getAll('r')], ['us', ['us'], null, ['us']], 'before focus: us selected, nothing active');
  el.focus();
  await el.settled;
  eq([active(el), el.getAttribute('aria-activedescendant') === el.querySelector('[value="us"]').id], ['us', true], 'focus: the selected option is active');
  await keys('ArrowDown');
  eq([el.value, selected(el), active(el), new FormData(f).getAll('r'), log], ['ca', ['ca'], 'ca', ['ca'], ['"ca"']], 'Down selects the next');
  await keys('Home');
  eq([el.value, active(el)], ['eu', 'eu'], 'Home');
  await keys('ArrowUp');
  eq([el.value, log.length], ['eu', 2], 'Up at the first stays, and fires nothing');
  await keys('End', 'ArrowDown');
  eq([el.value, log], ['cl', ['"ca"', '"eu"', '"cl"']], 'End, and Down at the last stays');
  await keys('Space');
  eq(log.length, 3, 'Space on the selected option is no change');
  el.blur();
  await el.settled;
  eq([active(el), el.hasAttribute('aria-activedescendant'), selected(el)], [null, false, ['cl']], 'blur: nothing shows active, the selection stays');
});

await test('ui-listbox: multiple mode, Space toggles, Shift with an arrow extends, Ctrl+A selects all', async () => {
  const f = await form(`<ui-listbox name="t" aria-label="Toppings" multiple>${opts([['a', 'Anchovies'], ['b', 'Basil'], ['c', 'Capers', ' disabled'], ['d', 'Dill'], ['e', 'Egg']])}</ui-listbox>`);
  const el = f.querySelector('ui-listbox'), log = changes(el);
  eq([el.values, el.value, selected(el), new FormData(f).getAll('t'), el.internals.ariaMultiSelectable], [[], '', [], [], 'true'], 'nothing selected at first');
  el.focus();
  await keys('ArrowDown');
  eq([active(el), selected(el), log], ['b', [], []], 'Down moves and selects nothing');
  await keys('Space');
  eq([selected(el), el.values, el.value, new FormData(f).getAll('t')], [['b'], ['b'], 'b', ['b']], 'Space selects');
  await keys('Space');
  eq([selected(el), log], [[], ['["b"]', '[]']], 'Space again toggles it off');
  await keys('Shift+ArrowDown');
  eq([active(el), selected(el)], ['d', ['b', 'd']], 'Shift+Down skips the disabled option and selects from b to d');
  await keys('Shift+ArrowUp');
  eq([active(el), selected(el)], ['b', ['b', 'd']], 'Shift+Up from d back to b keeps both');
  await keys('Home', 'Shift+End');
  eq([active(el), selected(el)], ['e', ['a', 'b', 'd', 'e']], 'Shift+End selects the range, the disabled one left out');
  await keys('Space', 'Space');
  eq(selected(el), ['a', 'b', 'd', 'e'], 'Space twice toggles e off and on');
  await keys('Space');
  eq(selected(el), ['a', 'b', 'd'], 'and off');
  await keys('Control+a');
  eq([selected(el), new FormData(f).getAll('t')], [['a', 'b', 'd', 'e'], ['a', 'b', 'd', 'e']], 'Ctrl+A selects every enabled option');
  const before = log.length;
  await keys('Control+a');
  eq(log.length, before, 'Ctrl+A with all selected is no change');
});

await test('ui-listbox: Ctrl+A in single mode selects nothing', async () => {
  // Not the first option: a Ctrl+A that selected all would land on the first in single mode.
  const el = await mount(`<ui-listbox aria-label="R" value="us">${opts(REGIONS)}</ui-listbox>`);
  el.focus();
  await keys('Control+a');
  eq([selected(el), el.value], [['us'], 'us'], 'single');
});

await test('ui-listbox: Page Down and Page Up move ten, clamped, and select in single mode', async () => {
  const letters = 'abcdefghijklmnopqrstuvwxy'.split('');
  const el = await mount(`<ui-listbox aria-label="L">${opts(letters.map((c) => [c, c.toUpperCase()]))}</ui-listbox>`);
  el.focus();
  await el.settled;
  eq([active(el), selected(el)], ['a', []], 'focus: the first is active, nothing selected');
  await keys('PageDown');
  eq([active(el), selected(el)], ['k', ['k']], 'Page Down: ten on');
  await keys('PageDown', 'PageDown');
  eq(active(el), 'y', 'Page Down clamps at the last');
  await keys('PageUp');
  eq(active(el), 'o', 'Page Up: ten back');
  // The active option is shown: the listbox scrolled, the page did not.
  const box = el.getBoundingClientRect(), row = el.querySelector('[value="o"]').getBoundingClientRect();
  eq([el.scrollTop > 0, row.top >= box.top, row.bottom <= box.bottom, document.scrollingElement.scrollTop], [true, true, true, 0], 'the active option is in view, the page unscrolled');
});

await test('ui-listbox: typeahead moves to a match, and the same letter steps on; a letter then Space toggles nothing', async () => {
  fastTypeahead();
  const el = await mount(`<ui-listbox aria-label="R" value="eu">${opts(REGIONS)}</ui-listbox>`);
  el.focus();
  await keys('c');
  eq([active(el), el.value], ['ca', 'ca'], 'c: Canada, selected');
  await keys('c');
  eq([active(el), el.value], ['cl', 'cl'], 'c again steps to Chile');
  await typeaheadExpired();
  const m = await mount(`<ui-listbox aria-label="T" multiple>${opts([['a', 'Anchovies'], ['b', 'Basil'], ['c', 'Bay']])}</ui-listbox>`);
  m.focus();
  await keys('b', 'Space');
  eq([active(m), selected(m)], ['b', []], 'multiple: b moves without selecting, and Space joins the live string');
  await typeaheadExpired();
  await keys('Space');
  eq(selected(m), ['b'], 'Space once the string is gone toggles');
});

await test('ui-listbox: a refused beforechange leaves the selection, and the active option moves', async () => {
  const el = await mount(`<ui-listbox aria-label="R" value="eu">${opts(REGIONS)}</ui-listbox>`);
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => { seen.push([e.detail.key, e.detail.value, e.detail.previous, e.detail.reason]); e.preventDefault(); });
  const log = changes(el);
  el.focus();
  await keys('ArrowDown');
  eq([seen, el.value, selected(el), active(el), log], [[['value', 'us', 'eu', 'list-navigation']], 'eu', ['eu'], 'us', []], 'single');
  // Three options: a refused Shift move still moves the active option, so the second lands on c, not back on b.
  const m = await mount(`<ui-listbox aria-label="T" multiple>${opts([['a', 'A'], ['b', 'B'], ['c', 'C']])}</ui-listbox>`);
  const heard = [];
  m.addEventListener(BEFORECHANGE, (e) => { heard.push([e.detail.key, e.detail.value, e.detail.reason]); e.preventDefault(); });
  m.focus();
  await keys('Space', 'Shift+ArrowDown');
  eq([active(m), m.values], ['b', []], 'multiple: a refused Shift+Down moves the active option and selects nothing');
  await keys('Shift+ArrowDown', 'Control+a');
  eq([heard, m.values, active(m), selected(m)], [[['values', ['a'], 'item-press'], ['values', ['a', 'b'], 'list-navigation'], ['values', ['b', 'c'], 'list-navigation'], ['values', ['a', 'b', 'c'], 'list-navigation']], [], 'c', []], 'multiple');
});

await test('ui-listbox: form value, required and reset', async () => {
  const f = await form(`<ui-listbox name="r" aria-label="R" value="eu" required>${opts(REGIONS)}</ui-listbox><ui-listbox name="t" aria-label="T" multiple>${opts([['a', 'A'], ['b', 'B'], ['c', 'C']])}</ui-listbox>`);
  const [one, many] = f.querySelectorAll('ui-listbox');
  eq([new FormData(f).getAll('r'), new FormData(f).getAll('t'), one.checkValidity()], [['eu'], [], true], 'at first');
  one.value = '';
  many.values = ['c', 'a', 'zz'];
  eq([new FormData(f).getAll('r'), new FormData(f).getAll('t'), many.values, many.value, one.checkValidity(), one.validity.valueMissing], [[], ['a', 'c'], ['a', 'c'], 'a', false, true], 'written: one empty and invalid, many in option order, an unknown value not read');
  one.value = 'ca';
  f.reset();
  await one.settled;
  eq([one.value, many.values, new FormData(f).getAll('r'), new FormData(f).getAll('t')], ['eu', [], ['eu'], []], 'reset: back to the value attribute');
  one.setAttribute('value', 'us');
  await one.settled;
  eq([one.value, selected(one)], ['us', ['us']], 'the value attribute changing puts it back');
  eq(one.setValue('Canada'), true, 'setValue by label');
  eq([one.value, many.setValues(['b', 'C'])], ['ca', true], 'setValues');
  eq(many.values, ['b', 'c'], 'setValues by value and by label');
});

await test('ui-listbox: disabled takes no key and no click; a disabled option is never active or selected by a key', async () => {
  const f = await form(`<fieldset><ui-listbox id="a" aria-label="A" value="eu">${opts(REGIONS)}</ui-listbox></fieldset><ui-listbox id="b" aria-label="B" value="eu" disabled>${opts(REGIONS)}</ui-listbox><ui-listbox id="c" aria-label="C" value="eu">${opts([['eu', 'Europe'], ['us', 'United States', ' disabled'], ['ca', 'Canada']])}</ui-listbox>`);
  const a = f.querySelector('#a'), b = f.querySelector('#b'), c = f.querySelector('#c');
  c.focus();
  await keys('ArrowDown');
  eq([active(c), c.value], ['ca', 'ca'], 'Down skips the disabled option');
  await keys('u');
  eq(active(c), 'ca', 'typeahead skips it');
  await drive([{ click: mid(c.querySelector('[value="us"]')) }]);
  eq(c.value, 'ca', 'a click on it selects nothing');
  a.focus();
  await keys('ArrowDown');
  eq(a.value, 'us', 'enabled, Down selects');
  f.querySelector('fieldset').disabled = true;
  await a.settled;
  a.focus();
  await keys('ArrowDown', 'Space', 'c');
  eq([a.value, active(a), a.tabIndex], ['us', null, -1], 'in a disabled fieldset: nothing moves or shows');
  b.focus();
  await keys('ArrowDown', 'End');
  await drive([{ click: mid(b.querySelector('[value="ca"]')) }]);
  eq(b.value, 'eu', 'disabled: a real click on an option selects nothing');
  b.querySelector('[value="us"]').click();
  eq([b.value, active(b), b.hasAttribute('aria-activedescendant'), b.setValue('ca')], ['eu', null, false, false], 'disabled: keys, a real click, a script click and setValue change nothing');
});

await test('ui-listbox: a click selects in single mode and toggles in multiple', async () => {
  const root = await mount(`<div><ui-listbox id="s" aria-label="S" value="eu">${opts(REGIONS)}</ui-listbox><ui-listbox id="m" aria-label="M" multiple>${opts([['a', 'A'], ['b', 'B'], ['c', 'C']])}</ui-listbox></div>`);
  const s = root.querySelector('#s'), m = root.querySelector('#m');
  const reasons = [];
  root.addEventListener(BEFORECHANGE, (e) => reasons.push([e.target.id, e.detail.reason, e.detail.source]));
  await drive([{ click: mid(s.querySelector('[value="ca"]')) }]);
  eq([s.value, document.activeElement === s, active(s)], ['ca', true, 'ca'], 'single: selected, focused and active');
  await drive([{ click: mid(m.querySelector('[value="c"]')) }]);
  await drive([{ click: mid(m.querySelector('[value="a"]')) }]);
  await drive([{ click: mid(m.querySelector('[value="c"]')) }]);
  eq([m.values, reasons], [['a'], [['s', 'item-press', 'mouse'], ['m', 'item-press', 'mouse'], ['m', 'item-press', 'mouse'], ['m', 'item-press', 'mouse']]], 'multiple: each click toggles');
  // Hovering moves nothing.
  await drive([{ move: mid(m.querySelector('[value="b"]')) }]);
  eq(active(m), 'c', 'hover leaves the active option');
});

await test('ui-listbox: options added, hidden and removed after connect', async () => {
  const el = await mount(`<ui-listbox aria-label="R" value="us">${opts(REGIONS.slice(0, 3))}</ui-listbox>`);
  el.focus();
  await keys('End');
  eq([el.value, active(el)], ['ca', 'ca'], 'End: the last of three');
  el.insertAdjacentHTML('beforeend', opts([['mx', 'Mexico']]));
  await el.settled;
  await keys('End');
  eq([el.value, active(el)], ['mx', 'mx'], 'an option added is reached');
  el.querySelector('[value="ca"]').hidden = true;
  await el.settled;
  await keys('ArrowUp');
  eq(active(el), 'us', 'a hidden option is skipped');
  const mx = el.querySelector('[value="mx"]');
  await keys('End');
  mx.remove();
  await el.settled;
  eq([el.value, el.values, active(el), el.hasAttribute('aria-activedescendant')], ['', [], null, false], 'the selected and active option leaves: nothing selected, nothing active');
  el.append(mx);
  await el.settled;
  eq(el.value, 'mx', 'it comes back selected: the value was kept');
  await keys('ArrowUp');
  eq(active(el), 'mx', 'with no active option, Up starts from the last enabled option');
  const late = await mount(`<ui-listbox aria-label="L" value="b"></ui-listbox>`);
  eq(late.value, '', 'no options: nothing reads');
  late.innerHTML = opts([['a', 'A'], ['b', 'B']]);
  await late.settled;
  eq([late.value, selected(late)], ['b', ['b']], 'options that arrive meet the value attribute');
});

await test('ui-listbox: a ui-field names it', async () => {
  const f = await form(`<ui-field label="Region"><ui-listbox name="r">${opts(REGIONS)}</ui-listbox></ui-field>`);
  const el = f.querySelector('ui-listbox');
  await f.querySelector('ui-field').settled;
  const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  eq(ids.map((id) => document.getElementById(id)?.textContent.trim()).join(' '), 'Region', 'its name, by aria-labelledby');
});


// Review fixes (docs/loops/listbox-fix): the first press, an option with an empty value, options in a hidden group, a reconnect,
// and the lines no test guarded (Cmd+A, a held Space, typed keys never extending).
await test('ui-listbox: multiple mode: a click, Space, Shift with an arrow and Ctrl+A keep the kept values whose option is hidden or absent; a script\'s write sets the whole selection', async () => {
  const el = await mount(`<ui-listbox aria-label="Toppings" multiple>${opts([['a', 'Anchovies'], ['b', 'Basil'], ['c', 'Capers'], ['d', 'Dill']])}</ui-listbox>`), log = changes(el);
  const at = (v) => el.querySelector(`ui-option[value="${v}"]`), settle = async () => { await el.settled; await wait(0); };
  const back = async () => { at('b').hidden = false; el.insertAdjacentHTML('beforeend', '<ui-option value="zz">Zed</ui-option>'); await settle(); };
  const away = async () => { at('b').hidden = true; el.querySelector('ui-option[value="zz"]')?.remove(); await settle(); };
  el.values = ['a', 'b', 'zz'];
  await settle(); await away();
  eq(el.values, ['a'], 'Basil hidden and Zed absent: neither is read');
  await drive([{ click: mid(at('c')) }]); await settle();
  eq([el.values, log.at(-1)], [['a', 'c'], '["a","c"]'], 'a click on Capers: the event lists what is read');
  await back();
  eq(el.values, ['a', 'b', 'c', 'zz'], 'a click: the hidden and the absent value were kept');
  await away(); el.focus(); await keys('Home', 'Space'); await settle();
  eq(el.values, ['c'], 'Space on Anchovies releases it');
  await back();
  eq(el.values, ['b', 'c', 'zz'], 'Space: the hidden and the absent value were kept');
  await away(); await keys('Home', 'Shift+ArrowDown'); await settle();
  eq(el.values, ['a', 'c'], 'Shift with Down from Anchovies adds the next drawn option');
  await back();
  eq(el.values, ['a', 'b', 'c', 'zz'], 'Shift with an arrow: the hidden and the absent value were kept');
  el.values = ['b', 'zz']; await away(); await keys('Control+a'); await settle();
  eq(el.values, ['a', 'c', 'd'], 'Ctrl+A selects every drawn option');
  await back();
  eq(el.values, ['a', 'b', 'c', 'd', 'zz'], 'Ctrl+A: the hidden and the absent value were kept');
  await away(); el.setValues(['d']); await settle(); await back();
  eq(el.values, ['d'], 'setValues writes the whole selection');
});

const LETTERS = 'abcdefghijklmnopqrstuvwxy'.split('').map((c) => [c, c.toUpperCase()]);
// drive() has no wheel step: the list is scrolled by script, which leaves it as a wheel does (scrolled, unfocused). WebKit off screen
// may hit-test a press against the scroll it had before (the press lands on the listbox, not a row) until the pointer moves over it.
const wheel = async (el, dy) => { el.scrollTop = dy; await wait(400); await drive([{ move: [1, 1] }, { move: mid(el) }]); await wait(100); };

for (const multiple of [false, true]) {
  const mode = multiple ? 'multiple' : 'single';
  await test(`ui-listbox: ${mode} mode, the first real click into an unfocused, scrolled listbox lands on the row clicked`, async () => {
    const root = await mount(`<div class="scope" style="font-size:14px"><ui-listbox id="a" aria-label="A"${multiple ? ' multiple' : ''}>${opts(LETTERS)}</ui-listbox><ui-listbox id="b" aria-label="B" value="y"${multiple ? ' multiple' : ''}>${opts(LETTERS)}</ui-listbox></div>`);
    const a = root.querySelector('#a'), b = root.querySelector('#b');
    await wheel(a, 400);
    const top = a.scrollTop, q = [...a.querySelectorAll('ui-option')].find((o) => { const r = o.getBoundingClientRect(), box = a.getBoundingClientRect(); return r.top >= box.top && r.bottom <= box.bottom && r.top > box.top + 40; });
    eq([top > 0, !!q, document.activeElement === a], [true, true, false], 'wheeled, a row in view, no focus yet');
    const log = [];
    for (const t of ['pointerdown', 'mousedown', 'focusin', 'mouseup', 'click']) a.addEventListener(t, (e) => log.push(`${t}:${e.target.localName}${e.target.getAttribute?.('value') ?? ''}:${a.scrollTop}`), true);
    // WebKit's own hit test (elementFromPoint, before any kit code runs) can miss a row of a list scrolled by script: it finds the
    // listbox at the row's centre after the suite's earlier files have run. There the press cannot be placed on the row, so this half
    // is asserted only where the engine's hit test finds it; Chromium and Firefox must find it. The unscrolled half below runs everywhere.
    const hit = document.elementFromPoint(...mid(q)), webkit = !/Chrome|Firefox/.test(navigator.userAgent);
    if (!webkit) eq(hit === q, true, 'the engine hit-tests the row');
    await drive([{ click: mid(q) }]);
    if (hit === q) eq([selected(a), active(a), a.scrollTop === top], [[q.getAttribute('value')], q.getAttribute('value'), true], `the clicked row is selected and active, and the list did not scroll (${log.join(' ')})`);
    else eq(a.scrollTop, top, 'WebKit, the press landing on the listbox: the list did not scroll');
  });
  await test(`ui-listbox: ${mode} mode, the first real click into an unfocused listbox whose selected row is out of view lands on the row clicked`, async () => {
    const root = await mount(`<div class="scope" style="font-size:14px"><ui-listbox id="b" aria-label="B" value="y"${multiple ? ' multiple' : ''}>${opts(LETTERS)}</ui-listbox></div>`);
    const b = root.querySelector('#b');
    // The selected row y is out of view at the start: a click on c must not reveal y first.
    eq([b.scrollTop, document.activeElement === b], [0, false], 'b starts at the top, unfocused');
    await drive([{ click: mid(b.querySelector('[value="c"]')) }]);
    eq([selected(b), active(b), b.scrollTop], [multiple ? ['c', 'y'] : ['c'], 'c', 0], 'b: c is selected, the list did not scroll to y');
  });
}

await test('ui-listbox: focus by Tab reveals the active row', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px"><span tabindex="0" id="before">.</span><ui-listbox aria-label="L" value="y">${opts(LETTERS)}</ui-listbox></div>`);
  const el = root.querySelector('ui-listbox');
  root.querySelector('#before').focus();
  eq(el.scrollTop, 0, 'at the top before');
  await keys('Tab');
  const box = el.getBoundingClientRect(), y = el.querySelector('[value="y"]').getBoundingClientRect();
  eq([document.activeElement === el, active(el), el.scrollTop > 0, y.top >= box.top && y.bottom <= box.bottom], [true, 'y', true, true], 'Tab: y is active and in view');
});

await test('ui-listbox: an option with an empty value is selected by a key, a click and the attribute, as in ui-select', async () => {
  const empty = [['', 'None'], ['a', 'A'], ['b', 'B']];
  const f = await form(`<ui-listbox id="k" name="k" aria-label="K" value="a" required>${opts(empty)}</ui-listbox><ui-listbox id="c" name="c" aria-label="C" value="b">${opts(empty)}</ui-listbox><ui-listbox id="t" name="t" aria-label="T" value="">${opts(empty)}</ui-listbox><ui-listbox id="n" name="n" aria-label="N">${opts(empty)}</ui-listbox>`);
  const [k, c, t, n] = ['k', 'c', 't', 'n'].map((id) => f.querySelector('#' + id));
  const log = changes(k);
  eq([selected(t), t.value, t.values, selected(n), n.values], [[''], '', [''], [], []], 'the attribute value="" selects it; without the attribute nothing is selected');
  k.focus();
  await keys('ArrowUp');
  await k.settled;
  eq([selected(k), k.value, k.values, log, new FormData(f).getAll('k'), k.validity.valueMissing], [[''], '', [''], ['""'], [''], true], 'Up onto it: selected, value \'\', submitted as \'\', and required reads it as missing, as a select does');
  await drive([{ click: mid(c.querySelector('ui-option')) }]);
  await c.settled;
  eq([selected(c), c.values], [[''], ['']], 'a click selects it');
  // From nothing selected the value already reads '': moving onto it selects it with no event, as a select's pick of it does.
  const heard = changes(n);
  n.focus();
  await keys('Space');
  await n.settled;
  eq([selected(n), n.values, heard], [[''], [''], []], 'Space on it from none: selected, nothing fired');
});

await test('ui-listbox: options in a hidden group are never active, never selected by a key, and not in items()', async () => {
  const el = await mount(`<ui-listbox aria-label="L" value="a"><ui-option value="a">A</ui-option><div role="group" aria-label="G" hidden><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div><ui-option value="d">D</ui-option></ui-listbox>`);
  el.focus();
  await keys('ArrowDown');
  eq([active(el), el.value], ['d', 'd'], 'Down passes the hidden group');
  await keys('b');
  eq(active(el), 'd', 'typeahead does not reach it');
  await keys('ArrowUp');
  eq([active(el), el.items().map((i) => i.value)], ['a', ['a', 'd']], 'Up passes it, and items() leaves it out');
  el.querySelector('[role="group"]').hidden = false;
  await el.settled;
  await keys('ArrowDown');
  eq(active(el), 'b', 'shown again, it is reached');
});

await test('ui-listbox: removed while focused and appended again, it shows no active option', async () => {
  const root = await mount(`<div><ui-listbox aria-label="L" value="b">${opts([['a', 'A'], ['b', 'B']])}</ui-listbox></div>`);
  const el = root.querySelector('ui-listbox');
  el.focus();
  await el.settled;
  eq(active(el), 'b', 'focused: b is active');
  el.remove();
  root.append(el);
  await el.settled;
  eq([document.activeElement === el, active(el), el.hasAttribute('aria-activedescendant')], [false, null, false], 'back, unfocused: nothing active');
});

await test('ui-listbox: Cmd+A selects all in multiple mode, a held Space acts once, and typed keys never extend', async () => {
  const el = await mount(`<ui-listbox aria-label="T" multiple>${opts([['a', 'Anchovies'], ['b', 'Basil'], ['c', 'Capers']])}</ui-listbox>`);
  el.focus();
  await keys('Meta+a');
  eq(selected(el), ['a', 'b', 'c'], 'Cmd+A');
  el.values = [];
  await el.settled;
  // Held: the second keydown is a repeat. Two keydowns, so a repeat that toggled would end where it began.
  await drive([{ keydown: 'Space' }, { keydown: 'Space' }, { keyup: 'Space' }]);
  await el.settled;
  eq(selected(el), ['a'], 'a held Space toggles once');
  el.values = [];
  await el.settled;
  await keys('Shift+C');
  eq([active(el), selected(el)], ['c', []], 'a typed capital (Shift held) moves and selects nothing');
});


// D66: the active option's ring is drawn at no offset; the listbox scrolls and so clips, and its padding is at least --listbox-ring-room (the inset is 1px at 10px text).
await test('ui-listbox: the active option\'s ring, at no offset, is whole inside the list, at the first option and scrolled to the last, at 10, 14 and 22px', async () => {
  const opts = Array.from({ length: 12 }, (_, i) => `<ui-option value="o${i}">Option ${i}</ui-option>`).join('');
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px"><button id="b0">before</button><ui-listbox aria-label="Pick" value="o3">${opts}</ui-listbox></div>`);
    document.getElementById('b0').focus();
    await keys('Tab');
    for (const [k, v] of [['Home', 'o0'], ['End', 'o11']]) {
      await keys(k);
      const o = document.querySelector(`ui-option[value="${v}"]`);
      eq(o.matches(':state(active)'), true, `${f}px: ${k} makes ${v} active`);
      eq(ringCuts(o), [], `${f}px: the ring of ${v} is whole`);
    }
  }
});

await test('ui-listbox: an option\'s end part is not its label: typeahead matches the label alone, items() and setValue read the label', async () => {
  fastTypeahead();
  const el = await mount('<ui-listbox aria-label="Command"><ui-option value="new"><span data-part="label">New file</span><span data-part="end">Ctrl N</span></ui-option><ui-option value="open"><span data-part="label">Open</span><span data-part="end">Ctrl O</span></ui-option><ui-option value="save"><span data-part="label">Save</span><span data-part="end">Zed</span></ui-option></ui-listbox>');
  el.focus();
  await keys('z');
  eq(active(el), 'new', 'z, an end part\'s first letter, matches nothing: the active option stays');
  await typeaheadExpired();
  await keys('o');
  eq(active(el), 'open', 'o matches the label Open');
  await typeaheadExpired();
  await keys('c');
  eq(active(el), 'open', 'c, the first letter of two end parts, matches nothing');
  eq(el.items().map((i) => i.label), ['New file', 'Open', 'Save'], 'items() names the labels');
  eq([el.setValue('Save'), el.setValue('Save Zed')], [true, false], 'a label names its option; the label with its end part names none');
});

// L-440 (the user, 2026-12-15: "listbox groups should have kicker-style eyebrow titles", as ui-menu's D166): a group's label part is a kicker that names the group and is no option.
const grouped = (flush = '') => `<ui-listbox id="lb" aria-label="City"${flush}><div role="group" id="g1"><span data-part="label" id="l1">Europe</span><ui-option id="ams" value="ams">Amsterdam</ui-option><ui-option id="ber" value="ber">Berlin</ui-option></div>`
  + `<div role="group" id="g2" aria-label="Own name"><span data-part="label" id="l2">Asia</span><ui-option id="tyo" value="tyo">Tokyo</ui-option></div></ui-listbox>`;
/** Where an element's first text starts, by a range over its text. */
const textStart = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects()[0].left; };
for (const F of [10, 14, 22]) for (const flush of ['', ' flush']) {
  await test(`ui-listbox: a group's label is a kicker over its rows' text (${F}px${flush}): one label line tall, its text where the rows' text starts, the first row right after it`, async () => {
    const root = await mount(`<div class="scope" style="font-size:${F}px">${grouped(flush)}</div>`);
    const lb = root.querySelector('#lb'), l1 = root.querySelector('#l1'), ams = root.querySelector('#ams');
    const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:var(--type-line-label)'; root.append(probe); const line = probe.getBoundingClientRect().width;
    const fs = document.createElement('i'); fs.style.cssText = 'position:absolute;width:var(--type-kicker)'; root.append(fs); const size = fs.getBoundingClientRect().width;
    eq([getComputedStyle(l1).display, getComputedStyle(l1).textTransform, getComputedStyle(l1).fontWeight], ['block', 'uppercase', '500'], 'a block in capitals at 500');
    near(parseFloat(getComputedStyle(l1).fontSize), size, 'the label size');
    near(l1.getBoundingClientRect().height, line, 'one label line tall');
    near(ams.getBoundingClientRect().top, l1.getBoundingClientRect().bottom, 'the first row right after it');
    near(textStart(l1), textStart(ams), 'its text starts where the row\'s text does');
    eq(getComputedStyle(l1).color !== getComputedStyle(ams).color, true, 'muted, not the row\'s ink');
    eq(lb.scrollWidth <= lb.clientWidth, true, 'the list does not scroll sideways');
  });
}
await test('ui-listbox: a group is named by its label part unless the author named it; the name goes when the label leaves', async () => {
  const root = await mount(`<div>${grouped()}</div>`), lb = root.querySelector('#lb'); await lb.settled;
  const g1 = root.querySelector('#g1'), g2 = root.querySelector('#g2');
  eq([g1.getAttribute('aria-labelledby'), g2.getAttribute('aria-labelledby'), g2.getAttribute('aria-label')], ['l1', null, 'Own name'], 'labelled by its label; the author\'s name kept');
  root.querySelector('#l1').remove(); await lb.settled;
  eq(g1.hasAttribute('aria-labelledby'), false, 'taken back when the label leaves');
  const l = Object.assign(document.createElement('span'), { textContent: 'Again' }); l.dataset.part = 'label'; g1.prepend(l); await lb.settled;
  eq(g1.getAttribute('aria-labelledby'), l.id, 'given when one arrives, with an id the element wrote');
  eq(!!l.id, true, 'the label got an id');
  // The author's aria-labelledby is kept, as their aria-label is (the review of PR 8 found this guard untested).
  const r2 = await mount(`<div><span id="ext">Elsewhere</span><ui-listbox id="lb2" aria-label="City"><div role="group" id="g3" aria-labelledby="ext"><span data-part="label" id="l3">Europe</span><ui-option value="a">A</ui-option></div></ui-listbox></div>`);
  await r2.querySelector('#lb2').settled;
  eq(r2.querySelector('#g3').getAttribute('aria-labelledby'), 'ext', 'an author\'s aria-labelledby stays');
});
await test('ui-listbox: a group\'s label is no option: the keys and typeahead skip it, a click on it picks nothing, items() lists no label', async () => {
  const root = await mount(`<div>${grouped()}</div>`), lb = root.querySelector('#lb'); await lb.settled;
  eq(lb.items().map((i) => i.value), ['ams', 'ber', 'tyo'], 'items() lists the options only');
  await drive([{ click: mid(root.querySelector('#l1')) }]); await wait(0);
  eq([lb.value, selected(lb)], ['', []], 'a click on the label picks nothing');
  lb.focus(); await keys('Home');
  eq(active(lb), 'ams', 'Home lands on the first option, not the label');
  await keys('ArrowDown', 'ArrowDown');
  eq(active(lb), 'tyo', 'the arrows pass the second label');
  await keys('Home'); await keys('e');
  eq(active(lb), 'ams', 'typeahead on the first letter of the label "Europe" does not move to it');
});

// The gap "a listbox grows a few pixels when its widest row is selected": its width is its widest row's at the selected weight, selected or not, so a pick never
// resizes it. The fixture's weight is 700 so the system font draws a wider row (each case first asserts the selected row really is wider); it holds
// in single and multiple mode, with a group's label, an end part and an icon, under an ancestor zoom and transform, shown after a hidden start, for an
// option added or retexted, and it still never runs past a narrow container.
const wideRows = `<div role="group"><span data-part="label">Places</span>${opts([['a', 'Oslo'], ['b', 'The widest row of them all'], ['c', 'Rome']])}</div><ui-option value="d"><span data-part="label">Lima</span><span data-part="end">⌘L</span></ui-option>`;
const widthOf = (el) => parseFloat(getComputedStyle(el).width);
const textWidth = (o) => { const g = document.createRange(); g.selectNodeContents(o); return g.getBoundingClientRect().width; };
for (const [where, wrap] of [['plain', (x) => x], ['zoomed 1.5', (x) => `<div style="zoom:1.5">${x}</div>`], ['scaled 2', (x) => `<div style="transform:scale(2);transform-origin:0 0">${x}</div>`]]) for (const multiple of [false, true]) {
  await test(`ui-listbox: selecting its widest row does not widen it (${where}, ${multiple ? 'multiple' : 'single'})`, async () => {
    for (const F of [10, 14, 22]) {
      const root = await mount(wrap(`<div class="scope" style="font-size:${F}px;--option-selected-font-weight:700"><ui-listbox id="l" aria-label="L"${multiple ? ' multiple' : ''}>${wideRows}</ui-listbox></div>`));
      const l = root.querySelector('#l'), wide = l.querySelector('[value="b"]');
      await l.settled;
      const before = widthOf(l), plain = textWidth(wide);
      if (multiple) l.values = ['b', 'd']; else l.value = 'b';
      await l.settled; await wait(0); await l.settled;
      eq(wide.matches(':state(selected)'), true, `${F}px: the widest row is selected`);
      if (!(textWidth(wide) > plain + 0.5)) throw new Error(`${F}px: the fixture does not bite: the selected row's text is ${textWidth(wide)}px, unselected ${plain}px`);
      near(widthOf(l), before, `${F}px: its width with the widest row selected is the width it had with none`);
      if (multiple) l.values = []; else l.value = 'a';
      await l.settled; await wait(0); await l.settled;
      near(widthOf(l), before, `${F}px: and with it unselected again`);
    }
  });
}
await test('ui-listbox: a listbox shown after a hidden start, and one whose widest row is added or retexted, takes the selected weight\'s width; a narrow container still caps it', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px;--option-selected-font-weight:700"><div id="h" hidden><ui-listbox id="l" aria-label="L">${wideRows}</ui-listbox></div><div style="width:6em"><ui-listbox id="n" aria-label="N">${wideRows}</ui-listbox></div></div>`);
  const l = root.querySelector('#l'), n = root.querySelector('#n');
  root.querySelector('#h').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await l.settled;
  const shown = widthOf(l);
  l.value = 'b'; await l.settled; await wait(0); await l.settled;
  near(widthOf(l), shown, 'shown after a hidden start: selecting the widest row does not widen it');
  const longer = Object.assign(document.createElement('ui-option'), { textContent: 'An even wider row than the widest one' }); longer.setAttribute('value', 'e');
  l.append(longer);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await l.settled;
  const added = widthOf(l);
  if (!(added > shown + 1)) throw new Error(`an added wider row widens it: ${added}, before ${shown}`);
  l.value = 'e'; await l.settled; await wait(0); await l.settled;
  near(widthOf(l), added, 'an added row, selected, does not widen it');
  longer.textContent = 'An even wider row than the widest one, retexted';
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await l.settled;
  const retexted = widthOf(l);
  l.value = 'a'; await l.settled; await wait(0); await l.settled;
  near(widthOf(l), retexted, 'a retexted row, unselected again, keeps the width');
  n.value = 'b'; await n.settled; await wait(0); await n.settled;
  near(n.getBoundingClientRect().width, n.parentElement.getBoundingClientRect().width, 'in a container narrower than its rows it is the container\'s width, not wider');
});

await test('ui-listbox: more than eight rows: its widest row hidden by an inline style narrows it, shown again widens it; one hidden by visibility keeps its room', async () => {
  const many = opts([['w', 'The widest row of them all, by far'], ...'abcdefghij'.split('').map((c) => [c, `Row ${c}`])]);
  const root = await mount(`<div class="scope" style="font-size:14px;--option-selected-font-weight:700"><ui-listbox id="l" aria-label="L">${many}</ui-listbox></div>`);
  const l = root.querySelector('#l'), wide = l.querySelector('[value="w"]');
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await frames(); await l.settled;
  const full = widthOf(l);
  wide.style.display = 'none'; await frames(); await l.settled;
  const narrow = widthOf(l);
  if (!(narrow < full - 1)) throw new Error(`the widest row hidden by a style: ${narrow}, with it ${full}`);
  wide.style.display = ''; await frames(); await l.settled;
  near(widthOf(l), full, 'shown again by its style: its width with the row, at the selected weight');
  eq(wide.scrollWidth <= wide.clientWidth, true, 'and the row is not cut');
  wide.style.visibility = 'hidden'; await frames(); await l.settled;
  near(widthOf(l), full, 'hidden by visibility, the row keeps its room');
});

// The coordinator's finding: a channel is inherited, so a listbox inside a popup that writes --popup-content (a select's or combobox's list, a popover) took that
// width before it wrote its own. Its width is its own private name, declared on every ui-listbox: shown inside such an ancestor, before its first measure
// (synchronously, no frame), it is its rows' width, not the ancestor's; after the measure, its rows' width at the selected weight. A page's --listbox-width wins.
await test('ui-listbox: inside an ancestor that writes --popup-content it never takes that width, before or after its own measure; a page\'s --listbox-width sets it', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px;--popup-content:37px;--option-selected-font-weight:700"><div id="h" hidden><ui-listbox id="l" aria-label="L">${wideRows}</ui-listbox></div></div>`);
  const l = root.querySelector('#l');
  root.querySelector('#h').hidden = false;
  const first = widthOf(l);
  if (!(first > 100)) throw new Error(`shown, before its own measure, it is its rows' width, not the ancestor's 37px: ${first}`);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await l.settled;
  const measured = widthOf(l);
  if (!(measured >= first)) throw new Error(`measured, it is at least its rows' width: ${measured}, before ${first}`);
  l.value = 'b'; await l.settled; await wait(0); await l.settled;
  near(widthOf(l), measured, 'and selecting its widest row does not widen it');
  l.style.setProperty('--listbox-width', '211px'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await l.settled;
  near(widthOf(l), 211, 'a page\'s --listbox-width is its width');
});

// The nightly check of 2026-12-22 (issue 92): the width was read again only when the change of `flush` changed the listbox's height, and then a frame late (WebKit runs none in a frame off screen).
// So: at a height the page sets, where nothing else would read it again, and by its microtasks alone, before a frame.
await test('ui-listbox: flush set or taken away reads its width again at once, at a height the page sets too', async () => {
  // A row with an icon: its start is the icon's cell in both, so flush, which takes the listbox's padding, narrows it (a row of text alone keeps its text 2M from the edge, and its width).
  const rows = opts([['a', '<ui-icon name="check"></ui-icon>A row with an icon'], ['b', 'Row']]);
  const root = await mount(`<div class="scope" style="font-size:14px"><ui-listbox id="l" aria-label="L" style="height:200px">${rows}</ui-listbox><ui-listbox id="f" aria-label="F" style="height:200px" flush>${rows}</ui-listbox></div>`);
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const l = root.querySelector('#l'), f = root.querySelector('#f');
  await frames(); await l.settled; await f.settled;
  const plain = widthOf(l), flush = widthOf(f);
  if (!(Math.abs(plain - flush) > 1)) throw new Error(`the two widths differ, or this proves nothing: ${plain} and ${flush}`);
  l.setAttribute('flush', ''); f.flush = false;
  await l.settled; await f.settled;
  near(widthOf(l), flush, 'flush set as an attribute: the width of a listbox made flush');
  near(widthOf(f), plain, 'flush taken away as a property: the width of one that never was');
});
