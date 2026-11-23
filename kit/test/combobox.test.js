// Tests of ui-combobox (kit/components/combobox), a sibling of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/combobox/combobox.define.js';
import '../components/popover/popover.define.js';
import '../components/field/field.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, wait, form, textOf } from './harness.js';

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

await test('ui-combobox: geometry at 10, 14 and 22px: the box is H tall with its text 2M in; the list opens M below it at its start edge, at least as wide, rows H inside M', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (CLAUDE.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const root = await mount(`<div class="scope" style="font-size:${F}px; width: 30em">${box(' style="width: 20em"')}</div>`);
    const el = root.firstElementChild, part = textOf(el), list = listOf(el);
    eq(isOpen(el), false, `${F}px: closed at first`);
    const b = el.getBoundingClientRect();
    near(b.height, H, `${F}px: the box is H`);
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - b.left, 2 * M, `${F}px: the text starts 2M from the outer edge`);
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

await test('ui-combobox: typing filters by the start of the text, opens on the matches with nothing active, and closes when nothing matches', async () => {
  const el = await mount(box());
  const log = changes(el);
  eq([isOpen(el), shown(el), el.open, textOf(el).getAttribute('aria-expanded'), textOf(el).getAttribute('aria-autocomplete'), textOf(el).getAttribute('role')], [false, CITIES, false, 'false', 'list', 'combobox'], 'at first: closed, every option shown');
  el.focus();
  await drive([{ type: 'b' }]);
  await settle(el);
  eq([el.value, isOpen(el), el.open, el.matches(':state(open)'), shown(el), active(el), descendant(el), textOf(el).getAttribute('aria-expanded')], ['b', true, true, true, ['Berlin', 'Bern', 'Brussels'], null, null, 'true'], 'b: open on the three that start with b, ignoring case, none active');
  await drive([{ type: 'er' }]);
  await settle(el);
  eq(shown(el), ['Berlin', 'Bern'], 'ber');
  await drive([{ type: 'x' }]);
  await settle(el);
  eq([shown(el), isOpen(el), el.open], [[], false, false], 'berx: nothing matches, and the list closes');
  await keys('Backspace', 'Backspace', 'Backspace', 'Backspace');
  await settle(el);
  eq([el.value, shown(el), isOpen(el)], ['', CITIES, true], 'emptied by typing: every option shown, and open');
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

await test('ui-combobox: Enter chooses the active option, writing its value, and closes; with none active it closes and Enter submits as in ui-input', async () => {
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
  await keys('Alt+ArrowDown', 'Enter');
  await wait(20);
  eq([isOpen(el), submits], [false, ['']], 'open with nothing active: Enter closes and submits');
  await keys('Enter');
  await wait(20);
  eq(submits.length, 2, 'closed: Enter submits');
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

await test('ui-combobox: Escape closes an open list and keeps the text, then clears it; inside an open ui-popover the list takes the first Escape', async () => {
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
  await keys('Escape');
  await settle(el);
  eq([pop.matches(':popover-open'), el.value, isOpen(el)], [true, '', false], 'the second clears the text, and the popover stays');
  await keys('Escape');
  await settle(pop);
  eq(pop.matches(':popover-open'), false, 'with empty text the Escape is left to the popover');
});

await test('ui-combobox: form value, required, validity and reset', async () => {
  const f = await form(`<ui-combobox name="c" aria-label="City" required value="Bern"><div data-part="list">${opts(CITIES)}</div></ui-combobox>`);
  const el = f.firstElementChild, submits = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(f).get('c')); });
  eq([new FormData(f).get('c'), el.checkValidity(), shown(el)], ['Bern', true, ['Bern']], 'the value attribute: submitted, valid, and the filter starts there');
  el.focus();
  await keys('Escape');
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
  await keys('Escape');
  await settle(el);
  eq([seen.at(-1), el.value], [['', 'input-change'], 'Be'], 'a refused clear');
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

await test('ui-combobox: disabled, it never opens and takes no edit; readonly, it opens and chooses nothing; [hidden] hides it', async () => {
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
  const r = await mount(box(' readonly value="B"'));
  const rlog = changes(r);
  r.focus();
  await keys('ArrowDown');
  eq([isOpen(r), active(r)], [true, 'Berlin'], 'readonly: Down opens it on the first shown option');
  await keys('Enter');
  await settle(r);
  eq([isOpen(r), r.value, rlog], [false, 'B', []], 'readonly: Enter closes the list and chooses nothing');
  await keys('Escape');
  await drive([{ type: 'x' }]);
  await settle(r);
  eq([r.value, isOpen(r)], ['B', false], 'readonly: Escape clears nothing, and typing edits nothing');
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
});
