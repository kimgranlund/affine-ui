import { settled } from '../core/signals.js';
import { eq, test, form, data, key, mount, px, iconSizes, r2 } from './harness.js';

await test('ui-radio-group: radios find the group by context, one tab stop, arrows move and select', async () => {
  const f = await form('<ui-radio-group name="plan" value="team"><div><ui-radio value="free">Free</ui-radio></div><ui-radio value="team">Team</ui-radio><ui-radio value="org">Org</ui-radio></ui-radio-group>');
  const [free, team, org] = f.querySelectorAll('ui-radio');
  eq([data(f), team.matches(':state(checked)'), free.matches(':state(checked)'), [free.tabIndex, team.tabIndex, org.tabIndex]], [{ plan: 'team' }, true, false, [-1, 0, -1]], 'first');
  team.focus();
  team.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  await settled();
  eq([data(f), org.matches(':state(checked)'), org.tabIndex, document.activeElement === org], [{ plan: 'org' }, true, 0, true], 'arrow down');
  free.click();
  await settled();
  eq([data(f), free.internals.ariaChecked, free.firstElementChild.getAttribute('data-part')], [{ plan: 'free' }, 'true', 'mark'], 'click a nested radio');
  key(team, ' ');
  await settled();
  eq(data(f), { plan: 'team' }, 'Space selects');
});

await test('ui-radio and ui-radio-group: geometry at 10, 14 and 22px: size sm, md and lg; a group\'s size reaches its radios by a rule, a radio\'s own wins', async () => {
  const read = (el) => { const mark = el.querySelector('[data-part="mark"]'), r = mark.getBoundingClientRect(); return [r2(r.width), r2(r.height), r2(parseFloat(getComputedStyle(mark, '::before').width)), px(mark, 'marginTop'), r2(el.getBoundingClientRect().height)]; };
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    const want = (m) => [m, m, r2(m / 2 - 1), r2((icon.slot - m) / 2), icon.slot];
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-radio-group value="a" aria-label="Own"><ui-radio value="a" size="sm"></ui-radio><ui-radio value="b"></ui-radio><ui-radio value="c" size="md"></ui-radio><ui-radio value="d" size="lg"></ui-radio></ui-radio-group>`
      + `<ui-radio-group value="a" aria-label="Small" size="sm"><ui-radio value="a"></ui-radio><div><ui-radio value="b"></ui-radio></div><ui-radio value="c" size="md"></ui-radio><ui-radio value="d" size="lg"></ui-radio></ui-radio-group>`
      + `<ui-radio-group value="a" aria-label="Medium" size="md"><ui-radio value="a"></ui-radio><ui-radio value="b" size="sm"></ui-radio><ui-radio value="c" size="lg"></ui-radio></ui-radio-group>`
      + `<ui-radio-group value="a" aria-label="Large" size="lg"><ui-radio value="a"></ui-radio><div><ui-radio value="b"></ui-radio></div><ui-radio value="c" size="md"></ui-radio><ui-radio value="d" size="sm"></ui-radio></ui-radio-group></div>`);
    const [own, small, medium, large] = [...row.children].map((g) => [...g.querySelectorAll('ui-radio')].map(read));
    eq(own, [want(icon.sm), want(icon.md), want(icon.md), want(icon.lg)], `${F}px: a radio's own size: mark, dot (half the mark − a border), margin and row, for sm, none (md, the default), md and lg`);
    eq(small, [want(icon.sm), want(icon.sm), want(icon.md), want(icon.lg)], `${F}px: in a group of size sm, a radio with none (also one level down) is sm; md and lg keep their own`);
    eq(medium, [want(icon.md), want(icon.sm), want(icon.lg)], `${F}px: in a group of size md, a radio with none is md; sm and lg keep their own`);
    eq(large, [want(icon.lg), want(icon.lg), want(icon.md), want(icon.sm)], `${F}px: in a group of size lg, a radio with none (also one level down) is lg; one written md, the default, keeps md, and sm keeps sm`);
  }
});

await test('ui-radio: in a sized group a radio\'s own size wins when it is set as a property, to any of the three values, md included', async () => {
  const mark = (el) => r2(el.querySelector('[data-part="mark"]').getBoundingClientRect().width);
  const icon = await iconSizes(14);
  const row = await mount(`<div class="scope" style="font-size:14px"><ui-radio-group value="a" aria-label="Large" size="lg"><ui-radio value="a"></ui-radio><ui-radio value="b"></ui-radio><ui-radio value="c" size="sm"></ui-radio><ui-radio value="d"></ui-radio></ui-radio-group></div>`);
  const [never, written, attr, later] = row.querySelectorAll('ui-radio');
  await settled();
  eq([mark(never), mark(written), mark(attr), mark(later)], [icon.lg, icon.lg, icon.sm, icon.lg], 'first: a group of size lg sizes the radios with none of their own, and not the one written size="sm"');
  written.size = 'md';
  await settled();
  eq([mark(written), written.hasAttribute('size'), mark(never)], [icon.md, false, icon.lg], 'a property write of md (the default, so no attribute) is the radio\'s own size; a radio never written still follows the group');
  written.size = 'sm';
  eq([mark(written), written.getAttribute('size')], [icon.sm, 'sm'], 'to sm');
  written.size = 'md';
  eq([mark(written), written.hasAttribute('size')], [icon.md, false], 'and back to md: the attribute goes, the mark stays md');
  attr.size = 'lg';
  attr.size = 'md';
  eq([mark(attr), attr.hasAttribute('size')], [icon.md, false], 'a radio written size="sm", set to lg and then md by property, is md and has no attribute');
  later.size = 'sm';
  eq(mark(later), icon.sm, 'a radio set to sm by property is sm');
  later.removeAttribute('size');
  await settled();
  eq([mark(written), mark(later)], [icon.md, icon.lg], 'an author removing the size attribute returns that radio to its group (later); a radio at md with no attribute stays its own (written)');
});

await test('ui-radio-group: orientation horizontal: a row one --control-row-gap apart that wraps, at 10, 14 and 22px; none or vertical is the column one --levels-field-gap apart', async () => {
  const items = ['a', 'b', 'c'].map((v) => `<ui-radio value="${v}">Option ${v}</ui-radio>`).join('');
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px">${['', ' orientation="vertical"', ' orientation="horizontal"'].map((o) => `<ui-radio-group aria-label="Pick"${o}>${items}</ui-radio-group>`).join('')}<i id="row" style="display:block;width:var(--control-row-gap)"></i><i id="col" style="display:block;width:var(--levels-field-gap)"></i></div>`);
    await settled();
    const gap = (id) => r2(root.querySelector(id).getBoundingClientRect().width);
    const read = (g) => { const [a, b, c] = [...g.children].map((x) => x.getBoundingClientRect()); return [r2(b.top - a.top), r2(b.top - a.bottom), r2(c.top - b.bottom), r2(b.left - a.right), r2(c.left - b.right)]; };
    const [none, col, row] = [...root.querySelectorAll('ui-radio-group')];
    eq(read(none).slice(1, 3), [gap('#col'), gap('#col')], `${F}px: the default, a column`);
    eq(read(col), read(none), `${F}px: vertical is the default`);
    eq([read(row)[0], ...read(row).slice(3)], [0, gap('#row'), gap('#row')], `${F}px: horizontal, one line`);
    row.style.width = `${Math.ceil(row.children[0].getBoundingClientRect().width + row.children[1].getBoundingClientRect().width + gap('#row'))}px`; // room for two
    const [a, b, c] = [...row.children].map((x) => x.getBoundingClientRect());
    eq([r2(b.top - a.top), r2(c.top - a.bottom), r2(c.left - a.left)], [0, gap('#row'), 0], `${F}px: in a box two wide the third wraps, the same gap under them`);
    eq([none, col, row].map((g) => g.internals.ariaOrientation), [null, null, 'horizontal'], 'aria-orientation, only where the role has one and the row differs from the column');
  }
});
