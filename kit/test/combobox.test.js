// Tests of ui-combobox (kit/components/combobox), a sibling of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/combobox/combobox.define.js';
import '../components/popover/popover.define.js';
import '../components/field/field.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { provideLocale } from '../core/locale.js';
import { signal } from '../core/signals.js';
import { eq, test, mount, drive, mid, wait, form, textOf, mirrored } from './harness.js';

const CITIES = ['Amsterdam', 'Berlin', 'Bern', 'Brussels', 'Copenhagen'];
const opts = (list) => list.map((c) => (Array.isArray(c) ? `<ui-option${c[1]}>${c[0]}</ui-option>` : `<ui-option>${c}</ui-option>`)).join('');
const box = (attrs = '', list = CITIES) => `<ui-combobox aria-label="City"${attrs}><div data-part="list">${opts(list)}</div></ui-combobox>`;
const listOf = (el) => el.querySelector(':scope > [data-part="list"]');
const isOpen = (el) => listOf(el).matches(':popover-open');
/** The labels of the options shown (not hidden, by the filter or the author). */
const shown = (el) => [...el.querySelectorAll('ui-option')].filter((o) => !o.closest('[hidden]')).map((o) => o.textContent);
const active = (el) => el.querySelector('ui-option:state(active)')?.textContent ?? null;
/** aria-activedescendant on the text part: a non-empty id that resolves to the active option, or null. */
const descendant = (el) => {
  const id = textOf(el).getAttribute('aria-activedescendant');
  if (id === null) return null;
  if (id === '') throw new Error('aria-activedescendant is empty');
  const o = document.getElementById(id);
  if (!o || !o.matches(':state(active)')) throw new Error(`aria-activedescendant names ${id}, which is not the active option`);
  return o.textContent;
};
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(0); };
const changes = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(el.value); }); return log; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const settle = async (el) => { await el.settled; await wait(0); await el.settled; };

await test('ui-combobox: geometry at 10, 14 and 22px: the box is H tall with its text two margins in and the chevron in an end cell (D85); the list opens M below it at its start edge, at least as wide, rows H inside M', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, B = 1, E = 2 * M; // E: an empty end, two margins from the outer edge (D112)
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em">${box(' style="width: 20em"')}</div>`);
    const el = root.firstElementChild, part = textOf(el), list = listOf(el);
    eq(isOpen(el), false, `${F}px: closed at first`);
    const b = el.getBoundingClientRect();
    near(b.height, H, `${F}px: the box is H`);
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - b.left, E, `${F}px: the text starts two margins from the outer edge`);
    const ch = el.querySelector(':scope > [data-part="chevron"]'), c = ch.getBoundingClientRect(), pad = parseFloat(getComputedStyle(ch).paddingLeft);
    near(c.width, H - 2 * B, `${F}px: the chevron fills its cell, H − 2B wide, a square inside the border`);
    near(c.height, H - 2 * B, `${F}px: and the box's height inside the border`);
    near(b.right - c.right, B, `${F}px: the cell meets the border`);
    near(b.right - (c.left + pad + (c.width - pad) / 2), H / 2, `${F}px: its glyph is centred in the square cell, exactly H / 2 from the end edge`);
    near(c.left - part.getBoundingClientRect().right, 0, `${F}px: the text ends where the chevron starts`);
    el.focus();
    await keys('ArrowDown');
    await settle(el);
    eq(isOpen(el), true, `${F}px: Down opens it`);
    const l = list.getBoundingClientRect(), first = list.querySelector('ui-option').getBoundingClientRect();
    near(l.top - b.bottom, M, `${F}px: the list sits M below the box`);
    near(l.left, b.left, `${F}px: at the box's start edge`);
    if (!(l.width >= b.width - 0.02)) throw new Error(`${F}px: the list is ${l.width} wide, narrower than the box's ${b.width}`);
    near(first.height, H, `${F}px: a row is H`);
    near(first.top - l.top, M, `${F}px: the first row sits M below the list's outer edge`);
    near(first.left - l.left, M, `${F}px: a row sits M in from the list's outer edge`);
    near(l.height, CITIES.length * H + 2 * M, `${F}px: the list is n·H + 2M`);
  }
});

await test('ui-combobox: typing filters to the options that contain the text anywhere, opens on them with the first active, and closes when nothing matches', async () => {
  const el = await mount(box());
  const log = changes(el);
  eq([isOpen(el), shown(el), el.open, textOf(el).getAttribute('aria-expanded'), textOf(el).getAttribute('aria-autocomplete'), textOf(el).getAttribute('role')], [false, CITIES, false, 'false', 'list', 'combobox'], 'at first: closed, every option shown');
  el.focus();
  await drive([{ type: 'b' }]);
  await settle(el);
  eq([el.value, isOpen(el), el.open, el.matches(':state(open)'), shown(el), active(el), descendant(el), textOf(el).getAttribute('aria-expanded')], ['b', true, true, true, ['Berlin', 'Bern', 'Brussels'], 'Berlin', 'Berlin', 'true'], 'b: open on the three that hold a b, ignoring case, the first active');
  await drive([{ type: 'er' }]);
  await settle(el);
  eq([shown(el), active(el)], [['Berlin', 'Bern'], 'Berlin'], 'ber');
  await drive([{ type: 'x' }]);
  await settle(el);
  eq([shown(el), isOpen(el), el.open], [[], false, false], 'berx: nothing matches, and the list closes');
  await keys('Backspace', 'Backspace', 'Backspace', 'Backspace');
  await settle(el);
  eq([el.value, shown(el), isOpen(el), active(el), descendant(el)], ['', CITIES, true, null, null], 'emptied by typing: every option shown, open, and none active');
  await drive([{ type: 'RN' }]);
  await settle(el);
  eq([shown(el), active(el), descendant(el)], [['Bern'], 'Bern', 'Bern'], 'rn, in the middle of Bern and in capitals: Bern alone, active');
  await keys('Backspace', 'Backspace');
  await drive([{ type: 'hage' }]);
  await settle(el);
  eq([shown(el), active(el)], [['Copenhagen'], 'Copenhagen'], 'hage, inside Copenhagen');
  eq(log, [], 'typing fires no change before the commit');
});

await test('ui-combobox: Down and Up open on the first and last enabled option, move and wrap; aria-activedescendant names the active option; disabled options are skipped', async () => {
  const el = await mount(box('', ['Amsterdam', ['Berlin', ' disabled'], 'Bern', 'Brussels']));
  el.focus();
  eq([active(el), descendant(el)], [null, null], 'closed: nothing active');
  await keys('ArrowDown');
  eq([isOpen(el), active(el), descendant(el)], [true, 'Amsterdam', 'Amsterdam'], 'Down opens on the first');
  await keys('ArrowDown');
  eq([active(el), descendant(el)], ['Bern', 'Bern'], 'Down skips the disabled one');
  await keys('ArrowDown', 'ArrowDown');
  eq(active(el), 'Amsterdam', 'Down past the last wraps to the first');
  await keys('ArrowUp');
  eq(active(el), 'Brussels', 'Up from the first wraps to the last');
  await keys('Alt+ArrowUp');
  eq([isOpen(el), active(el), descendant(el)], [false, null, null], 'Alt+Up closes, and no option is active');
  await keys('ArrowUp');
  eq([isOpen(el), active(el)], [true, 'Brussels'], 'Up opens on the last');
  await keys('Alt+ArrowUp', 'Alt+ArrowDown');
  eq([isOpen(el), active(el), descendant(el)], [true, null, null], 'Alt+Down opens with nothing active');
  await keys('ArrowDown', 'Home');
  eq([isOpen(el), active(el), descendant(el)], [true, null, null], 'Home moves the caret and leaves no option active');
});

await test('ui-combobox: every move scrolls the list, never the page, to show the active option', async () => {
  const twelve = 'abcdefghijkl'.split('').map((c) => `${c.toUpperCase()}${c}`);
  const el = await mount(box('', twelve));
  const list = listOf(el);
  el.focus();
  const page = document.scrollingElement.scrollTop;
  await keys('ArrowUp');
  await settle(el);
  const l = list.getBoundingClientRect(), row = list.querySelector('ui-option:state(active)').getBoundingClientRect();
  eq([active(el), list.scrollTop > 0, row.bottom <= l.bottom + 0.5, document.scrollingElement.scrollTop], ['Ll', true, true, page], 'Up opens on the last, scrolled into view');
  await keys('ArrowDown');
  const row2 = list.querySelector('ui-option:state(active)').getBoundingClientRect();
  eq([active(el), list.scrollTop, row2.top >= list.getBoundingClientRect().top - 0.5], ['Aa', 0, true], 'Down wraps to the first, scrolled back to the top');
});

await test('ui-combobox: Enter chooses the active option, writing its value, and closes; typing then Enter chooses the first match; with none active it only closes the list, and on a closed list Enter submits as in ui-input', async () => {
  const f = await form(`<ui-combobox name="c" aria-label="City"><div data-part="list"><ui-option>Amsterdam</ui-option><ui-option value="be">Berlin</ui-option><ui-option value="">None</ui-option></div></ui-combobox>`);
  const el = f.firstElementChild, log = changes(el), submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('c')); });
  el.focus();
  await keys('ArrowDown', 'ArrowDown');
  eq([el.value, isOpen(el), active(el), submits], ['', true, 'Berlin', []], 'before Enter: open, Berlin active');
  await keys('Enter');
  await settle(el);
  eq([el.value, textOf(el).textContent, isOpen(el), log, submits, new FormData(f).get('c'), el.querySelector('ui-option[value="be"]').matches(':state(selected)')], ['be', 'be', false, ['be'], [], 'be', true], 'Enter: the option\'s value is the text, closed, one change, no submit');
  // An option whose value is '' clears the text, as in ui-select it chooses ''.
  el.value = '';
  await settle(el);
  await keys('ArrowUp');
  eq(active(el), 'None', 'Up: the option with an empty value');
  el.value = 'x';
  await settle(el);
  eq(isOpen(el), false, 'a write that filters every option out closes the list');
  el.value = '';
  await settle(el);
  await keys('ArrowUp', 'Enter');
  eq([el.value, isOpen(el), el.querySelector('ui-option[value=""]').matches(':state(selected)')], ['', false, true], 'the empty value: the text is empty and that option reads selected');
  const before = log.length;
  await keys('Alt+ArrowDown');
  eq([isOpen(el), active(el)], [true, null], 'Alt+Down: open with nothing active');
  await keys('Enter');
  await wait(20);
  eq([isOpen(el), submits, log.length - before, el.value], [false, [], 0, ''], 'open with nothing active: Enter only closes the list, no change and no submit');
  await keys('Enter');
  await wait(20);
  eq(submits, [''], 'closed: Enter submits');
  await drive([{ type: 'erl' }]);
  await settle(el);
  eq([isOpen(el), active(el)], [true, 'Berlin'], 'typing erl: Berlin, the first match, active');
  await keys('Enter');
  await wait(20);
  await settle(el);
  eq([el.value, isOpen(el), submits.length, log.at(-1)], ['be', false, 1, 'be'], 'Enter chooses the first match: its value, one change, no submit');
});

await test('ui-combobox: a held Enter on an open list with none active closes it once and submits nothing until it is released', async () => {
  const f = await form(`<ui-combobox name="c" aria-label="City"><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  const el = f.firstElementChild, submits = [], downs = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('c')); });
  textOf(el).addEventListener('keydown', (e) => { if (e.key === 'Enter') downs.push(e.repeat); }, { capture: true });
  el.focus();
  await keys('Alt+ArrowDown');
  eq([isOpen(el), active(el), submits], [true, null, []], 'before: open, none active');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  await settle(el);
  eq([downs, isOpen(el), submits], [[false, true, true], false, []], 'three keydowns, two of them repeats: the list closed and nothing submitted');
  await keys('Enter');
  await wait(50);
  eq(submits, [''], 'the next Enter, the list closed: it submits');
});

await test('ui-combobox: a click on an option chooses it and keeps the focus in the text; a press in the box opens the list', async () => {
  const el = await mount(box());
  const log = changes(el);
  eq([isOpen(el), document.activeElement === textOf(el)], [false, false], 'at first');
  await drive([{ click: mid(el) }]);
  await settle(el);
  eq([isOpen(el), document.activeElement === textOf(el), active(el)], [true, true, null], 'a press in the box focuses the text and opens the list');
  await drive([{ click: mid([...el.querySelectorAll('ui-option')][3]) }]);
  await settle(el);
  eq([el.value, isOpen(el), document.activeElement === textOf(el), log], ['Brussels', false, true, ['Brussels']], 'a click on Brussels chooses it, the focus stays');
  // A press outside closes it.
  await keys('Backspace');
  await settle(el);
  eq(isOpen(el), true, 'Backspace: open again');
  await drive([{ click: [2, 600] }]);
  await settle(el);
  eq(isOpen(el), false, 'a press outside closes it');
  el.insertAdjacentHTML('afterend', '<span tabindex="0" id="cb-after"></span>');
  el.focus();
  await keys('ArrowDown');
  eq(isOpen(el), true, 'Down: open');
  await keys('Tab');
  await settle(el);
  eq([isOpen(el), document.activeElement?.id], [false, 'cb-after'], 'Tab: focus moves on and the list closes');
});

await test('ui-combobox: Escape closes an open list and keeps the text; on a closed list it does nothing, and inside an open ui-popover the popover takes it', async () => {
  const root = await mount(`<div><ui-button id="cb-t">Open</ui-button><ui-popover for="cb-t" aria-label="Pick">${box(' value="B"')}</ui-popover></div>`);
  const pop = root.querySelector('ui-popover'), el = root.querySelector('ui-combobox');
  pop.open = true;
  await settle(pop);
  el.focus();
  await keys('ArrowDown');
  await settle(el);
  eq([pop.open, isOpen(el), el.value], [true, true, 'B'], 'before: the popover and the list open');
  await keys('Escape');
  await settle(el);
  eq([pop.open, pop.matches(':popover-open'), isOpen(el), el.value], [true, true, false, 'B'], 'the first Escape closes the list only and keeps the text');
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => seen.push(e.detail.value));
  await keys('Escape');
  await settle(pop);
  await settle(el);
  eq([pop.matches(':popover-open'), el.value, textOf(el).textContent, isOpen(el), seen], [false, 'B', 'B', false, []], 'the second, on the closed list: the text stays, nothing is proposed, and the popover takes it');
  // Alone, an Escape on a closed list with text is not prevented: the page sees it as it was.
  const lone = await mount(box(' value="Bern"'));
  const prevented = [];
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') prevented.push(e.defaultPrevented); }, { signal: AbortSignal.timeout(5000) });
  lone.focus();
  await keys('Escape');
  await settle(lone);
  eq([lone.value, isOpen(lone), prevented], ['Bern', false, [false]], 'closed, alone: the text stays and the Escape is not prevented');
});

await test('ui-combobox: form value, required, validity and reset', async () => {
  const f = await form(`<ui-combobox name="c" aria-label="City" required value="Bern"><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  const el = f.firstElementChild, submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('c')); });
  eq([new FormData(f).get('c'), el.checkValidity(), shown(el)], ['Bern', true, ['Bern']], 'the value attribute: submitted, valid, and the filter starts there');
  el.focus();
  await keys('Backspace', 'Backspace', 'Backspace', 'Backspace');
  await settle(el);
  eq([el.value, new FormData(f).get('c'), el.checkValidity(), el.validity.valueMissing], ['', '', false, true], 'cleared: required and missing');
  await drive([{ type: 'Ams' }]);
  await keys('ArrowDown', 'Enter');
  await wait(20);
  eq([el.value, new FormData(f).get('c'), el.checkValidity(), submits], ['Amsterdam', 'Amsterdam', true, []], 'chosen, and the Enter that chose submitted nothing');
  f.reset();
  await settle(el);
  eq([el.value, textOf(el).textContent, new FormData(f).get('c'), shown(el)], ['Bern', 'Bern', 'Bern', ['Bern']], 'reset: back to the value attribute');
});

await test('ui-combobox: a composition does not filter or open until it ends, whichever of compositionend and its last input comes first', async () => {
  for (const late of [false, true]) {
    const el = await mount(box());
    const part = textOf(el);
    el.focus();
    eq([isOpen(el), shown(el)], [false, CITIES], `${late ? 'late' : 'early'}: at first`);
    part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    part.textContent = 'Br';
    part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'Br', isComposing: true }));
    await settle(el);
    eq([el.value, isOpen(el), shown(el)], ['Br', false, CITIES], `${late ? 'late' : 'early'}: mid-composition the value follows, the filter and the list do not`);
    // Keys while composing are the composition's.
    part.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true, isComposing: true }));
    await settle(el);
    eq(isOpen(el), false, `${late ? 'late' : 'early'}: Down while composing opens nothing`);
    if (late) { part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'Br' })); }
    else part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await settle(el);
    eq([el.value, isOpen(el), shown(el)], ['Br', true, ['Brussels']], `${late ? 'late' : 'early'}: at compositionend it filters and opens`);
  }
});

await test('ui-combobox: a refused beforechange leaves the text, and a refused choice leaves the list closed', async () => {
  const el = await mount(box(' value="Be"'));
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => { seen.push([e.detail.value, e.detail.reason]); e.preventDefault(); });
  const log = changes(el);
  el.focus();
  await keys('ArrowDown', 'Enter');
  await settle(el);
  eq([seen, el.value, textOf(el).textContent, isOpen(el), log], [[['Berlin', 'item-press']], 'Be', 'Be', false, []], 'a refused choice');
  await drive([{ type: 'x' }]);
  await settle(el);
  eq([seen.at(-1), el.value, textOf(el).textContent, isOpen(el)], [['Bex', 'input-change'], 'Be', 'Be', false], 'a refused edit: the text is put back and the list stays closed');
  const n = seen.length;
  await keys('Escape');
  await settle(el);
  eq([seen.length, el.value], [n, 'Be'], 'Escape on the closed list proposes nothing');
});

await test('ui-combobox: options added, hidden and removed after connect; an option the author hid is never shown, active or listed', async () => {
  const el = await mount(box('', ['Amsterdam', ['Berlin', ' hidden'], 'Bern']));
  const list = listOf(el);
  el.focus();
  await keys('ArrowDown', 'ArrowDown');
  eq([shown(el), active(el), el.items().map((i) => i.label)], [['Amsterdam', 'Bern'], 'Bern', ['Amsterdam', 'Bern']], 'the author\'s hidden Berlin is skipped and not listed');
  list.insertAdjacentHTML('beforeend', '<ui-option>Bonn</ui-option><div role="group" hidden><ui-option>Basel</ui-option></div>');
  await settle(el);
  await keys('ArrowDown');
  eq([shown(el), active(el)], [['Amsterdam', 'Bern', 'Bonn'], 'Bonn'], 'an option added after connect is reached; one in a hidden group is not');
  await drive([{ type: 'b' }]);
  await settle(el);
  eq([shown(el), list.querySelector('ui-option[hidden]:not(:nth-child(2))')?.textContent], [['Bern', 'Bonn'], 'Amsterdam'], 'typing b hides Amsterdam');
  await keys('Backspace');
  await settle(el);
  eq([shown(el), [...list.querySelectorAll('ui-option')][1].hidden], [['Amsterdam', 'Bern', 'Bonn'], true], 'emptied: the filter shows its own again, and the author\'s Berlin stays hidden');
  await keys('ArrowUp');
  eq(active(el), 'Bonn', 'Up: Bonn active');
  [...list.querySelectorAll(':scope > ui-option')].at(-1).remove();
  await settle(el);
  eq([active(el), descendant(el), shown(el)], [null, null, ['Amsterdam', 'Bern']], 'the active option removed: dropped');
});

await test('ui-combobox: disabled, it never opens and takes no edit; readonly, it never opens; [hidden] hides it', async () => {
  const el = await mount(box(' disabled value="B"'));
  textOf(el).focus();
  await keys('ArrowDown', 'Alt+ArrowDown', 'Escape');
  await drive([{ click: mid(el) }]);
  await settle(el);
  eq([isOpen(el), el.value, el.open = true, isOpen(el)], [false, 'B', true, false], 'disabled: no key, press or write opens it, and Escape clears nothing');
  el.disabled = false;
  await settle(el);
  el.focus();
  await keys('ArrowDown');
  eq(isOpen(el), true, 'enabled again: Down opens it');
  el.disabled = true;
  await settle(el);
  eq(isOpen(el), false, 'disabled while open: it closes');
  // Readonly: the opposite first, the same box editable, opens by each way; then readonly, none opens it.
  const r = await mount(box(' value="B"'));
  const rlog = changes(r), chev = r.querySelector(':scope > [data-part="chevron"]');
  r.focus();
  await keys('ArrowDown');
  eq(isOpen(r), true, 'editable: Down opens it');
  r.readonly = true;
  await settle(r);
  eq([isOpen(r), r.open], [false, false], 'readonly while open: it closes');
  await wait(20);
  // Not even for a moment: a list shown and hidden again would fire toggle events.
  const toggles = [];
  listOf(r).addEventListener('toggle', (e) => toggles.push(e.newState));
  r.focus();
  await keys('ArrowDown');
  await keys('ArrowUp');
  await keys('Alt+ArrowDown');
  await settle(r);
  eq([isOpen(r), active(r)], [false, null], 'readonly: Down, Up and Alt+Down open nothing');
  await drive([{ click: mid(textOf(r)) }]);
  await settle(r);
  eq(isOpen(r), false, 'readonly: a press in the box opens nothing');
  await drive([{ click: mid(chev) }]);
  await settle(r);
  eq([isOpen(r), document.activeElement === textOf(r)], [false, true], 'readonly: a press on the chevron opens nothing, and the focus stays in the text');
  r.open = true;
  await settle(r);
  eq([r.open, isOpen(r)], [false, false], 'readonly: open = true opens nothing');
  await wait(20);
  eq(toggles, [], 'readonly: the list was never shown, not even for a moment');
  await keys('Escape');
  await drive([{ type: 'x' }]);
  await settle(r);
  eq([r.value, isOpen(r), rlog], ['B', false, []], 'readonly: Escape clears nothing, and typing edits nothing');
  r.readonly = false;
  await settle(r);
  r.focus();
  await keys('ArrowDown');
  eq(isOpen(r), true, 'editable again: Down opens it');
  const h = await mount(`<div>${box(' hidden')}</div>`);
  eq(h.firstElementChild.getBoundingClientRect().height, 0, '[hidden] draws nothing');
});

await test('ui-combobox: open follows the live list: hidden by the page, removed from the document, and the open property', async () => {
  const el = await mount(box());
  el.focus();
  eq([el.open, isOpen(el)], [false, false], 'at first');
  el.open = true;
  await settle(el);
  eq([el.open, isOpen(el), active(el)], [true, true, null], 'open = true opens it');
  listOf(el).hidePopover();
  await settle(el);
  eq([el.open, el.matches(':state(open)'), textOf(el).getAttribute('aria-expanded')], [false, false, 'false'], 'the page hid the list: closed');
  await keys('ArrowDown');
  eq(isOpen(el), true, 'one Down opens it again');
  const parent = el.parentElement;
  el.remove();
  eq([el.open, listOf(el).matches(':popover-open')], [false, false], 'removed while open: closed');
  parent.append(el);
  await settle(el);
  eq([el.open, isOpen(el)], [false, false], 'appended again: still closed');
  el.focus();
  await keys('ArrowDown');
  eq([isOpen(el), active(el)], [true, 'Amsterdam'], 'and it opens');
});

await test('ui-combobox: the box draws the focus ring, the text part none; the list and its name', async () => {
  const f = await mount(`<div><ui-field label="Town">${box().replace(' aria-label="City"', '')}</ui-field></div>`);
  const el = f.querySelector('ui-combobox'), part = textOf(el), list = listOf(el);
  await settle(el);
  eq(getComputedStyle(el).outlineStyle, 'none', 'unfocused: no ring');
  await drive([{ click: mid(el) }]);
  await settle(el);
  eq([getComputedStyle(el).outlineStyle !== 'none', getComputedStyle(part).outlineStyle], [true, 'none'], 'focused: the box draws the ring, the part none');
  const by = part.getAttribute('aria-labelledby');
  eq([list.getAttribute('role'), part.getAttribute('aria-controls') === list.id && list.id !== '', !!by && list.getAttribute('aria-labelledby') === by, document.getElementById(by)?.textContent], ['listbox', true, true, 'Town'], 'the list is a listbox the part controls, named by the field\'s label');
  const chev = el.querySelector(':scope > [data-part="chevron"]');
  eq([chev.getAttribute('role'), chev.getAttribute('aria-labelledby') === by, chev.getAttribute('aria-controls') === list.id], ['button', true, true], 'the chevron is a button named by the field\'s label, controlling the list');
});

await test('ui-combobox: the chevron is the APG\'s open button: out of the tab order, named as the box, it opens and closes the list and keeps the focus in the text', async () => {
  const root = await mount(`<div><span tabindex="0" id="cv-before"></span>${box()}<span tabindex="0" id="cv-after"></span></div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el), chev = el.querySelector(':scope > [data-part="chevron"]');
  await settle(el);
  eq([chev.getAttribute('role'), chev.getAttribute('tabindex'), chev.getAttribute('aria-label'), chev.getAttribute('aria-controls') === list.id, chev.getAttribute('aria-expanded'), chev.hasAttribute('data-created'), !!chev.querySelector('svg path')],
    ['button', '-1', 'City', true, 'false', true, true], 'a created button out of the tab order, named City, controlling the list, collapsed, drawing the glyph');
  el.setAttribute('aria-label', 'Town');
  await settle(el);
  await wait(10);
  eq(chev.getAttribute('aria-label'), 'Town', 'renamed with the box');
  root.querySelector('#cv-before').focus();
  await keys('Tab');
  eq(document.activeElement === textOf(el), true, 'Tab: to the text');
  await keys('Tab');
  eq(document.activeElement?.id, 'cv-after', 'the next Tab passes the chevron by');
  eq([isOpen(el), active(el)], [false, null], 'closed');
  await drive([{ click: mid(chev) }]);
  await settle(el);
  eq([isOpen(el), active(el), document.activeElement === textOf(el), chev.getAttribute('aria-expanded'), textOf(el).getAttribute('aria-expanded')], [true, null, true, 'true', 'true'], 'a press on the chevron opens the list, none active, with the focus in the text');
  await drive([{ click: mid(chev) }]);
  await settle(el);
  eq([isOpen(el), document.activeElement === textOf(el), chev.getAttribute('aria-expanded')], [false, true, 'false'], 'a second press closes it, and it stays closed');
  el.disabled = true;
  await settle(el);
  await drive([{ click: mid(chev) }]);
  await settle(el);
  eq(isOpen(el), false, 'disabled: the chevron opens nothing');
});

await test('ui-combobox: a held Enter chooses once and submits nothing; the next Enter on the closed list submits; focus leaving ends the hold', async () => {
  const f = await form(`<ui-combobox name="c" aria-label="City"><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  const el = f.firstElementChild, log = changes(el), submits = [], downs = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('c')); });
  textOf(el).addEventListener('keydown', (e) => { if (e.key === 'Enter') downs.push(e.repeat); }, { capture: true });
  el.focus();
  await keys('ArrowDown');
  eq([isOpen(el), active(el), submits], [true, 'Amsterdam', []], 'before: open, Amsterdam active');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  await settle(el);
  eq([downs, el.value, isOpen(el), log, submits], [[false, true], 'Amsterdam', false, ['Amsterdam'], []], 'two keydowns, the second a repeat: chosen once, closed, no submit');
  await keys('Enter');
  await wait(50);
  eq(submits, ['Amsterdam'], 'one Enter after the release, the list closed: it submits');
  // A hold that never sees its keyup (focus left): the next Enter is not swallowed.
  const g = await form(`<ui-combobox name="c" aria-label="City"><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  const e2 = g.firstElementChild, again = [];
  g.addEventListener('submit', (e) => { e.preventDefault(); again.push(new FormData(g).get('c')); });
  e2.focus();
  await keys('ArrowDown');
  await drive([{ keydown: 'Enter' }]);
  textOf(e2).blur();
  await drive([{ keyup: 'Enter' }]);
  await settle(e2);
  e2.focus();
  await keys('Enter');
  await wait(50);
  eq([e2.value, again], ['Amsterdam', ['Amsterdam']], 'after a blur: the next Enter submits');
});

await test('ui-combobox: a click on a disabled option chooses nothing and leaves the list open', async () => {
  const el = await mount(box(' name="c"', ['Amsterdam', ['Berlin', ' disabled'], 'Bern']));
  const log = changes(el);
  el.focus();
  await keys('ArrowDown');
  const off = el.querySelector('ui-option[disabled]');
  off.click();
  await settle(el);
  eq([el.value, isOpen(el), log], ['', true, []], 'a click on the disabled Berlin: no text, still open, no change');
  el.querySelector('ui-option:not([disabled])').click();
  await settle(el);
  eq([el.value, isOpen(el), log], ['Amsterdam', false, ['Amsterdam']], 'the same click on an enabled one chooses it');
});

await test('ui-combobox: the filter reads an option\'s value as well as its text, and ignores the spaces around the typed text', async () => {
  const el = await mount(box('', [['Alpha', ' value="zz"'], 'Berlin', 'Bern']));
  el.focus();
  await drive([{ type: 'zz' }]);
  await settle(el);
  eq([shown(el), isOpen(el)], [['Alpha'], true], 'zz matches the value of Alpha, not its text');
  await keys('Backspace', 'Backspace');
  await drive([{ type: '  be ' }]);
  await settle(el);
  eq([el.value, shown(el)], ['  be ', ['Berlin', 'Bern']], 'spaces around the text are ignored by the filter');
});

await test('ui-combobox: a name the author wrote on the list stays; one the element gave follows the box\'s', async () => {
  const el = await mount(`<ui-combobox aria-label="City"><div data-part="list" aria-label="Cities"><ui-option>Amsterdam</ui-option></div></ui-combobox>`);
  const list = listOf(el);
  el.focus();
  await keys('ArrowDown');
  await settle(el);
  eq(list.getAttribute('aria-label'), 'Cities', 'the author\'s name stays on the opened list');
  el.setAttribute('aria-label', 'Town');
  await settle(el);
  await wait(10);
  eq([textOf(el).getAttribute('aria-label'), list.getAttribute('aria-label')], ['Town', 'Cities'], 'and when the box is renamed');
  const own = await mount(box());
  own.setAttribute('aria-label', 'Town');
  await settle(own);
  await wait(10);
  eq(listOf(own).getAttribute('aria-label'), 'Town', 'with no name of its own, the list follows the box\'s');
});

await test('ui-combobox: a pointer over a row moves nothing', async () => {
  const el = await mount(box());
  el.focus();
  await keys('Alt+ArrowDown');
  eq([isOpen(el), active(el)], [true, null], 'open with nothing active');
  const rows = [...el.querySelectorAll('ui-option')];
  await drive([{ move: [1, 1] }, { move: mid(rows[2]) }, { move: mid(rows[3]) }]);
  await wait(30);
  eq([active(el), descendant(el)], [null, null], 'a mouse over Bern and Brussels: none active');
  await keys('ArrowDown');
  await drive([{ move: [1, 1] }, { move: mid(rows[3]) }]);
  await wait(30);
  eq(active(el), 'Amsterdam', 'with one active, the pointer leaves it');
});

await test('ui-combobox: each move scrolls the list by the least amount: a row below comes to the bottom edge, one above to the top, one in view moves nothing; the page stays', async () => {
  const twelve = 'abcdefghijkl'.split('').map((c) => `${c.toUpperCase()}${c}`);
  const root = await mount(`<div style="padding-top: 40px">${box('', twelve)}<div style="height: 3000px"></div></div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el);
  el.focus();
  const page = document.scrollingElement.scrollTop;
  await keys('ArrowDown');
  await settle(el);
  const pad = parseFloat(getComputedStyle(list).paddingTop), edge = () => { const l = list.getBoundingClientRect(); return [l.top + list.clientTop + pad, l.top + list.clientTop + list.clientHeight - pad]; };
  const row = () => list.querySelector('ui-option:state(active)').getBoundingClientRect();
  eq([list.scrollTop, list.scrollHeight > list.clientHeight], [0, true], 'opened on the first: not scrolled, and the list scrolls');
  for (let i = 0; i < 7; i++) await keys('ArrowDown');
  eq([active(el), list.scrollTop], ['Hh', 0], 'the eighth row is inside: nothing moves');
  await keys('ArrowDown');
  near(row().bottom, edge()[1], 'the ninth row comes to the bottom edge, one pad clear');
  const h = row().height, at = list.scrollTop;
  await keys('ArrowDown');
  near(list.scrollTop - at, h, 'the next row scrolls by one row');
  await keys('ArrowUp', 'ArrowUp');
  near(list.scrollTop, at + h, 'two rows up, both in view: no scroll');
  for (let i = 0; i < 6; i++) await keys('ArrowUp');
  near(row().top, edge()[0], 'a row above comes to the top edge, one pad clear');
  eq(document.scrollingElement.scrollTop, page, 'the page did not scroll');
});

await test('ui-combobox: geometry at 10, 14 and 22px: the list is capped at eight rows, 8H + 2M, and scrolls', async () => {
  const twelve = 'abcdefghijkl'.split('').map((c) => `${c.toUpperCase()}${c}`);
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em">${box('', twelve)}</div>`);
    const el = root.firstElementChild, list = listOf(el);
    el.focus();
    await keys('Alt+ArrowDown');
    await settle(el);
    near(list.getBoundingClientRect().height, 8 * H + 2 * M, `${F}px: eight rows and the padding`);
    eq(list.scrollHeight > list.clientHeight, true, `${F}px: the rest scrolls`);
  }
});

await test('ui-combobox: a box at the bottom of the viewport opens the list above it, one margin clear', async () => {
  const F = 14, H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
  const root = await mount(`<div class="scope" style="font-size:${F}px; position: fixed; left: 20px; bottom: 0; width: 20em">${box('', CITIES)}</div>`);
  const el = root.firstElementChild, list = listOf(el);
  el.focus();
  await keys('ArrowDown');
  await settle(el);
  const b = el.getBoundingClientRect(), l = list.getBoundingClientRect();
  near(b.top - l.bottom, M, 'the list ends one margin above the box');
  near(l.height, CITIES.length * H + 2 * M, 'at its own height');
  near(l.left, b.left, 'at the box\'s start edge');
});

await test('ui-combobox: [hidden] on a part hides it, though the combobox sets its display', async () => {
  const el = await mount(box());
  const part = textOf(el);
  part.hidden = true;
  eq(part.getBoundingClientRect().width, 0, 'a hidden text part draws nothing');
  part.hidden = false;
  // A child that sets its own display beats the UA's [hidden]; the combobox's rule keeps it hidden.
  el.insertAdjacentHTML('afterbegin', '<span id="cb-extra" style="display: block; width: 10px; height: 10px">x</span>');
  const extra = el.querySelector('#cb-extra');
  eq(extra.getBoundingClientRect().width, 10, 'a child with its own display is drawn');
  extra.hidden = true;
  eq(extra.getBoundingClientRect().width, 0, 'hidden, it is not drawn, whatever display it sets');
  const list = listOf(el);
  el.focus();
  await keys('ArrowDown');
  await settle(el);
  eq(list.getBoundingClientRect().height > 0, true, 'open: the list is drawn');
  list.hidden = true;
  eq(list.getBoundingClientRect().height, 0, 'the author hid the open list: it draws nothing');
});

await test('ui-combobox: an edit that reaches an unfocused box fills it and does not open the list', async () => {
  const el = await mount(box());
  const part = textOf(el);
  eq(document.activeElement === part, false, 'not focused');
  part.textContent = 'B';
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'B' }));
  await settle(el);
  eq([el.value, shown(el), isOpen(el)], ['B', ['Berlin', 'Bern', 'Brussels'], false], 'the text and the filter follow; the list stays closed');
});

await test('ui-combobox: a click on a ui-field\'s label focuses the box and opens the list', async () => {
  const root = await mount(`<div><ui-field label="Town">${box().replace(' aria-label="City"', '')}</ui-field></div>`);
  const el = root.querySelector('ui-combobox'), label = root.querySelector('ui-field > [data-part="label"]');
  eq([isOpen(el), document.activeElement === textOf(el)], [false, false], 'at first');
  await drive([{ click: mid(label) }]);
  await settle(el);
  eq([document.activeElement === textOf(el), isOpen(el)], [true, true], 'the box has the focus and the list is open');
});

for (const f of [10, 14, 22]) {
  await test(`ui-combobox: the list's width at ${f}px: at least the box's, else its widest option at the open rounded up to a whole number of control heights, at most the widest step, where an option is cut with an ellipsis`, async () => {
    const long = 'Amsterdam, Rotterdam, The Hague and every town of the Randstad between them, in one long row';
    const root = await mount(`<div class="scope" id="w" style="font-size:${f}px;margin:40px">${box(' id="n" style="width:4em"', ['Amsterdam', 'Berlin and Brandenburg'])}${box(' id="wd" style="width:30em"', ['A', 'B'])}${box(' id="l" style="width:4em"', [long, 'Bern'])}</div>`);
    const len = (v) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${v}`; root.append(i); const x = i.getBoundingClientRect().width; i.remove(); return x; };
    const step = len('var(--popup-step)'), cap = Math.min(len('var(--popup-cap)'), window.innerWidth);
    const content = (el) => parseFloat(listOf(el).style.getPropertyValue('--popup-content'));
    for (const id of ['n', 'wd', 'l']) {
      const el = document.getElementById(id);
      eq(isOpen(el), false, `${id}: closed first`);
      textOf(el).focus();
      await drive([{ press: 'ArrowDown' }]);
      await el.settled;
      eq(isOpen(el), true, `${id}: open`);
      const w = listOf(el).getBoundingClientRect().width, bw = el.getBoundingClientRect().width;
      const want = id === 'wd' ? bw : id === 'l' ? cap : Math.ceil(content(el) / step - 0.001) * step;
      if (id === 'n') eq([content(el) > bw, Math.abs(w / step - Math.round(w / step)) < 0.001], [true, true], `wider than its box, in whole steps (${w / step})`);
      if (id === 'wd') eq(content(el) < bw, true, 'its options are narrower than its box');
      if (Math.abs(w - want) > 0.02) throw new Error(`${id}: the list is ${w} wide, expected ${want}`);
      if (id === 'l') { const o = el.querySelector('ui-option'), st = getComputedStyle(o); eq([o.scrollWidth > o.clientWidth, st.textOverflow, o.textContent], [true, 'ellipsis', long], 'the long option is cut with an ellipsis, its text whole'); }
      await drive([{ press: 'Escape' }]);
      await el.settled;
    }
  });
}

// L-044: right to left, the list mirrors ltr's placement, by one anchor() inset per axis (under rtl Firefox put the list's area left of the box, past the viewport).
await test('ui-combobox: under dir=rtl the list is the mirror of ltr\'s: under the box from its right edge, flush with the viewport\'s left edge where it would run past it, flipped above near the bottom', async () => {
  await mirrored('the list', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-combobox id="c" aria-label="City" style="position:fixed;width:120px;${at}"><div data-part="list"><ui-option value="A">Amsterdam and Rotterdam</ui-option><ui-option value="B">Berlin</ui-option></div></ui-combobox></div>`,
    async () => { document.getElementById('c').open = true; return document.getElementById('c').querySelector('[data-part="list"]'); });
});

// L-069: embedded, the list is no popup: block-command lays it out in its dialog.
await test('ui-combobox: embedded (a property), the list has no popover and is drawn under the box while open; focus leaving and a press outside keep it; Escape and Alt+Up close it; a pointer moving over a row makes it active', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px; width: 30em">${box(' style="width: 20em"')}<button type="button" id="out">Out</button></div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el), part = textOf(el), drawnList = () => getComputedStyle(list).display !== 'none';
  el.embedded = true;
  await settle(el);
  eq([el.hasAttribute('embedded'), el.matches(':state(embedded)')], [false, true], 'a property, shown as a state, with no attribute');
  eq([list.hasAttribute('popover'), drawnList(), el.open], [false, false, false], 'no popover, not drawn while closed');
  part.focus();
  await keys('b');
  await settle(el);
  const b = el.getBoundingClientRect(), l = list.getBoundingClientRect();
  eq([el.open, drawnList(), list.matches(':popover-open'), active(el), descendant(el)], [true, true, false, 'Berlin', 'Berlin'], 'typing opens it, drawn in the page, the first match active');
  near(l.left, b.left + 1, 'under the box, inside its border at its start edge');
  near(l.width, b.width - 2, 'as wide as the box inside its border');
  eq(l.top >= b.bottom, true, 'under the box');
  await drive([{ move: mid([...el.querySelectorAll('ui-option')].find((o) => o.textContent === 'Brussels')) }]);
  await settle(el);
  eq(active(el), 'Brussels', 'a pointer moving over a row makes it active');
  root.querySelector('#out').focus();
  await settle(el);
  eq(el.open, true, 'focus leaving keeps it open');
  part.focus();
  await drive([{ down: [2, 2] }, { up: [2, 2] }]);
  await settle(el);
  eq(el.open, true, 'a press outside keeps it open');
  part.focus();
  await keys('Escape');
  await settle(el);
  eq([el.open, drawnList(), el.value], [false, false, 'b'], 'Escape closes it, the text kept');
  await keys('ArrowDown');
  await keys('Alt+ArrowUp');
  await settle(el);
  eq(el.open, false, 'Alt+Up closes it');
  await keys('Escape');
  eq(el.value, 'b', 'Escape on a closed list does nothing');
});

await test('ui-combobox: embedded set after the element upgraded takes off the popover it wrote; taken off, the list is a popup again; a leading icon fills the start cell, the text at H − B', async () => {
  const F = 14, H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, S = 2 * F - 8;
  const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em"><ui-combobox aria-label="City" style="width: 20em"><ui-icon name="magnifying-glass"></ui-icon><div data-part="list">${opts(CITIES)}</div></ui-combobox></div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el), part = textOf(el);
  await settle(el);
  eq(list.getAttribute('popover'), 'manual', 'a popup by default');
  el.embedded = true;
  await settle(el);
  eq(list.hasAttribute('popover'), false, 'embedded: the popover it wrote is gone');
  el.open = true;
  await settle(el);
  eq([el.open, list.matches(':popover-open'), getComputedStyle(list).display !== 'none'], [true, false, true], 'open, drawn, no popover');
  el.embedded = false;
  await settle(el);
  eq(list.getAttribute('popover'), 'manual', 'a popup again');
  el.open = false;
  el.open = true;
  await settle(el);
  eq(list.matches(':popover-open'), true, 'and it opens as one');
  el.open = false;
  const b = el.getBoundingClientRect(), i = el.querySelector('ui-icon').getBoundingClientRect();
  near(i.left - b.left, 1, 'the icon\'s cell starts inside the border');
  near(i.width, H - 2, 'H − 2B wide, a square inside the border');
  near(part.getBoundingClientRect().left - b.left, H - 1, 'the text starts at H − B');
});

await test('ui-combobox: an option\'s end part is not matched by the filter or listed as its label by items()', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px">${box('', [['<span data-part="label">Save</span><span data-part="end"><kbd class="kbd">Ctrl</kbd> <kbd class="kbd">S</kbd></span>', ''], 'Berlin'])}</div>`);
  const el = root.querySelector('ui-combobox');
  await settle(el);
  eq(el.items(), [{ value: 'Save', label: 'Save' }, { value: 'Berlin', label: 'Berlin' }], 'items() lists labels and values without the end part');
  textOf(el).focus();
  await keys('c', 't', 'r', 'l');
  await settle(el);
  eq([el.open, shown(el)], [false, []], 'the shortcut\'s text matches nothing');
});

await test('ui-combobox: an embedded list takes focus: its first enabled option is active, it carries the aria-activedescendant, Down, Up, Home and End move, Enter chooses, Escape closes and a letter goes to the text', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px">${box(' style="width: 20em"', ['Amsterdam', ['Berlin', ' disabled'], 'Bern', 'Brussels'])}</div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el), part = textOf(el), log = changes(el);
  el.embedded = true;
  await settle(el);
  eq(list.getAttribute('tabindex'), '-1', 'focusable by script');
  el.open = true;
  await settle(el);
  list.focus();
  await settle(el);
  eq([el.open, active(el), list.getAttribute('aria-activedescendant') === el.querySelector('ui-option').id, part.getAttribute('aria-activedescendant')], [true, 'Amsterdam', true, null], 'focus: open, the first active, named by the list');
  eq(getComputedStyle(list).outlineStyle, 'none', 'the focused list draws no outline: its active row shows focus (L-073; the browser drew its own around the whole list)');
  await keys('ArrowDown');
  eq(active(el), 'Bern', 'Down skips the disabled');
  await keys('End');
  eq(active(el), 'Brussels', 'End');
  await keys('ArrowDown');
  eq(active(el), 'Amsterdam', 'Down wraps');
  await keys('ArrowUp');
  eq(active(el), 'Brussels', 'Up wraps');
  await keys('Home');
  eq(active(el), 'Amsterdam', 'Home');
  await keys('Enter');
  await settle(el);
  eq([el.value, log, document.activeElement === part], ['Amsterdam', ['Amsterdam'], true], 'Enter chooses, focus back on the text');
  el.open = true;
  await settle(el);
  list.focus();
  await keys('Escape');
  await settle(el);
  eq([el.open, document.activeElement === part], [false, true], 'Escape closes, focus on the text');
  el.open = true;
  await settle(el);
  list.focus();
  await drive([{ type: 'x' }]);
  await settle(el);
  eq([document.activeElement === part, el.value], [true, 'Amsterdamx'], 'a letter goes to the text, at its end');
});

await test('ui-combobox: embedded, every option hidden by a script while the list has focus sends focus back to the text part, not to the body', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px; width: 30em">${box(' style="width: 20em"')}</div>`);
  const el = root.querySelector('ui-combobox'), list = listOf(el), part = textOf(el);
  el.embedded = true;
  await settle(el);
  part.focus();
  await keys('ArrowDown');
  await settle(el);
  list.focus();
  eq([el.open, document.activeElement === list], [true, true], 'open with the list focused');
  for (const o of el.querySelectorAll('ui-option')) o.hidden = true;
  await settle(el);
  await wait(30);
  eq([el.open, getComputedStyle(list).display, document.activeElement === part], [false, 'none', true], 'the list goes, focus is on the text part');
});

// ---- multiple (L-082): A2UI's ChoicePicker with multipleSelection and filterable ----
const chipsOf = (el) => [...el.querySelectorAll(':scope > [data-part="chips"] > [role="button"]')];
const chipValues = (el) => chipsOf(el).map((c) => c.getAttribute('data-value'));
const at = (el, label) => [...el.querySelectorAll('ui-option')].find((o) => o.textContent === label);

await test('ui-combobox: multiple, geometry at 10, 14 and 22px: one line is H with a chip S tall two margins in and the text one chip gap after it; each more line adds S and the row gap', async () => {
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8, H = 4 * F - 26, M = (H - S) / 2, E = 2 * M; // E: every line's ends, two margins (D112)
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 40em">${box(' multiple style="width: 20em"')}</div>`);
    const el = root.firstElementChild;
    near(el.getBoundingClientRect().height, H, `${F}px: with nothing chosen the box is H`);
    eq(el.querySelector(':scope > [data-part="chips"]')?.children.length ?? 0, 0, `${F}px: no chip`);
    el.focus();
    await keys('ArrowDown', 'Enter');
    await settle(el);
    const b = el.getBoundingClientRect(), [chip] = chipsOf(el), c = chip.getBoundingClientRect(), part = textOf(el);
    near(b.height, H, `${F}px: one chip: the box is still H`);
    near(c.height, S, `${F}px: a chip is S tall`);
    near(c.left - b.left, E, `${F}px: the chip sits two margins from the outer start edge`);
    near(c.top - b.top, M, `${F}px: and M from the top`);
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - c.right, M, `${F}px: the text starts the chip gap (M) after the chip; it has no padding`);
    near(b.right - el.querySelector(':scope > [data-part="chevron"]').getBoundingClientRect().right, E, `${F}px: the chevron, a slot box on its line, ends two margins from the end edge`);
    // Narrow: every option chosen wraps the chips onto lines.
    el.style.width = '9em';
    for (let i = 0; i < CITIES.length - 1; i++) await keys('ArrowDown', 'Enter');
    await settle(el);
    eq(el.values.length, CITIES.length, `${F}px: all five chosen`);
    const nb = el.getBoundingClientRect();
    const tops = [...new Set([...chipsOf(el), part].map((x) => Math.round((x === part ? x.getBoundingClientRect().top + (x.getBoundingClientRect().height - S) / 2 : x.getBoundingClientRect().top) * 100) / 100))].sort((a, z) => a - z);
    if (tops.length < 2) throw new Error(`${F}px: the chips did not wrap (${tops.length} line)`);
    tops.forEach((t, i) => near(t - nb.top, M + i * (S + M), `${F}px: line ${i + 1} starts M + ${i}(S + M) below the top`));
    near(nb.height, H + (tops.length - 1) * (S + M), `${F}px: ${tops.length} lines: the box is H + ${tops.length - 1}(S + M)`);
  }
});

// L-095: the chevron sits out of the wrapping flow, on the first line at the end edge; a leading icon first in the flow; the chips and the text
// wrap before the chevron. Fails on the CSS of L-093 (one chip at 14px, 154 to 173px wide, put the chevron alone on line two; five chips, on the last).
await test('ui-combobox: multiple, 0, 1, 2 or 5 chips, with or without a leading icon, ltr and rtl, at every width from its least: the chevron stays on the first line at the end, never on a line of its own, with nothing under it; the icon on the first line at the start; the box is H plus S + M a line; a hidden chevron leaves no room', async () => {
  const ORDER = ['Bern', 'Amsterdam', 'Berlin', 'Brussels', 'Copenhagen'];
  const hit = (a, z) => a.left < z.right - 0.02 && z.left < a.right - 0.02 && a.top < z.bottom - 0.02 && z.top < a.bottom - 0.02;
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8, H = 4 * F - 26, M = (H - S) / 2, E = 2 * M, step = S / 4;
    for (const dir of ['ltr', 'rtl']) for (const icon of [false, true]) {
      const root = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px; width: 60em"><ui-combobox aria-label="City" multiple>${icon ? '<ui-icon name="magnifying-glass"></ui-icon>' : ''}<div data-part="list">${opts(CITIES)}</div></ui-combobox></div>`);
      const el = root.firstElementChild, part = textOf(el), rtl = dir === 'rtl';
      const least = 2 * H + S;
      const fromStart = (r, b) => (rtl ? b.right - r.right : r.left - b.left), fromEnd = (r, b) => (rtl ? r.left - b.left : b.right - r.right);
      for (const n of [0, 1, 2, 5]) {
        el.values = ORDER.slice(0, n);
        await settle(el);
        eq(chipsOf(el).length, n, `${F}px ${dir}${icon ? ' icon' : ''}: ${n} chips`);
        for (let w = least; w <= 14 * F + 3 * H; w += step) {
          el.style.width = `${w}px`;
          const what = `${F}px ${dir}${icon ? ' icon' : ''}, ${n} chips, ${w}px`;
          const b = el.getBoundingClientRect(), ch = el.querySelector(':scope > [data-part="chevron"]').getBoundingClientRect(), t = part.getBoundingClientRect();
          near(ch.top + ch.height / 2 - b.top, H / 2, `${what}: the chevron is on the first line`);
          near(fromEnd(ch, b), E, `${what}: two margins from the end edge`);
          const flow = [...chipsOf(el).map((c) => c.getBoundingClientRect()), t];
          if (icon) {
            const i = el.querySelector(':scope > ui-icon').getBoundingClientRect();
            near(i.top + i.height / 2 - b.top, H / 2, `${what}: the icon is on the first line`);
            near(fromStart(i, b), E, `${what}: two margins from the start edge`);
            flow.push(i);
          }
          for (const r of flow) if (hit(r, ch)) throw new Error(`${what}: a chip, the icon or the text runs under the chevron`);
          const lines = new Set(flow.map((r) => Math.round((r.top + r.height / 2 - b.top - H / 2) / (S + M)))).size;
          if (n === 0) eq(lines, 1, `${what}: empty, one line`);
          near(b.height, H + (lines - 1) * (S + M), `${what}: ${lines} lines, the box is H + ${lines - 1}(S + M)`);
          // A line runs from two margins to two margins and a slot from the end edge; on the icon's line the icon and a chip gap come first.
          const line = w - E - (E + S), room = icon && n === 0 ? line - S - M : line;
          if (!(t.width >= Math.min(2 * H, room) - 0.02)) throw new Error(`${what}: the text is ${t.width} wide, under its least, min(2H, ${room})`);
        }
      }
      // A page that hides the chevron: no :state(affix-end), so the lines end two margins from the end edge, with no slot kept for it.
      el.values = [];
      el.style.width = `${10 * H}px`;
      el.querySelector(':scope > [data-part="chevron"]').hidden = true;
      await settle(el);
      await new Promise((r) => requestAnimationFrame(r));
      const b = el.getBoundingClientRect();
      near(fromEnd(part.getBoundingClientRect(), b), E, `${F}px ${dir}${icon ? ' icon' : ''}: the chevron hidden, the text ends two margins from the end edge`);
      el.remove();
    }
  }
});

await test('ui-combobox: multiple, a click toggles an option into the values and keeps the list open with the focus in the text; the text empties; chips follow; the form gets each value', async () => {
  const f = await form(box(' name="c" multiple', ['Amsterdam', 'Berlin', ['Bern', ' value="bn"'], 'Brussels', 'Copenhagen']));
  const el = f.firstElementChild, list = listOf(el), log = [];
  el.addEventListener('change', (e) => { if (e.target === el) log.push([...el.values]); });
  eq([list.getAttribute('aria-multiselectable'), el.values, [...new FormData(f).getAll('c')]], ['true', [], []], 'at first: multiselectable, nothing chosen, nothing submitted');
  el.focus();
  await drive([{ type: 'ber' }]);
  await settle(el);
  eq(shown(el), ['Berlin', 'Bern'], 'ber filters');
  await drive([{ click: mid(at(el, 'Bern')) }]);
  await settle(el);
  eq([el.values, el.value, isOpen(el), document.activeElement === textOf(el), shown(el), active(el), chipValues(el)], [['bn'], '', true, true, CITIES, 'Bern', ['bn']], 'Bern (value bn) chosen: the text empties, every option shows, still open, focus in the text, Bern active');
  eq(at(el, 'Bern').matches(':state(selected)'), true, 'Bern reads selected');
  await drive([{ click: mid(at(el, 'Amsterdam')) }]);
  await settle(el);
  eq([el.values, chipValues(el), [...new FormData(f).getAll('c')], active(el)], [['bn', 'Amsterdam'], ['bn', 'Amsterdam'], ['bn', 'Amsterdam'], 'Amsterdam'], 'in the order chosen; the form gets each value; the clicked option active');
  eq(chipsOf(el).map((c) => [c.getAttribute('aria-label'), c.textContent, c.tabIndex]), [['Remove Bern', 'Bern', -1], ['Remove Amsterdam', 'Amsterdam', -1]], 'each chip a button out of the tab order, named to remove');
  await drive([{ click: mid(at(el, 'Bern')) }]);
  await settle(el);
  eq([el.values, chipValues(el), at(el, 'Bern').matches(':state(selected)'), isOpen(el)], [['Amsterdam'], ['Amsterdam'], false, true], 'a second click toggles it out');
  eq(log, [['bn'], ['bn', 'Amsterdam'], ['Amsterdam']], 'one change per toggle');
  f.reset();
  await settle(el);
  eq([el.values, chipValues(el), [...new FormData(f).getAll('c')]], [[], [], []], 'a reset empties the values');
});

await test('ui-combobox: multiple, a press on a chip removes its value, keeps the focus in the text and opens nothing; disabled or readonly, it removes nothing', async () => {
  const el = await mount(box(' multiple'));
  el.values = ['Berlin', 'Copenhagen', 'Oslo'];
  await settle(el);
  eq([el.values, chipValues(el)], [['Berlin', 'Copenhagen'], ['Berlin', 'Copenhagen']], 'a written value no option has is not read');
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => seen.push([e.detail.key, [...e.detail.value], e.detail.reason]));
  el.focus();
  await drive([{ click: mid(chipsOf(el)[0]) }]);
  await settle(el);
  eq([el.values, chipValues(el), isOpen(el), document.activeElement === textOf(el), seen], [['Copenhagen'], ['Copenhagen'], false, true, [['values', ['Copenhagen'], 'press']]], 'Berlin removed by its chip; closed; focus in the text');
  el.setAttribute('readonly', '');
  await settle(el);
  await drive([{ click: mid(chipsOf(el)[0]) }]);
  await settle(el);
  eq(el.values, ['Copenhagen'], 'readonly: a chip press removes nothing');
  el.removeAttribute('readonly');
  el.setAttribute('disabled', '');
  await settle(el);
  eq(chipsOf(el)[0].closest('[inert]') !== null, true, 'disabled: the chips are inert');
  await drive([{ click: mid(chipsOf(el)[0]) }]);
  await settle(el);
  eq(el.values, ['Copenhagen'], 'disabled: a chip press removes nothing');
});

await test('ui-combobox: multiple, Enter toggles the active option and keeps the list open, a held Enter toggles once; Backspace on empty text removes the last chip, its repeats do not', async () => {
  const f = await form(box(' name="c" multiple'));
  const el = f.firstElementChild, submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push([...new FormData(f).getAll('c')]); });
  el.focus();
  const log = [];
  el.addEventListener('change', (e) => { if (e.target === el) log.push([...el.values]); });
  await keys('ArrowDown');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await wait(50);
  await settle(el);
  eq([el.values, isOpen(el), active(el), submits, log], [['Amsterdam'], true, 'Amsterdam', [], [['Amsterdam']]], 'a held Enter (a press and a repeat): Amsterdam toggled in once, still open, nothing submitted');
  await keys('ArrowDown', 'Enter', 'ArrowDown', 'Enter');
  await settle(el);
  eq(el.values, ['Amsterdam', 'Berlin', 'Bern'], 'three chosen');
  await drive([{ type: 'xy' }]);
  await settle(el);
  // Held Backspace: two keydowns delete the text, the repeats after it is empty remove no chip.
  await drive([{ keydown: 'Backspace' }, { keydown: 'Backspace' }, { keydown: 'Backspace' }, { keydown: 'Backspace' }, { keyup: 'Backspace' }]);
  await settle(el);
  eq([el.value, el.values], ['', ['Amsterdam', 'Berlin', 'Bern']], 'a held Backspace empties the text and stops there');
  await keys('Backspace');
  await settle(el);
  eq([el.values, chipValues(el), at(el, 'Bern').matches(':state(selected)')], [['Amsterdam', 'Berlin'], ['Amsterdam', 'Berlin'], false], 'a new Backspace on empty text removes the last chip');
  await keys('Escape', 'Enter');
  await wait(50);
  eq(submits, [['Amsterdam', 'Berlin']], 'Enter on the closed list submits, one entry per value');
});

await test('ui-combobox: multiple, required is none chosen; the filter keeps a chosen value; a refused toggle leaves the values and the text', async () => {
  const f = await form(box(' name="c" multiple required'));
  const el = f.firstElementChild;
  eq([el.validity.valueMissing, el.checkValidity()], [true, false], 'nothing chosen: missing');
  el.values = ['Bern'];
  await settle(el);
  eq(el.validity.valueMissing, false, 'one chosen: not missing');
  el.focus();
  await drive([{ type: 'cop' }]);
  await settle(el);
  eq([shown(el), el.values, chipValues(el), [...new FormData(f).getAll('c')]], [['Copenhagen'], ['Bern'], ['Bern'], ['Bern']], 'Bern filtered out stays chosen');
  el.addEventListener(BEFORECHANGE, (e) => e.preventDefault());
  await keys('Enter');
  await settle(el);
  eq([el.values, el.value, isOpen(el)], [['Bern'], 'cop', true], 'refused: the values and the text stay, the list open');
});

await test('ui-combobox: multiple, chips sit after a leading icon and before the text; single mode makes no chips part and no aria-multiselectable; multiple off hides the chips', async () => {
  const el = await mount(`<ui-combobox aria-label="City" multiple><ui-icon name="magnifying-glass"></ui-icon><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  el.values = ['Berlin'];
  await settle(el);
  eq([...el.children].map((c) => c.localName === 'ui-icon' ? 'icon' : c.getAttribute('data-part')), ['icon', 'list', 'chips', 'text', 'chevron'], 'icon, list, chips, text, chevron');
  const single = await mount(box());
  single.focus();
  await keys('ArrowDown', 'Enter');
  await settle(single);
  eq([single.querySelector(':scope > [data-part="chips"]'), listOf(single).hasAttribute('aria-multiselectable'), single.values], [null, false, []], 'single: no chips part, no aria-multiselectable, no values');
  const m = await mount(box(' multiple'));
  m.values = ['Bern'];
  await settle(m);
  m.multiple = false;
  await settle(m);
  eq([m.querySelector(':scope > [data-part="chips"] > [role="button"]')?.getClientRects().length ?? 0, listOf(m).hasAttribute('aria-multiselectable'), m.values], [0, false, []], 'multiple off: no chip is drawn, not multiselectable, values read []');
});

await test('ui-combobox: multiple, restore() takes the values the browser kept; :state(chosen) follows the values; embedded, Enter toggles and the drawn list stays open', async () => {
  const f = await form(box(' name="c" multiple'));
  const el = f.firstElementChild;
  eq(el.matches(':state(chosen)'), false, 'nothing chosen: not :state(chosen)');
  const kept = new FormData();
  kept.append('c', 'Bern');
  kept.append('c', 'Amsterdam');
  el.restore(kept);
  await settle(el);
  eq([el.values, chipValues(el), el.matches(':state(chosen)'), [...new FormData(f).getAll('c')]], [['Bern', 'Amsterdam'], ['Bern', 'Amsterdam'], true, ['Bern', 'Amsterdam']], 'restored from FormData, in its order');
  el.restore(null);
  await settle(el);
  eq([el.values, el.matches(':state(chosen)')], [[], false], 'restore(null) empties them');
  const e = await mount(`<div class="scope" style="font-size:14px; width: 30em">${box(' multiple style="width: 20em"')}</div>`);
  const em = e.querySelector('ui-combobox');
  em.embedded = true;
  await settle(em);
  em.focus();
  await keys('ArrowDown', 'Enter', 'ArrowDown', 'Enter');
  await settle(em);
  eq([em.values, em.open, getComputedStyle(listOf(em)).display !== 'none', listOf(em).hasAttribute('popover'), listOf(em).getAttribute('aria-multiselectable'), chipValues(em)], [['Amsterdam', 'Berlin'], true, true, false, 'true', ['Amsterdam', 'Berlin']], 'embedded: two toggled in, the drawn list open, no popover, multiselectable');
});

// L-117: the chevron's glyph is the small icon size (F), a square, centred in the chevron's box and on the box's first line, single and multiple, ltr and rtl. Fails on the md glyph.
await test('ui-combobox: the chevron at the small icon size, 10, 14 and 22px, single and multiple: the glyph is F square, centred in its box and on the first line', async () => {
  for (const F of [10, 14, 22]) for (const attrs of ['', ' multiple', ' multiple dir="rtl"']) {
    const H = 4 * F - 26;
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em">${box(attrs + ' style="width: 20em"')}</div>`);
    const el = root.firstElementChild;
    if (attrs.includes('multiple')) { el.values = ['Berlin', 'Bern']; await settle(el); }
    const ch = el.querySelector(':scope > [data-part="chevron"]'), c = ch.getBoundingClientRect(), g = ch.querySelector('svg').getBoundingClientRect(), b = el.getBoundingClientRect();
    near(g.width, F, `${F}px${attrs}: the glyph is the small icon wide`); near(g.height, F, `${F}px${attrs}: and as tall`);
    near(g.left + g.width / 2, c.left + c.width / 2, `${F}px${attrs}: centred in its box, across`); near(g.top + g.height / 2, c.top + c.height / 2, `${F}px${attrs}: centred in its box, down`);
    near(g.top + g.height / 2, b.top + H / 2, `${F}px${attrs}: centred on the first line`);
  }
});

// ---- locale (L-232, P6): the chip's name is a phrase ----
await test('ui-combobox: locale, a chip is named "Remove <label>" with no provider; under a fr table "Retirer <label>", live; an author\'s table for another language changes nothing', async () => {
  const none = await mount(box(' multiple'));
  none.values = ['Berlin'];
  await settle(none);
  eq(chipsOf(none).map((c) => c.getAttribute('aria-label')), ['Remove Berlin'], 'no provider: today\'s name');
  const host = await mount('<div lang="fr"></div>');
  const table = signal({ phrases: { fr: { removeChip: 'Retirer {label}' } } });
  provideLocale(host, table, new AbortController().signal);
  host.innerHTML = box(' multiple');
  const el = host.firstElementChild;
  await settle(el);
  el.values = ['Berlin', 'Bern'];
  await settle(el);
  eq(chipsOf(el).map((c) => c.getAttribute('aria-label')), ['Retirer Berlin', 'Retirer Bern'], 'fr: translated');
  eq(chipsOf(el).map((c) => c.textContent), ['Berlin', 'Bern'], 'the label itself is not touched');
  table.value = { phrases: { fr: { removeChip: 'Supprimer {label}' } } };
  await settle(el);
  eq(chipsOf(el).map((c) => c.getAttribute('aria-label')), ['Supprimer Berlin', 'Supprimer Bern'], 'a live change rewrites the names');
  table.value = { phrases: { de: { removeChip: 'Entfernen {label}' } } };
  await settle(el);
  eq(chipsOf(el).map((c) => c.getAttribute('aria-label')), ['Remove Berlin', 'Remove Bern'], 'a table for another language: the default');
});

const rest = (el) => textOf(el).getAttribute('data-completion');
await test('ui-combobox complete: the rest of the first option that starts with the text is drawn, not typed; it follows the keys and the text, and goes with the list', async () => {
  const root = await mount(`<div>${box(' complete name="c"', ['Bamberg', 'Amsterdam', ['Amiens', ' disabled'], 'Ambato', 'New York'])}${box('', ['Amsterdam'])}</div>`), [el, plain] = root.children;
  el.focus();
  await keys('a', 'm'); await settle(el);
  eq([el.value, active(el), descendant(el), rest(el), textOf(el).textContent], ['am', 'Amsterdam', 'Amsterdam', 'sterdam', 'am'], 'Amsterdam before Bamberg, which only contains it; the value is what was typed');
  const drawn = getComputedStyle(textOf(el), '::after');
  eq([drawn.content.includes('sterdam'), drawn.color === getComputedStyle(textOf(el)).color], [true, false], 'drawn, fainter than the text');
  await keys('ArrowDown'); await settle(el);
  eq([active(el), rest(el)], ['Ambato', 'bato'], 'Down, past the disabled one');
  await keys('ArrowDown'); await settle(el);
  eq([active(el), rest(el)], ['Bamberg', null], 'nothing for one that only contains it');
  await keys('b'); await settle(el);
  eq([active(el), rest(el)], ['Ambato', 'ato'], 'typed on');
  await keys('Backspace'); await settle(el);
  eq([el.value, active(el), rest(el)], ['am', 'Amsterdam', 'sterdam'], 'and back');
  await keys('Escape'); await settle(el);
  eq([el.value, rest(el)], ['am', null], 'closed: the text as typed');
  await keys('ControlOrMeta+a', 'n', 'e', 'w'); await settle(el);
  eq(rest(el), ' York', 'a space is kept');
  plain.focus();
  await keys('a'); await settle(plain);
  eq([el.value, rest(el), active(plain), rest(plain)], ['new', null, 'Amsterdam', null], 'leaving keeps what was typed; without the attribute nothing is drawn');
});

await test('ui-combobox complete: Right or End at the end of the text takes it, with the option\'s capitals and one change; elsewhere they move the caret; a refusal leaves the text; Undo does not bring the drawn text in', async () => {
  for (const [dir, ahead, back] of [['ltr', 'ArrowRight', 'ArrowLeft'], ['rtl', 'ArrowLeft', 'ArrowRight']]) {
    const root = await mount(`<div dir="${dir}">${box(' complete', dir === 'rtl' ? ['אמסטרדם'] : CITIES)}</div>`), el = root.firstElementChild, log = changes(el), want = dir === 'rtl' ? 'אמסטרדם' : 'Copenhagen', typed = want.slice(0, 2).toLowerCase();
    el.focus();
    await drive([{ type: typed }]); await settle(el);
    eq([el.value, rest(el)], [typed, want.slice(2)], `${dir}: drawn`);
    await keys(back); await settle(el);
    eq([rest(el), active(el), el.value], [null, null, typed], `${dir}: ${back} moves the caret and lets go`);
    await keys('Alt+ArrowUp', 'ArrowDown'); await settle(el);
    eq(rest(el), want.slice(2), `${dir}: active again by a key`);
    await keys(ahead); await settle(el);
    eq([el.value, log], [typed, []], `${dir}: ${ahead} before the last character only moves`);
    await keys('ArrowDown', ahead); await settle(el);
    eq([el.value, rest(el), isOpen(el), log], [want, null, false, [want]], `${dir}: at the end it takes it`);
    await drive([{ type: 'x' }]); await settle(el);
    eq(el.value, `${want}x`, `${dir}: the caret is at the end`);
  }
  const root = await mount(`<div>${box(' complete')}</div>`), el = root.firstElementChild;
  el.addEventListener(BEFORECHANGE, (e) => { if (e.detail.reason === 'item-press') e.preventDefault(); });
  el.focus();
  await keys('c', 'End'); await settle(el);
  eq([el.value, isOpen(el), rest(el)], ['c', false, null], 'refused: the text stays');
  await keys('Backspace', 'ControlOrMeta+z'); await settle(el);
  eq(CITIES.includes(el.value), false, 'Undo brings back typed text only');
});

await test('ui-combobox complete: nothing with multiple, when it is turned off, or after the element leaves', async () => {
  const root = await mount(`<div>${box(' complete multiple')}${box(' complete')}</div>`), [many, one] = root.children;
  many.focus();
  await keys('c'); await settle(many);
  eq([active(many), rest(many)], ['Copenhagen', null], 'multiple');
  one.focus();
  await keys('c'); await settle(one);
  eq(rest(one), 'openhagen', 'drawn');
  one.complete = false; await settle(one);
  eq(rest(one), null, 'off');
  one.complete = true; await settle(one);
  eq(rest(one), 'openhagen', 'on');
  one.remove(); await wait(0);
  eq(rest(one), null, 'gone with the element');
});
