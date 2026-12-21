import { settled } from '../core/signals.js';
import { typeahead } from '../core/typeahead.js';
import { eq, test, mount, drive, key } from './harness.js';

// typeahead() (kit/core/typeahead.js), driven by trusted keys, except where a test times the string (`type`): the select's rule for any composite.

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
/**
 * A key dispatched in the page, for a test that times the string: a trusted key's round trip can outlast the string in a long run.
 * With the key, the wait and the string's timer all in the page, timers fire in the order of their deadlines, however slow the machine.
 */
const type = (k) => key(document.activeElement, k);

await test('typeahead: matches from the first item, the string grows, a disabled item is never matched', async () => {
  const { matches } = await setup({ timeout: 200 });
  type('b');
  eq(on(), 'Banana', 'b: the first item that starts with b');
  type('l');
  eq(on(), 'Blueberry', 'bl: the string grows');
  await wait(300);
  type('c');
  eq(on(), 'Cranberry', 'after the timeout, c starts again and skips the disabled Cherry');
  type('z');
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

/** Whether the last keydown that reached the document was prevented. */
let lastPrevented = null;
document.addEventListener('keydown', (e) => { lastPrevented = e.defaultPrevented; });

await test('typeahead: the 500 ms default', async () => {
  await setup();
  type('b');
  await wait(300);
  type('l');
  eq(on(), 'Blueberry', 'still live 300 ms after the last key');
  await wait(650);
  type('l');
  eq(on(), 'Blueberry', 'after 650 ms the string has gone: "l" alone matches nothing');
  await setup();
  type('b');
  await wait(650);
  type('l');
  eq(on(), 'Banana', 'a default far past 500 ms would read "bl" and move to Blueberry; it did not');
});

await test('typeahead: focus leaving root clears the string, focus moving inside it does not', async () => {
  // A 250 ms string (L-028: the suite's time); b and l are dispatched in one task, so only the blur can clear it between them.
  const { items } = await setup({ timeout: 250 });
  type('b');
  eq(on(), 'Banana', 'b');
  document.activeElement.blur();
  items()[0].focus();
  type('l');
  eq(on(), 'Apple', 'blurred and refocused: "l" alone matches nothing, where "bl" would be Blueberry');
  await wait(350);
  type('b');
  items()[5].focus();
  type('l');
  eq(on(), 'Blueberry', 'focus moving from one item to another keeps the string: "bl"');
});

await test('typeahead: cleanup stops the keys', async () => {
  const { off, matches } = await setup();
  off();
  await keys('d');
  eq([on(), matches], ['Apple', []], 'after cleanup the keys are left alone');
  eq(lastPrevented, false, 'and not prevented');
});

await test('typeahead: every printable key it reads is prevented, a matched key or not', async () => {
  await setup();
  await keys('b');
  eq(lastPrevented, true, 'a match: prevented');
  await keys('z');
  eq(lastPrevented, true, 'no match: still prevented');
});

await test('typeahead: modifiers, a prevented key and an editable target are left alone', async () => {
  const { matches, root, items } = await setup();
  await keys('Control+b');
  eq([matches, lastPrevented], [[], false], 'Ctrl+b');
  await keys('Alt+b');
  eq([matches, lastPrevented], [[], false], 'Alt+b');
  document.addEventListener('keydown', (e) => e.preventDefault(), { capture: true, once: true });
  await keys('b');
  eq([matches, on()], [[], 'Apple'], 'a key already prevented before it reached root');
});

await test('typeahead: a key typed into an input or a contenteditable item is left alone', async () => {
  const root = await mount('<div role="listbox"><div role="option" tabindex="-1">Banana</div><div role="option" contenteditable="plaintext-only">Date</div><input aria-label="x" value=""></div>');
  const hits = [];
  typeahead(root, { items: () => [...root.children], onMatch: (el) => hits.push(el.getAttribute('role') ?? el.localName) });
  const input = root.querySelector('input');
  input.focus();
  await keys('b');
  eq([input.value, hits, lastPrevented], ['b', [], false], 'an input that is an item receives its key');
  root.querySelector('[contenteditable]').focus();
  await keys('d');
  eq([hits, lastPrevented], [[], false], 'a contenteditable item as well');
});

await test('typeahead: a key from a nested list, or from a button or a link inside root, is left alone', async () => {
  const root = await mount(`<div id="menu" role="menu"><div role="menuitem" tabindex="-1" class="top">Apple</div><div role="menuitem" tabindex="-1" class="top">More<div id="sub" role="menu"><div role="menuitem" tabindex="-1" class="in">Avocado</div><div role="menuitem" tabindex="-1" class="in">Banana</div><div role="menuitem" tabindex="-1" class="in">Cherry</div></div></div><div role="menuitem" tabindex="-1" class="top">Cedar</div><button type="button">Clear</button></div>`);
  const sub = root.querySelector('#sub'), hits = [];
  const top = () => [...root.querySelectorAll('.top')];
  typeahead(root, { items: top, label: (el) => el.firstChild.textContent, onMatch: (el) => { hits.push('outer:' + el.firstChild.textContent); el.focus(); }, timeout: 250 });
  typeahead(sub, { items: () => [...sub.querySelectorAll('.in')], onMatch: (el) => { hits.push('inner:' + el.textContent); el.focus(); }, timeout: 250 });
  sub.querySelector('.in').focus();
  await keys('c');
  eq([hits, document.activeElement.textContent], [['inner:Cherry'], 'Cherry'], 'in the submenu "c" reaches the inner list only');
  await wait(350);
  hits.length = 0;
  const button = root.querySelector('button');
  let clicks = 0;
  button.addEventListener('click', () => clicks++);
  button.focus();
  await keys('c');
  eq([hits, document.activeElement === button, lastPrevented], [[], true, false], 'a key in a button is not taken');
  await keys('a', 'Space');
  eq([hits, clicks], [[], 1], 'a then Space on the button still clicks it');
  top()[0].focus();
  await wait(350);
  await keys('c');
  eq(hits, ['outer:Cedar'], 'the outer list still takes a key from one of its own items');
});

await test('typeahead: a key whose target is root itself is read (the active-descendant composite)', async () => {
  const root = await mount(`<div role="listbox" tabindex="0">${['Apple', 'Banana'].map((f) => `<div role="option">${f}</div>`).join('')}</div>`);
  const hits = [];
  typeahead(root, { items: () => [...root.children], onMatch: (el) => hits.push(el.textContent) });
  root.focus();
  await keys('b');
  eq(hits, ['Banana'], 'b with focus on root');
});
