// Refusals and the new surface, on the tree after the range only. refuse(el, when?) cancels beforechange (when the predicate holds).
import { settled } from '/kit/core/signals.js';
import { RadioContext } from '/kit/components/radio-group/radio-group.js';
const stage = document.getElementById('stage');
const out = {};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const mid = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };
const part = (el) => el.querySelector(':scope > [data-part="text"]');
let log = [];
for (const type of ['click', 'input', 'change', 'step', 'beforechange']) document.addEventListener(type, (e) => {
  const t = e.target; if (t.dataset?.part === 'text') return;
  log.push(`${type} on ${t.localName}${t.getAttribute?.('value') && t.localName !== 'ui-input' ? `(${t.getAttribute('value')})` : ''}${e instanceof InputEvent ? ` ${e.inputType}/${JSON.stringify(e.data)}` : ''}${type === 'beforechange' ? ' ' + JSON.stringify({ v: e.detail.value, p: e.detail.previous, r: e.detail.reason, s: e.detail.source, x: e.cancelable }) : ''}`);
}, { capture: true });
document.addEventListener('invalid', (e) => e.preventDefault(), { capture: true });
const st = (el) => {
  const v = el.validity; const flags = v ? Object.keys(Object.getPrototypeOf(v)).filter((k) => v[k] === true).join(',') : '';
  const a = document.activeElement, p = part(el), sel = getSelection(); let caret = '';
  if (p && sel.rangeCount && p.contains(sel.anchorNode)) { const r = document.createRange(); r.selectNodeContents(p); r.setEnd(sel.focusNode, sel.focusOffset); caret = ` caret=${r.toString().length}`; }
  return `STATE value=${JSON.stringify(el.value)}${p ? ` text=${JSON.stringify(p.innerText)} html=${JSON.stringify(p.innerHTML)}` : ''} validity=[${flags}] userInvalid=${el.matches(':state(user-invalid)')} open=${el.open} active=${a?.localName}${a?.localName === 'ui-radio' ? `(${a.getAttribute('value')})` : ''}${caret}${el.form ? ' form=' + JSON.stringify([...new FormData(el.form)]) : ''}`;
};
const run = async (name, markup, fn) => {
  stage.innerHTML = markup; await settled(); await settled(); await wait(30);
  log = [];
  const el = stage.querySelector('[data-t]') ?? stage.firstElementChild;
  try { await fn(el, (label) => { log.push(`-- ${label}: ${st(el)}`); }); await settled(); await wait(30); log.push(st(el)); } catch (e) { log.push('THROW ' + (e?.stack ?? e)); }
  document.activeElement?.blur?.();
  out[name] = log;
};
const refuse = (el, when = () => true) => el.addEventListener('beforechange', (e) => { if (when(e.detail)) e.preventDefault(); });
const paste = (el, text) => { const p = part(el); p.focus(); const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (t) => (t === 'text/plain' ? text : '') } }); p.dispatchEvent(e); };

for (const tag of ['ui-input', 'ui-textarea']) {
  await run(`${tag}: refuse everything: type, blur, then allowed typing`, `<form><${tag} data-t name="n" aria-label="N" required minlength="3" value="ab"></${tag}></form>`, async (el, mark) => {
    let on = true; refuse(el, () => on);
    el.focus(); await drive([{ press: 'ArrowLeft' }, { type: 'xy' }]); mark('refused typing'); await drive([{ press: 'Backspace' }]); mark('refused backspace'); await drive([{ press: 'Tab' }]); mark('blur');
    on = false; el.focus(); await drive([{ press: 'ArrowLeft' }, { type: 'z' }]); mark('allowed'); await drive([{ press: 'Tab' }]);
  });
  await run(`${tag}: refuse digits only, type a1b2`, `<${tag} data-t aria-label="N"></${tag}>`, async (el, mark) => { refuse(el, (d) => /\d/.test(d.value)); el.focus(); await drive([{ type: 'a1b2' }]); mark('typed'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: refused paste with line breaks`, `<${tag} data-t aria-label="N" value="0"></${tag}>`, async (el, mark) => { refuse(el); el.focus(); paste(el, '1\n2\r\n3'); mark('pasted'); await wait(20); mark('later'); await drive([{ type: 'q' }]); mark('typed after, still refused'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: paste refused only when it holds "1"`, `<${tag} data-t aria-label="N" value="0"></${tag}>`, async (el, mark) => { refuse(el, (d) => d.value.includes('1')); el.focus(); paste(el, '1\n2\r\n3'); mark('pasted'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: maxlength paste refused, then allowed paste in the same task`, `<${tag} data-t aria-label="N" maxlength="5"></${tag}>`, async (el, mark) => { let n = 0; refuse(el, () => n++ === 0); el.focus(); paste(el, 'abc'); paste(el, 'def'); mark('two pastes, first refused'); paste(el, ''); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: refused edit, then a same-value input in the same task is announced?`, `<${tag} data-t aria-label="N" value="ab"></${tag}>`, async (el, mark) => { refuse(el); const p = part(el); p.focus(); p.textContent = 'abc'; p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'c' })); p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '' })); mark('same task'); await wait(5); p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '' })); mark('next task'); });
  await run(`${tag}: listener writes another value during beforechange`, `<${tag} data-t aria-label="N"></${tag}>`, async (el, mark) => { el.addEventListener('beforechange', (e) => { if (e.detail.value === 'a') { e.preventDefault(); el.value = 'A'; } }); el.focus(); await drive([{ type: 'ab' }]); mark('typed'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: setValue, clear, readonly, then blur`, `<form><${tag} data-t name="n" aria-label="N" required></${tag}></form>`, async (el, mark) => { mark('ret ' + el.setValue('hello')); mark('clear ' + el.clear()); el.focus(); await drive([{ type: 'k' }]); mark('typed'); mark('setValue while focused ' + el.setValue('zz')); await drive([{ press: 'Tab' }]); mark('blur'); el.readonly = true; mark('readonly ' + el.setValue('no')); });
}
await run('ui-number: refuse step, refuse typing; setValue junk', '<form><ui-number data-t name="n" aria-label="N" min="0" max="10" value="2"></ui-number></form>', async (el, mark) => {
  let on = true; refuse(el, () => on); el.focus(); await drive([{ press: 'ArrowUp' }]); mark('refused step'); await drive([{ type: '9' }]); mark('refused typing'); await drive([{ press: 'Tab' }]); mark('blur');
  on = false; mark('setValue abc ' + el.setValue('abc')); mark('setValue 99 ' + el.setValue(99)); mark('increment ' + el.increment()); mark('setValue null ' + el.setValue(null));
});
const slider = '<form><ui-slider data-t name="s" aria-label="S" min="0" max="100" step="5" value="50" style="width:200px"></ui-slider></form>';
await run('ui-slider: refused press, allowed move, release', slider, async (el, mark) => { refuse(el, (d) => d.reason === 'track-press'); const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }]); mark('down'); await drive([{ move: [b.left + 120, y] }]); mark('moved'); await drive([{ up: [b.left + 120, y] }]); });
await run('ui-slider: allowed press, refused moves, release', slider, async (el, mark) => { refuse(el, (d) => d.reason === 'drag'); const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }]); mark('down'); await drive([{ move: [b.left + 120, y] }, { move: [b.left + 160, y] }]); mark('moved'); await drive([{ up: [b.left + 160, y] }]); });
await run('ui-slider: everything refused: key, drag, release, cancel', slider, async (el, mark) => { refuse(el); el.focus(); await drive([{ press: 'ArrowRight' }]); const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }, { move: [b.left + 120, y] }, { up: [b.left + 120, y] }]); mark('released'); await drive([{ down: [b.left + 40, y] }, { move: [b.left + 120, y] }]); el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1, isPrimary: true })); mark('cancelled'); await drive([{ up: [b.left + 120, y] }]); });
await run('ui-slider: actions with odd arguments', slider, async (el, mark) => { for (const v of ['abc', '', null, undefined, 62, '1e3', -5]) mark(`setValue(${JSON.stringify(v)}) -> ${el.setValue(v)}`); mark('increment ' + el.increment()); el.value = '100'; mark('increment at max ' + el.increment()); el.disabled = true; await settled(); mark('disabled decrement ' + el.decrement()); el.disabled = false; });
const select = (attrs = '') => `<form><ui-select data-t name="c" aria-label="C" ${attrs}><div data-part="list"><ui-option value="a">Apple</ui-option><ui-option value="b">Banana</ui-option><ui-option value="c" disabled>Cherry</ui-option><ui-option value="d">Date</ui-option><ui-option value="b">Banana two</ui-option><ui-option>Elder</ui-option></div></ui-select></form>`;
const opt = (el, i) => el.querySelectorAll('ui-option')[i];
await run('ui-select: refused click pick, refused key pick', select(), async (el, mark) => { refuse(el); await drive([{ click: mid(el) }]); await wait(50); await drive([{ click: mid(opt(el, 1)) }]); await wait(50); mark('click refused'); el.focus(); await drive([{ press: 'Enter' }, { press: 'ArrowDown' }, { press: 'Enter' }]); await wait(50); mark('key refused'); await drive([{ press: 'Enter' }, { press: 'ArrowDown' }, { press: 'Tab' }]); await wait(50); mark('tab refused'); });
await run('ui-select: actions', select(), async (el, mark) => { for (const v of ['b', 'Banana two', 'date', 'Cherry', 'c', 'nope', 'Elder', '', 'a', 'a']) mark(`setValue(${JSON.stringify(v)}) -> ${el.setValue(v)}`); mark('setOpen(true) ' + el.setOpen(true)); await wait(50); mark('setValue open ' + el.setValue('d')); mark('close ' + el.close()); mark('close again ' + el.close()); mark('items ' + JSON.stringify(el.items())); el.disabled = true; await settled(); mark('disabled setValue ' + el.setValue('b') + ' setOpen ' + el.setOpen(true)); el.disabled = false; });
await run('ui-select: no options yet, setValue; placeholder', '<ui-select data-t aria-label="C" placeholder="Pick"><div data-part="list"></div></ui-select>', async (el, mark) => { mark('setValue ' + el.setValue('x')); });
const radios = (attrs = '') => `<form><ui-radio-group data-t name="p" aria-label="P" ${attrs}><ui-radio value="a">A</ui-radio><ui-radio value="b">Bee</ui-radio><ui-radio value="c" disabled>C</ui-radio><ui-radio value="d">D</ui-radio></ui-radio-group></form>`;
const radio = (el, i) => el.querySelectorAll('ui-radio')[i];
await run('ui-radio-group: refused click, Space and arrow', radios('value="a"'), async (el, mark) => { refuse(el); await drive([{ click: mid(radio(el, 1)) }]); mark('click refused'); radio(el, 0).focus(); await drive([{ press: 'ArrowDown' }]); mark('arrow refused'); await drive([{ press: 'Space' }]); mark('space refused'); await drive([{ press: 'ArrowDown' }]); mark('arrow again'); await drive([{ press: 'Tab' }]); await drive([{ press: 'Shift+Tab' }]); mark('tab out and back'); });
await run('ui-radio-group: actions and the context with the old one-argument select', radios('value="a"'), async (el, mark) => { for (const v of ['b', 'Bee', 'D', 'c', 'nope']) mark(`setValue(${JSON.stringify(v)}) -> ${el.setValue(v)}`); mark('select(a) ' + el.select('a') + ' select(c) ' + el.select('c')); mark('items ' + JSON.stringify(el.items())); let group; radio(el, 0).dispatchEvent(new CustomEvent('context-request', { bubbles: true, composed: true, detail: { context: RadioContext, callback: (v) => { group = v; } } })); mark('context ' + (group ? Object.keys(group) : 'none')); try { group?.select('b'); mark('one-argument select ok'); } catch (e) { mark('one-argument select THROWS ' + e); } });
await run('ui-button: press()', '<form><ui-input name="n" value="1" aria-label="N"></ui-input><ui-button data-t type="submit">Go</ui-button></form>', async (el, mark) => { let n = 0; el.form.addEventListener('submit', (e) => { e.preventDefault(); n++; }); mark('press ' + el.press() + ' submits ' + n); el.disabled = true; await settled(); mark('disabled press ' + el.press() + ' submits ' + n); });
window.probe = out;
