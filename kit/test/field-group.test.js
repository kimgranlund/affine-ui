import { settled } from '../core/signals.js';
import { eq, test, px, soon, form, data, color } from './harness.js';

await test('ui-field-group: a named group whose layout reaches its fields; a field\'s own layout wins', async () => {
  const f = await form('<ui-field-group heading="Sign in" layout="inline"><ui-field label="User" id="a"><ui-input name="u"></ui-input></ui-field><ui-field label="Pass" layout="stacked" id="b"><ui-input name="p"></ui-input></ui-field></ui-field-group><ui-field-group id="bare"><ui-field label="Loose" id="c"><ui-input name="l"></ui-input></ui-field></ui-field-group><ui-field label="Alone" id="d"><ui-input name="x"></ui-input></ui-field>');
  await soon();
  const group = f.querySelector('ui-field-group'), bare = f.querySelector('#bare');
  const shows = (id) => { const field = f.querySelector(id), label = getComputedStyle(field.querySelector('[data-part="label"]')); return getComputedStyle(field).display === 'grid' ? 'inline' : label.position === 'absolute' ? 'hidden' : 'stacked'; };
  eq([shows('#a'), shows('#b'), shows('#c'), shows('#d')], ['inline', 'stacked', 'stacked', 'stacked'], 'first');
  const title = group.querySelector('[data-part="heading"]');
  eq([group.internals.role, group.internals.ariaLabel, bare.internals.ariaLabel, title.textContent, group.firstElementChild === title, bare.querySelector('[data-part="heading"]')], ['group', 'Sign in', null, 'Sign in', true, null], 'role, name and title');
  eq([px(group, 'borderTopWidth'), px(bare, 'borderTopWidth')], [1, 0], 'a rule only with a heading');
  const kicker = getComputedStyle(title);
  eq([kicker.textTransform, kicker.fontSize, kicker.fontWeight, kicker.color === color('var(--color-muted)')], ['uppercase', '12px', '500', true], 'the title is a kicker: label size, capitals, muted');
  group.layout = 'hidden';
  await settled();
  eq([shows('#a'), shows('#b')], ['hidden', 'stacked'], 'the group changed');
  const a = f.querySelector('#a'), label = a.querySelector('[data-part="label"]'), inner = a.querySelector('ui-input');
  eq([label.getBoundingClientRect().width <= 1, inner.labels[0] === label, getComputedStyle(label).display !== 'none'], [true, true, true], 'hidden: the label is clipped, and still names the control');
  a.layout = 'inline';
  await settled();
  eq(shows('#a'), 'inline', 'its own layout wins');
  group.heading = ''; a.hidden = true;
  await settled();
  eq([getComputedStyle(title).display, px(group, 'borderTopWidth'), getComputedStyle(a).display], ['none', 0, 'none'], 'a cleared heading and a hidden field take no room');
});
