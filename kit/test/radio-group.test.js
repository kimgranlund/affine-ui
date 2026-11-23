import { settled } from '../core/signals.js';
import { eq, test, form, data, key } from './harness.js';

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
