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

await test('ui-field-group: a field written layout="auto" lays out exactly as one with no layout attribute', async () => {
  const f = await form('<ui-field-group layout="inline" id="g1"><ui-field label="A" id="a1"><ui-input name="a"></ui-input></ui-field><ui-field label="B" layout="auto" id="b1"><ui-input name="b"></ui-input></ui-field></ui-field-group><ui-field-group layout="hidden" id="g2"><ui-field label="C" id="a2"><ui-input name="c"></ui-input></ui-field><ui-field label="D" layout="auto" id="b2"><ui-input name="d"></ui-input></ui-field></ui-field-group>');
  await soon();
  const look = (id) => {
    const field = f.querySelector(id), label = field.querySelector('[data-part="label"]'), box = field.querySelector('ui-input');
    const fs = getComputedStyle(field), ls = getComputedStyle(label);
    return [fs.display, fs.gridTemplateColumns, ls.position, ls.display, label.getBoundingClientRect().width, label.getBoundingClientRect().height, box.getBoundingClientRect().left - field.getBoundingClientRect().left];
  };
  eq(look('#b1'), look('#a1'), 'inline group: auto is as no attribute');
  eq(look('#b2'), look('#a2'), 'hidden group: auto is as no attribute');
  eq([look('#a1')[0], look('#a2')[2]], ['grid', 'absolute'], 'and each is the group\'s layout');
});
