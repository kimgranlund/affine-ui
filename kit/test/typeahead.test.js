import { settled } from '../core/signals.js';
import { typeahead } from '../core/typeahead.js';
import { eq, test, mount, drive } from './harness.js';

// typeahead() (kit/core/typeahead.js), driven by trusted keys: the select's rule for any composite.

const FRUIT = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Cranberry', 'Date', 'New Orleans', 'New York'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Mounts a list of focusable items with typeahead on it; a match focuses the item. Cherry is disabled. */
const setup = async (options = {}) => {
  const root = await mount(`<div role="listbox">${FRUIT.map((f) => `<div role="option" tabindex="-1"${f === 'Cherry' ? ' data-off' : ''}>${f}</div>`).join('')}</div>`);
  const items = () => [...root.querySelectorAll('[role=option]')];
  const matches = [];
  const off = typeahead(root, { items, disabled: (el) => el.hasAttribute('data-off'), onMatch: (el) => { matches.push(el.textContent); el.focus(); }, ...options });
  items()[0].focus();
  return { root, items, matches, off };
};
const on = () => document.activeElement.textContent;
const keys = async (...ks) => { for (const k of ks) await drive([{ press: k }]); await settled(); };

await test('typeahead: matches from the first item, the string grows, a disabled item is never matched', async () => {
  const { matches } = await setup({ timeout: 200 });
  await keys('b');
  eq(on(), 'Banana', 'b: the first item that starts with b');
  await keys('l');
  eq(on(), 'Blueberry', 'bl: the string grows');
  await wait(300);
  await keys('c');
  eq(on(), 'Cranberry', 'after the timeout, c starts again and skips the disabled Cherry');
  await keys('z');
  eq([on(), matches], ['Cranberry', ['Banana', 'Blueberry', 'Cranberry']], 'no match does nothing');
});

await test('typeahead: the same character again steps from the current item, round to the first', async () => {
  const { matches } = await setup();
  await keys('b');
  eq(on(), 'Banana', 'b');
  await keys('b');
  eq(on(), 'Blueberry', 'bb: the next b after the current item');
  await keys('b');
  eq(on(), 'Banana', 'bbb: round to the first b');
  eq(matches, ['Banana', 'Blueberry', 'Banana'], 'one match per key');
});

await test('typeahead: Space belongs to a live string, and is left alone without one', async () => {
  const { root, items } = await setup();
  const heard = [];
  for (const el of items()) el.addEventListener('keydown', (e) => { if (e.key === ' ') heard.push(e.defaultPrevented); });
  let prevented = null;
  root.addEventListener('keydown', (e) => { if (e.key === ' ') prevented = e.defaultPrevented; });
  document.addEventListener('keydown', (e) => { if (e.key === ' ') prevented = e.defaultPrevented; }, { once: true });
  await keys('Space');
  eq([heard, prevented], [[false], false], 'no live string: Space reaches the item, not prevented');
  await keys('n', 'e', 'w', 'Space', 'y');
  eq([on(), heard.length], ['New York', 1], 'a live string takes Space: "new y" reaches New York, and the item never heard that Space');
});

await test('typeahead: the 500 ms default, focus leaving, and cleanup', async () => {
  const { off } = await setup();
  await keys('b');
  await wait(300);
  await keys('l');
  eq(on(), 'Blueberry', 'still live 300 ms after the last key');
  await wait(650);
  await keys('l');
  eq(on(), 'Blueberry', '"l" alone matches nothing once the string has gone');
  await keys('n');
  document.activeElement.blur();
  document.querySelector('[role=option]').focus();
  await keys('y');
  eq(on(), 'Apple', 'focus leaving clears the string: "y" alone matches nothing');
  off();
  await keys('d');
  eq(on(), 'Apple', 'after cleanup the keys are left alone');
});
