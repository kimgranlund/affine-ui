// Tests of <block-composer>'s list of matches and of its send button with no voice part (kit/blocks/composer, D257). Trusted keys and presses through drive(); a composition is synthetic, no driver has one.
import '../blocks/composer/composer.define.js';
import { eq, test, mount, drive, wait, mid, textOf, near, frames } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/text-field/text-field.css', '../components/textarea/textarea.css', '../components/button/button.css', '../components/icon/icon.css', '../components/option/option.css', '../blocks/composer/composer.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const row = (value, label, attrs = '', end = '') => `<ui-option value="${value}"${attrs}><span data-part="label">${label}</span>${end ? `<span data-part="end">${end}</span>` : ''}</ui-option>`;
const AT = `<div role="group" data-trigger="@"><span data-part="label">Context</span>${row('gap', 'Space between groups')}${row('text', 'Note text')}${row('switch', 'Switch')}</div>`;
const SLASH = `<div role="group" data-trigger="/"><span data-part="label">Model</span>${row('fable', 'Fable')}${row('sonnet', 'Sonnet', ' aria-selected="true"', 'In use')}${row('haiku', 'Haiku')}</div>`
  + `<div role="group" data-trigger="/"><span data-part="label">Thinking</span>${row('low', 'Think: Low')}${row('high', 'Think: High', ' aria-selected="true"')}</div>`;
const markup = ({ attrs = '', groups = AT + SLASH } = {}) => `<block-composer${attrs}><ui-textarea data-part="input" aria-label="Message" rows="1"></ui-textarea>`
  + `<div data-part="bar"><ui-button variant="quiet" data-trigger="@">Context</ui-button><ui-button variant="quiet" data-trigger="/">Commands</ui-button>`
  + `<ui-button data-part="send" variant="primary" aria-label="Send" disabled><ui-icon name="arrow-up"></ui-icon></ui-button><ui-button data-part="stop" variant="primary" aria-label="Stop" hidden><ui-icon name="stop"></ui-icon></ui-button></div>`
  + `<div data-part="matches" aria-label="Matches">${groups}</div></block-composer>`;
const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent);
// The frames are the list's: a list that narrows is placed again in the next one, so a press aimed before it would miss.
const settle = async () => { await settled(); await wait(0); await settled(); await frames(); };
/** A composer at the bottom of the window (`at`: its fixed place), its events logged. */
const fixture = async ({ at = 'left:20px;bottom:20px', ...options } = {}) => {
  const w = await mount(`<div class="scope" style="position:fixed;${at};width:320px;font-size:14px">${markup(options)}</div>`);
  const bc = w.querySelector('block-composer'), p = (n) => bc.querySelector(`[data-part="${n}"]`);
  const f = { w, bc, input: p('input'), text: textOf(p('input')), send: p('send'), stop: p('stop'), list: p('matches'), log: [] };
  for (const type of ['submit', 'pick']) bc.addEventListener(type, (e) => f.log.push([type, type === 'pick' ? `${e.detail.trigger}${e.detail.value}` : e.detail.text]));
  f.button = (t) => bc.querySelector(`ui-button[data-trigger="${t}"]`);
  f.open = () => f.list.matches(':popover-open');
  f.rows = () => [...f.list.querySelectorAll('ui-option')].filter((o) => o.checkVisibility()).map((o) => o.value);
  f.active = () => f.list.querySelector('ui-option:state(active)')?.value ?? null;
  f.input.focus();
  await settle();
  return f;
};
const type = async (s) => { await drive([{ type: s }]); await settle(); };
const keys = async (...list) => { await drive(list.map((k) => ({ press: k }))); await settle(); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };

await test('composer matches: a typed character opens its own groups over the box, focus stays in the text, which names the active row; Down and Up move and wrap (D257)', async () => {
  const f = await fixture();
  eq([f.open(), f.text.getAttribute('role'), f.text.getAttribute('aria-multiline')], [false, 'textbox', 'true'], 'at rest: closed, a text box of several lines');
  await type('@');
  eq([f.open(), f.rows(), f.active()], [true, ['gap', 'text', 'switch'], 'gap'], 'the groups of @ only, the first row active');
  eq([document.activeElement === f.text, f.text.getAttribute('role'), f.text.getAttribute('aria-expanded'), f.text.getAttribute('aria-controls') === f.list.id, f.text.hasAttribute('aria-multiline')], [true, 'combobox', 'true', true, false], 'the text keeps focus and says it is open');
  const named = () => document.getElementById(f.text.getAttribute('aria-activedescendant'))?.value;
  eq([named(), f.list.getAttribute('role'), f.button('@').getAttribute('aria-expanded'), f.button('/').getAttribute('aria-expanded')], ['gap', 'listbox', 'true', 'false'], 'the active row is named');
  await keys('ArrowDown'); eq([f.active(), named()], ['text', 'text'], 'Down');
  await keys('ArrowDown', 'ArrowDown'); eq(f.active(), 'gap', 'Down wraps');
  await keys('ArrowUp'); eq(f.active(), 'switch', 'Up wraps');
  await keys('Backspace');
  eq([f.open(), f.text.getAttribute('role'), f.text.hasAttribute('aria-expanded'), f.text.hasAttribute('aria-activedescendant'), f.text.getAttribute('aria-multiline')], [false, 'textbox', false, false, 'true'], 'the character erased: closed, a text box again');
  f.w.remove();
});

await test('composer matches: Enter picks at the caret, in the middle of the text, sends nothing, and Undo brings the letters back (D257)', async () => {
  const f = await fixture();
  await type('make  bigger');
  for (let i = 0; i < 7; i++) await keys('ArrowLeft');
  await type('@sp');
  eq([f.input.value, f.rows(), f.active()], ['make @sp bigger', ['gap'], 'gap'], 'narrowed by the letters before the caret');
  await keys('Enter');
  eq([f.open(), f.input.value, f.log], [false, 'make  bigger', [['pick', '@gap']]], 'the pick, the letters gone, nothing sent');
  await keys('ControlOrMeta+z');
  // WebKit's Undo takes the typing and the erasing back in one step, on a plain editable element and a Backspace too, so there Redo is what shows the pick is on its stack.
  if (webkit) { eq(f.input.value === 'make  bigger', false, 'Undo steps back'); await keys('ControlOrMeta+Shift+z'); eq(f.input.value, 'make  bigger', 'Redo steps forward'); } else eq(f.input.value, 'make @sp bigger', 'Undo brings them back');
  eq(f.open(), false, 'an Undo opens nothing');
  await keys('End'); await keys('Enter');
  eq(f.log.at(-1)[0], 'submit', 'Enter then sends');
  f.w.remove();
});

await test('composer matches: Tab picks and focus stays; a held Enter picks once and sends nothing (D257)', async () => {
  const f = await fixture();
  await type('x @no');
  await keys('Tab');
  eq([f.log, document.activeElement === f.text, f.input.value], [[['pick', '@text']], true, 'x '], 'Tab picked');
  await type('@no');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await settle();
  eq([f.log.length, f.input.value], [2, 'x '], 'one pick, no send');
  f.w.remove();
});

await test('composer matches: Escape closes and keeps the text, and that word stays closed; the next one opens (D257)', async () => {
  const f = await fixture();
  await type('@s');
  eq(f.open(), true, 'open');
  await keys('Escape');
  eq([f.open(), f.input.value], [false, '@s'], 'closed, the text kept');
  await type('w');
  eq(f.open(), false, 'the same word stays closed');
  await type(' @');
  eq(f.open(), true, 'the next word opens');
  await keys('Escape', 'Enter');
  eq(f.log, [['submit', '@sw @']], 'Enter sends as written');
  f.w.remove();
});

await test('composer matches: a character inside a word opens nothing; after a space or a line break it does (D257)', async () => {
  const f = await fixture();
  for (const s of ['and/or', ' https://e.com/a', ' a@b.c']) { for (const c of s) { await drive([{ type: c }]); await settle(); eq(f.open(), false, `closed after ${c} of ${s}`); } }
  await keys('Shift+Enter');
  await type('/');
  eq([f.open(), f.rows().length], [true, 5], 'after a line break');
  await type(' ');
  eq(f.open(), false, 'a space ends the word');
  await type('@s');
  await keys('ArrowLeft', 'ArrowLeft');
  eq(f.open(), false, 'the caret left the word');
  f.w.remove();
});

await test('composer matches: with nothing matching the list is closed and Enter sends the text as written (D257)', async () => {
  const f = await fixture();
  await type('@z');
  eq(f.open(), false, 'no match, no list');
  await keys('Backspace');
  eq([f.open(), f.rows().length], [true, 3], 'open again as the letters match');
  await type('zz');
  await keys('Enter');
  eq([f.log, f.input.value], [[['submit', '@zz']], ''], 'sent');
  f.w.remove();
});

await test('composer matches: a composition is left alone: its Enter neither picks nor sends, and the rows are read again when it ends (D257)', async () => {
  const f = await fixture();
  await type('@');
  const enter = () => f.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true }));
  f.text.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  document.execCommand('insertText', false, 'no');
  await settle();
  eq([enter(), f.log, f.rows().length], [true, [], 3], 'composing: Enter is the input method\'s and the rows are as they were');
  f.text.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'no' }));
  await settle();
  eq([f.open(), f.rows()], [true, ['text']], 'ended: narrowed');
  f.w.remove();
});

await test('composer matches: the row in use is marked and the list opens on it; a disabled row is passed over; a change of the mark is followed (D257)', async () => {
  const f = await fixture();
  await type('/');
  const on = () => [...f.list.querySelectorAll('ui-option:state(selected)')].map((o) => o.value);
  eq([f.active(), on(), f.list.getAttribute('aria-multiselectable')], ['sonnet', ['sonnet', 'high'], 'true'], 'lit on the first in use; both marked');
  await type('t');
  eq([f.rows(), f.active()], [['sonnet', 'low', 'high'], 'sonnet'], 'narrowed: the first match');
  await keys('Backspace', 'Backspace');
  const [fable, sonnet, haiku] = f.list.querySelectorAll('[data-trigger="/"] ui-option');
  sonnet.removeAttribute('aria-selected'); haiku.setAttribute('aria-selected', 'true'); fable.disabled = true;
  await settle();
  await type('/');
  eq([f.active(), on()], ['haiku', ['haiku', 'high']], 'the new row in use');
  await keys('ArrowUp', 'ArrowUp');
  eq(f.active(), 'high', 'up from Sonnet wraps past the disabled first row');
  await click(fable);
  eq([f.log, f.open(), document.activeElement === f.text], [[], true, true], 'a press on a disabled row picks nothing, and focus is still on the text');
  await keys('Backspace');
  haiku.removeAttribute('aria-selected'); f.list.querySelector('[value="high"]').removeAttribute('aria-selected');
  await type('/');
  eq(f.active(), 'sonnet', 'with none in use, the first that may be picked');
  f.w.remove();
});

await test('composer matches: a bar button opens the list at the caret with nothing written; its letters narrow; a second press closes; a press picks and focus is on the text (D257)', async () => {
  const f = await fixture();
  await type('one two');
  await keys('ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  await click(f.button('@'));
  eq([f.open(), f.rows(), f.input.value, document.activeElement === f.text], [true, ['gap', 'text', 'switch'], 'one two', true], 'open, nothing written');
  await click(f.button('@'));
  eq(f.open(), false, 'a second press closes');
  await click(f.button('@'));
  await click(f.button('/'));
  eq([f.open(), f.rows().length], [true, 5], 'the other button changes the list');
  await type('ha');
  eq([f.input.value, f.rows()], ['one hatwo', ['haiku']], 'typed at the caret, narrowed');
  await click(f.list.querySelector('ui-option[value="haiku"]'));
  eq([f.log, f.input.value, document.activeElement === f.text], [[['pick', '/haiku']], 'one two', true], 'picked by a press, focus on the text');
  f.button('@').focus();
  await keys('Enter');
  eq([f.open(), document.activeElement === f.text, f.log.length], [true, true, 1], 'by keyboard: open, focus on the text, nothing picked');
  await keys('Escape');
  eq([f.open(), f.input.value], [false, 'one two'], 'Escape leaves no character');
  f.button('@').focus();
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await settle();
  eq([f.open(), f.log.length], [true, 1], 'held on the button: open, nothing picked');
  await type('sw');
  eq([f.input.value, f.rows()], ['one swtwo', ['switch']], 'the caret is where it was');
  f.w.remove();
});

await test('composer matches: while busy a pick is not queued and Enter with text still queues (D159); disabled, nothing opens and an open list closes (D257)', async () => {
  const f = await fixture({ attrs: ' busy' });
  await type('@no'); await keys('Enter');
  eq([f.log, f.bc.matches(':state(queued)')], [[['pick', '@text']], false], 'the pick, nothing queued');
  await type('hi'); await keys('Enter');
  eq(f.bc.matches(':state(queued)'), true, 'queued');
  f.bc.busy = false; await settle();
  eq(f.log.at(-1), ['submit', 'hi'], 'sent as busy ends');
  await type('@'); eq(f.open(), true, 'open');
  f.bc.disabled = true; await settle();
  eq(f.open(), false, 'disabled closes it');
  await click(f.button('@'));
  eq(f.open(), false, 'and its button opens nothing');
  f.w.remove();
});

await test('composer matches: the list is as wide as the box, over it with a gap; under it at the top of the window; it scrolls inside the area that clips the box (D257)', async () => {
  const many = `<div role="group" data-trigger="@">${Array.from({ length: 20 }, (_, i) => row(`r${i}`, `Row ${i}`)).join('')}</div>`;
  const f = await fixture();
  await type('@');
  let l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect();
  near(l.width, b.width, 'as wide'); near(l.left, b.left, 'in line');
  eq(l.bottom < b.top && b.top - l.bottom < 12, true, `over the box (${l.bottom}, ${b.top})`);
  const gap = b.top - l.bottom;
  f.bc.addEventListener('input', () => { f.gap = f.bc.getBoundingClientRect().top - f.list.getBoundingClientRect().bottom; });
  await type('s');
  near(f.gap, gap, 'narrowed, it is over the box at once, with no frame off it');
  f.w.remove();
  const m = await fixture({ at: 'left:20px;top:300px' });
  await type('@');
  eq(m.list.getBoundingClientRect().bottom < m.bc.getBoundingClientRect().top, true, 'over it where both sides have room');
  m.w.remove();
  const t = await fixture({ at: 'left:20px;top:10px', groups: many });
  await type('@');
  l = t.list.getBoundingClientRect(); b = t.bc.getBoundingClientRect();
  eq(l.top > b.bottom && l.bottom <= innerHeight, true, 'under it at the top');
  t.w.remove();
  const c = await fixture({ at: 'left:20px;top:100px;height:300px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end', groups: many + SLASH });
  await type('@');
  l = c.list.getBoundingClientRect(); b = c.bc.getBoundingClientRect();
  eq([l.top >= 100, l.bottom < b.top, c.list.scrollHeight > c.list.clientHeight], [true, true, true], `inside what clips the box (${l.top} to ${l.bottom}, box ${b.top})`);
  await keys('ArrowUp');
  const last = c.list.querySelector('ui-option[value="r19"]').getBoundingClientRect();
  eq([c.active(), last.bottom <= l.bottom && last.top >= l.top], ['r19', true], 'the active row is scrolled to');
  c.w.remove(); await settle();
  document.body.append(c.w); await settle();
  eq([c.open(), c.text.hasAttribute('aria-expanded'), c.rows()], [false, false, []], 'taken out while open and put back: closed');
  c.input.value = ''; c.input.focus(); await type('/');
  eq(c.rows().length, 5, 'and every row it had hidden is back');
  c.w.remove();
});

await test('composer matches: while open the list follows the box: right to left at both edges, a wider box, a taller text, a scroll of what clips it; a move by layout alone closes it (D257)', async () => {
  for (const side of ['left:0', 'right:0']) for (const dir of ['ltr', 'rtl']) {
    const f = await fixture({ at: `${side};bottom:0` });
    f.w.dir = dir; await settle();
    await type('@');
    const over = (what) => { const l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect(); near(l.left, b.left, `${side} ${dir}: ${what}: left`); near(l.width, b.width, `${side} ${dir}: ${what}: width`); eq(b.top - l.bottom > 0 && b.top - l.bottom < 12, true, `${side} ${dir}: ${what}: over the box (${l.bottom}, ${b.top})`); };
    over('opened');
    f.w.style.width = '420px'; await settle(); await frames(); over('wider');
    f.input.style.minHeight = '120px'; await settle(); await frames(); over('taller');
    eq(f.open(), true, 'still open');
    f.w.remove();
  }
  const f = await fixture({ at: 'left:20px;top:80px;height:400px;overflow:auto' });
  f.bc.style.marginTop = '260px'; f.w.append(Object.assign(document.createElement('div'), { style: 'height:600px' }));
  await settle(); await type('@');
  f.w.scrollTop = 40; await settle(); await frames();
  const l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect();
  eq([f.open(), b.top - l.bottom > 0 && b.top - l.bottom < 12, l.top >= 80], [true, true, true], `after a scroll (${l.top} to ${l.bottom}, box ${b.top})`);
  f.bc.style.marginTop = '200px'; await settle(); await frames(); await frames(); await wait(50);
  eq(f.open(), false, 'moved by layout alone: closed');
  f.w.remove();
});

await test('composer: with no voice part Send is always shown, disabled while there is no text, and nothing in the row moves; Stop takes its place (D257)', async () => {
  const f = await fixture();
  const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width].map((n) => Math.round(n * 100) / 100); };
  const at = box(f.send), right = f.bc.getBoundingClientRect().right - f.send.getBoundingClientRect().right;
  eq([f.send.hidden, f.send.hasAttribute('disabled'), right < 14], [false, true, true], `shown, disabled, at the end (${right})`);
  await type('h');
  eq([f.send.hasAttribute('disabled'), box(f.send)], [false, at], 'enabled, in place');
  await click(f.send);
  eq([f.log, f.send.hasAttribute('disabled'), document.activeElement === f.text], [[['submit', 'h']], true, true], 'sent: disabled, focus on the text');
  f.input.value = 'by the page'; await settle();
  eq(f.send.hasAttribute('disabled'), false, 'a text the page writes enables it');
  f.bc.disabled = true; await settle();
  eq(f.send.hasAttribute('disabled'), true, 'disabled with the block');
  f.bc.disabled = false; await settle();
  eq(f.send.hasAttribute('disabled'), false, 'and back');
  f.input.value = ''; await settle();
  f.bc.busy = true; await settle();
  eq([f.send.hidden, f.stop.hidden, box(f.stop)], [true, false, at], 'Stop in the same place');
  f.stop.focus(); f.bc.busy = false; await settle();
  eq([f.send.hidden, f.send.hasAttribute('disabled'), document.activeElement === f.text], [false, true, true], 'ended with no text: Send disabled, focus on the text');
  f.w.remove();
});
