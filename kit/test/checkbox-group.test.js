import { settled } from '../core/signals.js';
import '../components/checkbox/checkbox.define.js';
import '../components/checkbox-group/checkbox-group.define.js';
import { eq, test, form, mount, key, px, r2, iconSizes } from './harness.js';

const boxes = '<ui-checkbox value="a">Alpha</ui-checkbox><div><ui-checkbox value="b">Beta</ui-checkbox></div><ui-checkbox value="c">Gamma</ui-checkbox>';
const entries = (f) => new FormData(f).getAll('letters');
const checks = (g) => [...g.querySelectorAll('ui-checkbox')].map((b) => b.checked);

await test('ui-checkbox-group: the form gets one entry per checked value, in box order; the boxes follow the value attribute', async () => {
  const f = await form(`<ui-checkbox-group name="letters" value="c a" aria-label="Letters">${boxes}</ui-checkbox-group>`);
  const g = f.firstElementChild;
  eq([entries(f), checks(g), [...g.values], g.value, g.internals.role], [['a', 'c'], [true, false, true], ['a', 'c'], 'a', 'group'], 'first');
  g.querySelector('ui-checkbox[value="b"]').click();
  await settled();
  eq([entries(f), checks(g)], [['a', 'b', 'c'], [true, true, true]], 'a click on a nested box checks it');
  g.querySelector('ui-checkbox[value="a"]').click();
  await settled();
  eq([entries(f), checks(g)], [['b', 'c'], [false, true, true]], 'and a click on a checked box unchecks it');
  key(g.querySelector('ui-checkbox[value="a"]'), ' ');
  await settled();
  eq(entries(f), ['a', 'b', 'c'], 'Space checks it');
  g.values = [];
  await settled();
  eq([entries(f), checks(g)], [[], [false, false, false]], 'a property write unchecks all and fires nothing');
});

await test('ui-checkbox-group: input and change fire on the group once, not on the box; a box\'s own beforechange is not heard past it', async () => {
  const f = await form(`<ui-checkbox-group name="letters" aria-label="Letters">${boxes}</ui-checkbox-group>`);
  const g = f.firstElementChild, a = g.querySelector('ui-checkbox[value="a"]'), heard = [];
  for (const type of ['beforechange', 'input', 'change']) f.addEventListener(type, (e) => heard.push(`${type}:${e.target.localName}`));
  a.click();
  await settled();
  eq(heard, ['beforechange:ui-checkbox-group', 'input:ui-checkbox-group', 'change:ui-checkbox-group'], 'one of each, on the group');
  heard.length = 0;
  g.addEventListener('beforechange', (e) => { if (e.target === g) e.preventDefault(); });
  a.click();
  await settled();
  eq([checks(g), heard], [[true, false, false], ['beforechange:ui-checkbox-group']], 'a refusal leaves the list and the box');
});

await test('ui-checkbox-group: required, min and max', async () => {
  const f = await form(`<ui-checkbox-group name="letters" required min="2" max="2" aria-label="Letters">${boxes}</ui-checkbox-group>`);
  const g = f.firstElementChild, at = (v) => g.querySelector(`ui-checkbox[value="${v}"]`);
  eq([g.validity.valueMissing, g.checkValidity()], [true, false], 'none checked: missing');
  at('a').click(); await settled();
  eq([g.validity.valueMissing, g.validity.rangeUnderflow], [false, true], 'one of two');
  at('b').click(); await settled();
  eq([g.checkValidity(), checks(g)], [true, [true, true, false]], 'two: valid');
  at('c').click(); await settled();
  eq([checks(g), entries(f)], [[true, true, false], ['a', 'b']], 'a third press past max does nothing');
  at('a').click(); await settled();
  eq([checks(g), g.validity.rangeUnderflow], [[false, true, false], true], 'unchecking below min is allowed and the group is then invalid');
  g.values = ['a', 'b', 'c'];
  eq(g.validity.rangeOverflow, true, 'a list written above max is invalid');
});

await test('ui-checkbox-group: disabled takes no press; a disabled box is left out; reset restores the value attribute', async () => {
  const f = await form(`<ui-checkbox-group name="letters" value="a" aria-label="Letters">${boxes.replace('value="c"', 'value="c" disabled')}</ui-checkbox-group>`);
  const g = f.firstElementChild;
  g.querySelector('ui-checkbox[value="c"]').click(); await settled();
  eq(entries(f), ['a'], 'a disabled box takes no press');
  g.querySelector('ui-checkbox[value="b"]').click(); await settled();
  eq(entries(f), ['a', 'b'], 'first');
  f.reset(); await settled();
  eq([entries(f), checks(g)], [['a'], [true, false, false]], 'reset');
  g.disabled = true; await settled();
  g.querySelector('ui-checkbox[value="b"]').click(); await settled();
  eq([[...g.values], g.matches(':state(disabled)')], [['a'], true], 'a disabled group takes no press (its entries are not submitted, as a disabled control'+"'s are not"+')');
  eq(g.setValues(['b']), false, 'and no action');
});

await test('ui-checkbox-group: boxes that arrive later, and values that name no box', async () => {
  const f = await form('<ui-checkbox-group name="letters" value="a z" aria-label="Letters"></ui-checkbox-group>');
  const g = f.firstElementChild;
  eq(g.values, [], 'no boxes yet');
  g.insertAdjacentHTML('beforeend', '<ui-checkbox value="a">Alpha</ui-checkbox>');
  await settled(); await settled();
  eq([[...g.values], entries(f), g.firstElementChild.checked], [['a'], ['a'], true], 'the arriving box is checked, the unknown value dropped');
});

await test('ui-checkbox-group: geometry at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-checkbox-group aria-label="Letters"><ui-checkbox value="a">A</ui-checkbox><ui-checkbox value="b">B</ui-checkbox></ui-checkbox-group></div>`);
    const g = row.firstElementChild, [a, b] = g.children, gap = px(g, 'rowGap');
    eq([getComputedStyle(g).display, getComputedStyle(g).flexDirection], ['flex', 'column'], `${F}px: a column`);
    eq([r2(a.getBoundingClientRect().height), r2(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom)], [icon.slot, gap], `${F}px: each row one slot tall, one gap apart`);
    const own = await mount(`<div class="scope" style="font-size:${F}px"><ui-checkbox>A</ui-checkbox></div>`);
    eq(r2(own.firstElementChild.getBoundingClientRect().height), icon.slot, `${F}px: the box alone is the same row`);
  }
});

await test('ui-checkbox-group: hidden hides it', async () => {
  const g = await mount(`<ui-checkbox-group aria-label="Letters" hidden>${boxes}</ui-checkbox-group>`);
  eq(getComputedStyle(g).display, 'none', 'hidden');
});

await test('ui-checkbox-group: a refused imperative change is refused to the caller; one that goes through fires input and change on the group only', async () => {
  const f = await form(`<ui-checkbox-group name="letters" value="a" aria-label="Letters">${boxes}</ui-checkbox-group>`);
  const g = f.firstElementChild, b = g.querySelector('ui-checkbox[value="b"]'), heard = [];
  for (const type of ['input', 'change']) f.addEventListener(type, (e) => heard.push(`${type}:${e.target.localName}`));
  g.addEventListener('beforechange', (e) => { if (e.target === g) e.preventDefault(); });
  eq([b.setChecked(true), checks(g), entries(f), heard], [false, [true, false, false], ['a'], []], 'a group the page refuses cancels the box\'s own change, so the caller sees false');
  const f2 = await form(`<ui-checkbox-group name="letters" value="a" aria-label="Letters">${boxes}</ui-checkbox-group>`);
  const g2 = f2.firstElementChild, b2 = g2.querySelector('ui-checkbox[value="b"]'), heard2 = [];
  for (const type of ['input', 'change']) f2.addEventListener(type, (e) => heard2.push(`${type}:${e.target.localName}`));
  eq(b2.setChecked(true), true, 'an imperative change the group takes is let through');
  await settled();
  eq([entries(f2), heard2], [['a', 'b'], ['input:ui-checkbox-group', 'change:ui-checkbox-group']], 'and the box\'s own input and change stop at the group');
});

await test('ui-checkbox-group: orientation horizontal: a row one --control-row-gap apart that wraps, at 10, 14 and 22px; none or vertical is the column one --levels-field-gap apart', async () => {
  const items = ['a', 'b', 'c'].map((v) => `<ui-checkbox value="${v}">Option ${v}</ui-checkbox>`).join('');
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px">${['', ' orientation="vertical"', ' orientation="horizontal"'].map((o) => `<ui-checkbox-group aria-label="Pick"${o}>${items}</ui-checkbox-group>`).join('')}<i id="row" style="display:block;width:var(--control-row-gap)"></i><i id="col" style="display:block;width:var(--levels-field-gap)"></i></div>`);
    await settled();
    const gap = (id) => r2(root.querySelector(id).getBoundingClientRect().width);
    const read = (g) => { const [a, b, c] = [...g.children].map((x) => x.getBoundingClientRect()); return [r2(b.top - a.top), r2(b.top - a.bottom), r2(c.top - b.bottom), r2(b.left - a.right), r2(c.left - b.right)]; };
    const [none, col, row] = [...root.querySelectorAll('ui-checkbox-group')];
    eq(read(none).slice(1, 3), [gap('#col'), gap('#col')], `${F}px: the default, a column`);
    eq(read(col), read(none), `${F}px: vertical is the default`);
    eq([read(row)[0], ...read(row).slice(3)], [0, gap('#row'), gap('#row')], `${F}px: horizontal, one line`);
    row.style.width = `${Math.ceil(row.children[0].getBoundingClientRect().width + row.children[1].getBoundingClientRect().width + gap('#row'))}px`; // room for two
    const [a, b, c] = [...row.children].map((x) => x.getBoundingClientRect());
    eq([r2(b.top - a.top), r2(c.top - a.bottom), r2(c.left - a.left)], [0, gap('#row'), 0], `${F}px: in a box two wide the third wraps, the same gap under them`);
    eq([none, col, row].map((g) => g.internals.ariaOrientation), [null, null, null], 'aria-orientation, only where the role has one and the row differs from the column');
  }
});
