import { stage, eq, test, mount, drive, form, press, typed } from './harness.js';

await test('harness: trusted keys and pointer reach the page', async () => {
  const el = await mount('<div><span id="t" contenteditable="plaintext-only" tabindex="0"></span><div id="p" style="position:relative;width:100px;height:100px"></div></div>');
  const t = el.querySelector('#t'), p = el.querySelector('#p');
  const typed = [], pointer = [];
  t.addEventListener('beforeinput', (e) => typed.push([e.inputType, e.isTrusted]));
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) p.addEventListener(type, (e) => pointer.push([e.type, e.isTrusted, e.clientX, e.clientY]));
  eq([t.textContent, typed.length, pointer.length], ['', 0, 0], 'empty before any input');
  t.focus();
  await drive([{ type: 'ab' }]);
  eq([t.textContent, typed], ['ab', [['insertText', true], ['insertText', true]]], 'typed text');
  typed.length = 0;
  await drive([{ press: 'Enter' }]);
  eq(typed, [['insertLineBreak', true]], 'Enter');
  // A failed submit comes first: the page must still get the next real press (see the listener at the top).
  const form = stage.appendChild(document.createElement('form'));
  form.innerHTML = '<input required name="n">';
  let invalid = 0;
  form.querySelector('input').addEventListener('invalid', () => invalid++);
  form.requestSubmit();
  eq([invalid, form.checkValidity()], [1, false], 'the submit failed');
  // Without the listener Firefox loses every press for as long as its reporting step lasts; 200 ms is always inside it, so the guard fails every run.
  await new Promise((r) => setTimeout(r, 200));
  const r = p.getBoundingClientRect(), x = Math.round(r.left) + 20, y = Math.round(r.top) + 30;
  await drive([{ down: [x, y] }, { move: [x + 4, y + 2] }, { up: [x + 10, y + 5] }]);
  eq(pointer.filter((q) => q[0] !== 'pointermove').map((q) => q.slice(0, 4)), [['pointerdown', true, x, y], ['pointerup', true, x + 10, y + 5]], 'press and release');
  eq(pointer.some((q) => q[0] === 'pointermove' && q[1] && q[2] === x + 4 && q[3] === y + 2), true, 'a trusted move at the point');
  const clicks = [];
  p.addEventListener('click', (e) => clicks.push([e.isTrusted, e.clientX, e.clientY]));
  await drive([{ click: [x + 1, y + 1] }]);
  eq(clicks, [[true, x + 1, y + 1]], 'click');
  const keys = [];
  t.addEventListener('keydown', (e) => { if (!['shift', 'control', 'meta'].includes(e.key.toLowerCase())) keys.push([e.key.toLowerCase(), e.shiftKey, e.isTrusted]); });
  t.focus();
  await drive([{ press: 'Shift+ArrowUp' }]);
  eq(keys, [['arrowup', true, true]], 'Shift+ArrowUp');
  keys.length = 0;
  getSelection().collapse(t, 0);
  await drive([{ press: 'ControlOrMeta+A' }]);
  eq([keys, getSelection().isCollapsed, t.contains(getSelection().anchorNode)], [[['a', false, true]], false, true], 'ControlOrMeta+A selects the text');
  const refused = await drive([{ wiggle: 1 }]).then(() => 'resolved', (e) => String(e.message ?? e));
  eq(refused.includes('drive: unknown step'), true, 'an unknown step is refused: ' + refused);
});

await test('harness: a key held with keydown stays down until its keyup, and release lets every held key up', async () => {
  const el = await mount('<div><span id="t" contenteditable="plaintext-only" tabindex="0"></span></div>');
  const t = el.querySelector('#t');
  const ups = [];
  // {type} sends text and ignores a held modifier (Playwright's rule); a {press} of the key reads it.
  t.addEventListener('keyup', (e) => ups.push([e.key, e.isTrusted]));
  t.focus();
  await drive([{ press: 'KeyA' }]);
  eq(t.textContent, 'a', 'with no key held, a reads a');
  await drive([{ keydown: 'Shift' }, { press: 'KeyA' }]);
  eq(t.textContent, 'aA', 'with Shift held, a reads A');
  await drive([{ keyup: 'Shift' }, { press: 'KeyA' }]);
  eq([t.textContent, ups.filter((u) => u[0] === 'Shift')], ['aAa', [['Shift', true]]], 'after its keyup, a reads a again');
  // A test that ends with a key down: release, which the suite sends before each test, lets it up.
  ups.length = 0;
  await drive([{ keydown: 'Shift' }, { release: true }, { press: 'KeyA' }]);
  eq([t.textContent, ups.filter((u) => u[0] === 'Shift')], ['aAaa', [['Shift', true]]], 'release lets the held Shift up');
  await drive([{ keydown: 'Shift' }, { keyup: 'Shift' }, { release: true }]);
  eq(ups.filter((u) => u[0] === 'Shift').length, 2, 'release lets up nothing that is already up');
});

await test('harness: eq tells two DOM nodes apart, alone and inside a list', async () => {
  const el = await mount('<div><span id="a"></span><span id="b"></span></div>');
  const a = el.querySelector('#a'), b = el.querySelector('#b');
  const thrown = (fn) => { try { fn(); return ''; } catch (error) { return String(error.message); } };
  eq(thrown(() => eq(a, a, 'same')), '', 'a node equals itself');
  eq(thrown(() => eq([a, b], [a, b], 'same list')), '', 'a list of nodes equals the same list');
  eq(/expected "node#\d+ <span#b>", got "node#\d+ <span#a>"/.test(thrown(() => eq(a, b, 'two'))), true, 'two different elements are not equal, and the message names them');
  eq(thrown(() => eq([a, b], [b, a], 'order')) !== '', true, 'a list in another order is not equal');
  eq(thrown(() => eq(document.activeElement, a, 'focus')) !== '', true, 'the focused element is not any element');
  eq(thrown(() => eq({ n: 1, s: 'x' }, { n: 1, s: 'x' }, 'plain')), '', 'plain values compare as before');
});
