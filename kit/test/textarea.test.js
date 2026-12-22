import { settled } from '../core/signals.js';
import { html } from '../core/html.js';
import { stage, eq, test, mount, px, drive, form, data, press, textPart, submitsOf, typed } from './harness.js';

// ---- ui-textarea: several lines in the base ----
const lineBreaksOf = (el) => [...textPart(el).childNodes].map((n) => (n.nodeName === 'BR' ? '<br>' : n.nodeName === '#text' ? n.nodeValue : `<${n.nodeName.toLowerCase()}>`));

await test('ui-textarea: lines typed, deleted and selected-all read back the same in every engine', async () => {
  const f = await form('<ui-textarea id="t" name="note" aria-label="Note"></ui-textarea>');
  await settled();
  const t = f.querySelector('#t'), part = textPart(t);
  const submits = submitsOf(f);
  eq([t.value, t.matches(':state(empty)'), part.getAttribute('role'), part.getAttribute('aria-multiline'), part.getAttribute('contenteditable'), t.querySelector('input, textarea, select'), data(f)], ['', true, 'textbox', 'true', 'plaintext-only', null, { note: '' }], 'first: empty, a multi-line textbox, no native control');
  t.focus();
  await drive([{ type: 'a' }, { press: 'Enter' }, { type: 'b' }, { press: 'Enter' }, { press: 'Enter' }, { type: 'c' }]);
  await settled();
  eq([t.value, data(f), t.matches(':state(empty)')], ['a\nb\n\nc', { note: 'a\nb\n\nc' }, false], 'a, Enter, b, Enter, Enter, c');
  eq(submits.length, 0, 'Enter in a lone textarea submits nothing (the form\'s submit is prevented here, so a submit fails by this name)');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq(t.value, 'a\nb\n\n', 'Backspace removes the c and leaves the two line breaks: a trailing br or phantom line is not a line');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq(t.value, 'a\nb\n', 'Backspace across a line break removes exactly one');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  eq(t.value, 'a\n', 'two more: the second takes the b, the first break stays');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq(t.value, 'a', 'and one more takes the break');
  await drive([{ press: 'Enter' }]);
  await settled();
  eq(t.value, 'a\n', 'Enter at the end gives one line break, not two');
  await drive([{ press: 'Enter' }, { press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  eq(t.value, 'a', 'back again');
  await drive([{ type: 'bd' }, { press: 'ArrowLeft' }, { press: 'Enter' }, { type: 'c' }]);
  await settled();
  eq(t.value, 'ab\ncd', 'Enter in the middle splits the line');
  await drive([{ press: 'ControlOrMeta+A' }, { press: 'Delete' }]);
  await settled();
  eq([t.value, t.matches(':state(empty)'), data(f), part.textContent.replace(/\n/g, '')], ['', true, { note: '' }, ''], 'select all and delete: empty, whatever br the browser left');
  await drive([{ press: 'Enter' }]);
  await settled();
  eq(t.value, '\n', 'Enter on an empty box is one line break');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq([t.value, t.matches(':state(empty)')], ['', true], 'and Backspace takes it back');
});

await test('ui-textarea: a script write with a closing line break round-trips; a pasted CRLF becomes \\n; Enter does not submit', async () => {
  const f = await form('<ui-input id="i" name="n" aria-label="One"></ui-input><ui-textarea id="t" name="note" aria-label="Note"></ui-textarea>');
  await settled();
  const i = f.querySelector('#i'), t = f.querySelector('#t'), part = textPart(t);
  const log = submitsOf(f);
  i.focus();
  await drive([{ type: 'x' }, { press: 'Enter' }]);
  eq(log.length, 1, 'first: Enter in a one-line control of the same form submits it (the textarea is no text field for implicit submission)');
  t.value = 'a\nb\n';
  await settled();
  eq([t.value, lineBreaksOf(t), data(f).note], ['a\nb\n', ['a\nb\n', '<br>'], 'a\nb\n'], 'a value ending in a line break: one text node and a closing br');
  t.value = 'a\nb\n\n';
  await settled();
  eq([t.value, lineBreaksOf(t)], ['a\nb\n\n', ['a\nb\n\n', '<br>']], 'two closing line breaks');
  t.value = 'a\nb';
  await settled();
  eq([t.value, lineBreaksOf(t)], ['a\nb', ['a\nb']], 'a value that does not end in one has no br');
  t.value = 'a\r\nb\rc';
  await settled();
  eq(t.value, 'a\nb\nc', 'a script write of CRLF is kept as \\n');
  t.value = '';
  await settled();
  eq([t.value, lineBreaksOf(t), t.matches(':state(empty)')], ['', [], true], 'empty writes nothing');
  t.value = '\n';
  await settled();
  eq([t.value, lineBreaksOf(t), t.matches(':state(empty)')], ['\n', ['\n', '<br>'], false], 'one line break alone');
  t.value = 'a\n';
  await settled();
  t.focus();
  await drive([{ type: 'b' }]);
  await settled();
  eq(t.value, 'a\nb', 'typing after a closing line break lands on the empty last line');

  const paste = (el, text) => { const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (type) => (type === 'text/plain' ? text : '') } }); return !el.dispatchEvent(e); };
  t.value = '';
  await settled();
  t.focus();
  eq([paste(part, 'one\r\ntwo\r\n\r\nthree\rfour'), t.value], [true, 'one\ntwo\n\nthree\nfour'], 'a pasted CRLF (and a lone CR) becomes \\n, and the blank line stays');
  t.value = '';
  await settled();
  t.focus();
  paste(part, 'x\r\n');
  await settled();
  eq([t.value, data(f).note], ['x\n', 'x\n'], 'a pasted closing line break is kept');
  t.maxlength = 4;
  t.value = '';
  await settled();
  paste(part, 'ab\r\ncd');
  await settled();
  eq(t.value, 'ab\nc', 'maxlength counts a line break as one character');
  t.maxlength = Infinity;

  t.value = '';
  await settled();
  t.focus();
  const before = log.length;
  await drive([{ type: 'a' }, { press: 'Enter' }, { type: 'b' }, { press: 'Enter' }]);
  await settled();
  eq([log.length, t.value], [before, 'a\nb\n'], 'Enter in the textarea inserts a line break and submits nothing');
  const alone = await form('<ui-textarea id="t" name="n" aria-label="Note"></ui-textarea>');
  const aloneLog = submitsOf(alone);
  alone.querySelector('#t').focus();
  await drive([{ type: 'a' }, { press: 'Enter' }, { type: 'b' }]);
  await settled();
  eq([aloneLog.length, alone.querySelector('#t').value], [0, 'a\nb'], 'a lone textarea in a form with no button: Enter does not submit it either');
});

await test('ui-textarea: one Tab stop, also when it overflows (a capped height, dragged smaller): Tab and Shift+Tab pass from the field before to the text and on to the field after, in every engine (WebKit\'s Tab passes buttons by); the text scrolls and the box keeps its height', async () => {
  const lines = Array.from({ length: 30 }, (_, i) => `Line ${i + 1}`).join('&#10;');
  for (const cap of ['height: 80px', 'max-height: 80px', '']) {
    const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><input id="b1" aria-label="Before"><ui-textarea id="a" aria-label="a" value="${lines}" style="${cap}"></ui-textarea><input id="b2" aria-label="After"></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const a = root.querySelector('#a'), part = textPart(a), at = cap || 'a height by its lines';
    const scrolls = [a, part].some((n) => n.scrollHeight > n.clientHeight + 1);
    eq([scrolls, a.getBoundingClientRect().height === 80], [!!cap, !!cap], `${at}: the lines overflow the box only when its height is capped, and the box keeps that height`);
    root.querySelector('#b1').focus();
    const stops = [];
    for (let i = 0; i < 2; i++) { await drive([{ press: 'Tab' }]); stops.push(document.activeElement === part ? 'text' : document.activeElement?.id || document.activeElement?.localName); }
    for (let i = 0; i < 2; i++) { await drive([{ press: 'Shift+Tab' }]); stops.push(document.activeElement === part ? 'text' : document.activeElement?.id || document.activeElement?.localName); }
    eq(stops, ['text', 'b2', 'text', 'b1'], `${at}: Tab and Shift+Tab stop at the text once`);
  }
});

await test('ui-textarea: rows set the height (60, 110 at 14px); mono is label size; the corner is the control\'s', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-textarea id="a" aria-label="a"></ui-textarea><ui-textarea id="b" rows="5" aria-label="b"></ui-textarea><ui-textarea id="m" mono rows="5" aria-label="m"></ui-textarea></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (id) => row.querySelector('#' + id), h = (id) => Math.round(q(id).getBoundingClientRect().height * 100) / 100;
  eq([h('a'), h('b'), q('a').style.getPropertyValue('--rows'), q('b').style.getPropertyValue('--rows')], [60, 110, '2', '5'], 'rows 2 is two controls, rows 5 is five lines and the box');
  q('a').rows = 5;
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  eq([h('a'), q('a').style.getPropertyValue('--rows')], [110, '5'], 'rows follows a later write');
  const label = stage.appendChild(document.createElement('i'));
  label.style.fontSize = 'var(--type-label)';
  const small = px(label, 'fontSize'); label.remove();
  const mono = px(q('m').querySelector('[data-part="text"]'), 'fontSize'), plain = px(textPart(q('b')), 'fontSize');
  eq([mono, plain, mono < plain, getComputedStyle(q('m')).fontFamily !== getComputedStyle(q('b')).fontFamily, h('m')], [small, 14, true, true, Math.round((5 * 1.5 * small + 10) * 100) / 100], 'mono sets the label size, in the monospace face, on a line and a half');
  const radius = px(q('i'), 'borderTopLeftRadius');
  eq([px(q('a'), 'borderTopLeftRadius'), radius, px(q('a'), 'borderTopWidth'), getComputedStyle(q('a')).resize, px(textPart(q('a')), 'borderTopWidth'), px(textPart(q('a')), 'paddingLeft')], [8, 8, 1, 'vertical', 0, 9], 'the corner is the control\'s, the border and resize are on the element and the padding on the text part that fills it, 2M less the border inline (D112)');
  eq([getComputedStyle(q('a')).outlineStyle, getComputedStyle(textPart(q('a'))).outlineStyle], ['none', 'none'], 'no ring while not focused');
  textPart(q('a')).focus();
  eq([getComputedStyle(q('a')).outlineStyle !== 'none', getComputedStyle(textPart(q('a'))).outlineStyle], [true, 'none'], 'the focus ring is the element\'s, not the part\'s');
});

await test('ui-textarea: a press anywhere in the box keeps or gives focus to the text and fires no change; below the last line the caret goes to the end, on the text it goes where pressed; a press outside commits', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px;margin:30px"><ui-textarea id="t" rows="5" aria-label="t"></ui-textarea><button id="other">other</button></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const t = row.querySelector('#t'), part = textPart(t), changes = [];
  row.addEventListener('change', () => changes.push(t.value));
  t.value = 'one';
  t.focus();
  await drive([{ type: 'X' }]);
  eq([t.value, document.activeElement === part, changes.length], ['oneX', true, 0], 'typing, focused, nothing committed');
  const box = t.getBoundingClientRect();
  const other = row.querySelector('#other').getBoundingClientRect();
  await drive([{ click: [other.left + other.width / 2, other.top + other.height / 2] }]);
  await settled();
  eq([document.activeElement === part, changes], [false, ['oneX']], 'the opposite first: a press outside the box (on a button) blurs and commits');
  t.focus();
  await drive([{ type: 'Y' }]);
  await drive([{ click: [box.left + box.width / 2, box.bottom - 8] }]);
  await settled();
  eq([document.activeElement === part, changes.length], [true, 1], 'a press low in the box, below the text: still focused, nothing committed');
  await drive([{ type: 'Z' }]);
  eq(t.value, 'oneXYZ', 'and typing goes on at the end');
  const text = part.firstChild, r = document.createRange();
  r.setStart(text, 1); r.collapse(true);
  const at = r.getClientRects()[0] ?? r.getBoundingClientRect();
  await drive([{ click: [at.left, at.top + at.height / 2] }]);
  await drive([{ type: 'Q' }]);
  eq([t.value, document.activeElement === part, changes.length], ['oQneXYZ', true, 1], 'a press on the first line\'s text puts the caret there');
  await drive([{ click: [box.left + 3, box.top + box.height / 2] }]);
  await drive([{ type: 'E' }]);
  eq([t.value, document.activeElement === part, changes.length], ['oQneXYZE', true, 1], 'a press in the box\'s padding focuses the text and puts the caret at the end');
  await drive([{ click: [box.left + 0.5, box.top + box.height / 2] }]);
  await drive([{ type: 'F' }]);
  eq([t.value, document.activeElement === part, changes.length], ['oQneXYZEF', true, 1], 'a press on the border keeps the focus, caret at the end');
  const size = box.height;
  // Whether a trusted drag of a native textarea's corner resizes it at all is the engine's: WebKit on Linux does not (L-397, D196). The box has to do what a native one does there.
  const nat = Object.assign(document.createElement('textarea'), { style: 'position:fixed;left:8px;top:8px;width:200px;height:80px;resize:vertical' });
  document.body.append(nat);
  const nb = nat.getBoundingClientRect();
  await drive([{ down: [nb.right - 4, nb.bottom - 4] }, { move: [nb.right - 4, nb.bottom + 36] }, { up: [nb.right - 4, nb.bottom + 36] }]);
  const nativeDrags = nat.getBoundingClientRect().height > nb.height + 20;
  nat.remove();
  if (/Mac/.test(navigator.platform)) eq(nativeDrags, true, 'the native probe itself drags on macOS, so the line below is held there');
  await drive([{ down: [box.right - 4, box.bottom - 4] }, { move: [box.right - 4, box.bottom + 36] }, { up: [box.right - 4, box.bottom + 36] }]);
  eq(t.getBoundingClientRect().height > size + 20, nativeDrags, 'the resize corner still drags the box taller, where a native textarea\'s does');
  t.disabled = true;
  await settled();
  part.blur();
  await drive([{ click: [box.left + box.width / 2, box.bottom - 8] }]);
  eq(document.activeElement === part, false, 'a disabled box takes no focus from a press below its text');
});

await test('ui-textarea: typed lines, hand-built divs, reset, restore, required, minlength and change on blur', async () => {
  const f = await form('<ui-textarea id="t" name="n" required minlength="4" aria-label="t"></ui-textarea><ui-textarea id="r" name="r" value="x\ny" aria-label="r"></ui-textarea>');
  await settled();
  const t = f.querySelector('#t'), r = f.querySelector('#r'), part = textPart(t), changes = [];
  f.addEventListener('change', (e) => changes.push(e.target.id + ':' + e.target.value));
  eq([t.validity.valueMissing, r.value, textPart(r).textContent], [true, 'x\ny', 'x\ny'], 'first: required and empty, a default with a line break');
  // A value that ends in a line break, typed with real keys: the browser's phantom last line is not read as a second one.
  t.focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }, { press: 'Enter' }]);
  await settled();
  eq([t.value, t.validity.valueMissing, t.validity.tooShort, t.validity.valid], ['ab\n\n', false, false, true], 'ab, Enter, Enter: two line breaks count: four characters');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  eq([t.value, t.validity.tooShort], ['ab', true], 'two Backspaces: too short after the user edit');
  await drive([{ press: 'Enter' }]);
  await settled();
  eq([t.value, t.validity.tooShort], ['ab\n', true], 'a trailing line break is one character: three is still too short');
  await drive([{ type: 'c' }]);
  await settled();
  eq([t.value, t.validity.valid], ['ab\nc', true], 'four characters, valid');
  eq(changes, [], 'no change yet');
  part.blur();
  eq(changes, ['t:ab\nc'], 'change fires on blur with the lines');
  // Hand-built divs.
  const dom = async (html) => { part.innerHTML = html; part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' })); await settled(); return t.value; };
  eq(await dom('<div>a</div><div><br></div><div>b</div>'), 'a\n\nb', 'three divs, the middle one empty: a, a blank line, b');
  eq(await dom('<div>a</div><div>b</div>'), 'a\nb', 'two divs');
  eq(await dom('x<div>y</div>'), 'x\ny', 'text, then a div');
  eq(await dom('<div><br></div><div>b</div>'), '\nb', 'an empty first div, then b');
  // What a browser shows as lines: a div is a block, an empty one has no height, a <br> alone in one is an empty line.
  eq(await dom('<div>a</div>b'), 'a\nb', 'a div, then text');
  eq(await dom('x<div>y</div>z'), 'x\ny\nz', 'text, a div, text');
  eq(await dom('<div><div>a</div><div>b</div></div><div>c</div>'), 'a\nb\nc', 'nested divs');
  eq(await dom('<div>a</div><div></div><div>b</div>'), 'a\nb', 'an empty div has no height: no line');
  eq(await dom('a<br><br>b'), 'a\n\nb', 'br, br: a blank line');
  eq(await dom('<div>a<br></div><div>b</div>'), 'a\nb', 'a br that ends a div\'s text adds no line');
  // Reset and restore with lines.
  t.value = 'p\nq\n';
  r.value = 'changed\n';
  await settled();
  f.reset();
  await settled();
  eq([t.value, r.value, textPart(r).textContent, data(f).r], ['', 'x\ny', 'x\ny', 'x\ny'], 'a reset returns a multi-line default, and empties the other');
  r.formStateRestoreCallback('k\n\nl\n');
  await settled();
  eq([r.value, data(f).r, lineBreaksOf(r)], ['k\n\nl\n', 'k\n\nl\n', ['k\n\nl\n', '<br>']], 'restore puts a multi-line value back, with its closing br');
});
