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

await test('ui-radio and ui-radio-group: size sm, md and lg at 10, 14 and 22px; a group\'s size reaches its radios by a rule, a radio\'s own wins', async () => {
  const read = (el) => { const mark = el.querySelector('[data-part="mark"]'), r = mark.getBoundingClientRect(); return [r2(r.width), r2(r.height), r2(parseFloat(getComputedStyle(mark, '::before').width)), px(mark, 'marginTop'), r2(el.getBoundingClientRect().height)]; };
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    const want = (m) => [m, m, r2(m / 2 - 1), r2((icon.slot - m) / 2), icon.slot];
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-radio-group value="a" aria-label="Own"><ui-radio value="a" size="sm"></ui-radio><ui-radio value="b"></ui-radio><ui-radio value="c" size="md"></ui-radio><ui-radio value="d" size="lg"></ui-radio></ui-radio-group>`
      + `<ui-radio-group value="a" aria-label="Small" size="sm"><ui-radio value="a"></ui-radio><div><ui-radio value="b"></ui-radio></div><ui-radio value="c" size="md"></ui-radio><ui-radio value="d" size="lg"></ui-radio></ui-radio-group>`
      + `<ui-radio-group value="a" aria-label="Medium" size="md"><ui-radio value="a"></ui-radio><ui-radio value="b" size="sm"></ui-radio><ui-radio value="c" size="lg"></ui-radio></ui-radio-group></div>`);
    const [own, small, medium] = [...row.children].map((g) => [...g.querySelectorAll('ui-radio')].map(read));
    eq(own, [want(icon.sm), want(icon.lg), want(icon.md), want(icon.lg)], `${F}px: a radio's own size: mark, dot (half the mark − a border), margin and row, for sm, none, md and lg`);
    eq(small, [want(icon.sm), want(icon.sm), want(icon.md), want(icon.lg)], `${F}px: in a group of size sm, a radio with none (also one level down) is sm; md and lg keep their own`);
    eq(medium, [want(icon.md), want(icon.sm), want(icon.lg)], `${F}px: in a group of size md, a radio with none is md; sm and lg keep their own`);
  }
});

await test('ui-radio: in a sized group a radio\'s own size wins when it is set as a property, to any of the three values, lg included', async () => {
  const mark = (el) => r2(el.querySelector('[data-part="mark"]').getBoundingClientRect().width);
  const icon = await iconSizes(14);
  const row = await mount(`<div class="scope" style="font-size:14px"><ui-radio-group value="a" aria-label="Small" size="sm"><ui-radio value="a"></ui-radio><ui-radio value="b"></ui-radio><ui-radio value="c" size="lg"></ui-radio><ui-radio value="d"></ui-radio></ui-radio-group></div>`);
  const [never, written, attr, later] = row.querySelectorAll('ui-radio');
  await settled();
  eq([mark(never), mark(written), mark(attr), mark(later)], [icon.sm, icon.sm, icon.lg, icon.sm], 'first: a group of size sm sizes the radios with none of their own, and not the one written size="lg"');
  written.size = 'lg';
  await settled();
  eq([mark(written), written.hasAttribute('size'), mark(never)], [icon.lg, false, icon.sm], 'a property write of lg (the default, so no attribute) is the radio\'s own size; a radio never written still follows the group');
  written.size = 'md';
  eq([mark(written), written.getAttribute('size')], [icon.md, 'md'], 'to md');
  written.size = 'lg';
  eq([mark(written), written.hasAttribute('size')], [icon.lg, false], 'and back to lg: the attribute goes, the mark stays lg');
  attr.size = 'sm';
  attr.size = 'lg';
  eq([mark(attr), attr.hasAttribute('size')], [icon.lg, false], 'a radio written size="lg", set to sm and then lg by property, is lg and has no attribute');
  later.size = 'md';
  eq(mark(later), icon.md, 'a radio set to md by property is md');
  later.removeAttribute('size');
  await settled();
  eq([mark(written), mark(later)], [icon.lg, icon.sm], 'an author removing the size attribute returns that radio to its group (later); a radio at lg with no attribute stays its own (written)');
});
