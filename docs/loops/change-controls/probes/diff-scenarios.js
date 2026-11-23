// The differential recorder: the same gestures on the tree before the range and after it. Lines that start "beforechange" are dropped before the diff.
import { settled } from '/kit/core/signals.js';
const stage = document.getElementById('stage');
const out = {};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const mid = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };
const part = (el) => el.querySelector(':scope > [data-part="text"]');
const TYPES = ['click', 'beforeinput', 'input', 'change', 'step', 'submit', 'reset', 'beforechange'];
let log = [];
const ctl = (t) => t.closest?.('ui-input,ui-number,ui-textarea,ui-slider,ui-select,ui-radio-group,ui-checkbox,ui-switch');
for (const type of TYPES) document.addEventListener(type, (e) => {
  const t = e.target, c = ctl(t);
  const where = t.localName + (t.dataset?.part ? `[${t.dataset.part}]` : '') + (t.localName === 'ui-radio' || t.localName === 'ui-option' ? `(${t.getAttribute('value')})` : '');
  const extra = e instanceof InputEvent ? ` ${e.inputType}/${JSON.stringify(e.data)}/c${+e.isComposing}` : '';
  log.push(`${type} on ${where} ${e.constructor.name} b${+e.bubbles}c${+e.composed}x${+e.cancelable}${extra} value=${JSON.stringify(c?.value)}${type === 'beforechange' ? ' ' + JSON.stringify({ v: e.detail.value, p: e.detail.previous, r: e.detail.reason, s: e.detail.source, ev: e.detail.event?.type }) : ''}`);
  if (type === 'submit') e.preventDefault();
}, { capture: true });
document.addEventListener('invalid', (e) => e.preventDefault(), { capture: true });
const st = (el) => {
  const v = el.validity; const flags = v ? Object.keys(Object.getPrototypeOf(v)).filter((k) => v[k] === true).join(',') : '';
  const a = document.activeElement; const p = part(el);
  const sel = getSelection(); let caret = '';
  if (p && sel.rangeCount && p.contains(sel.anchorNode)) { const r = document.createRange(); r.selectNodeContents(p); r.setEnd(sel.focusNode, sel.focusOffset); caret = ` caret=${r.toString().length}`; }
  const fd = el.form ? JSON.stringify([...new FormData(el.form)]) : '';
  return `STATE value=${JSON.stringify(el.value)}${p ? ` text=${JSON.stringify(p.textContent)}` : ''} validity=[${flags}] userInvalid=${el.matches(':state(user-invalid)')} open=${el.open} active=${a?.localName}${a?.dataset?.part ? `[${a.dataset.part}]` : ''}${a?.localName === 'ui-radio' ? `(${a.getAttribute('value')})` : ''}${caret} form=${fd}`;
};
const run = async (name, markup, fn) => {
  stage.innerHTML = markup; await settled(); await settled(); await wait(30);
  log = [];
  const el = stage.querySelector('[data-t]') ?? stage.firstElementChild;
  try { await fn(el, (label) => { log.push(`-- ${label}: ${st(el)}`); }); await settled(); await wait(30); log.push(st(el)); } catch (e) { log.push('THROW ' + (e?.stack ?? e)); }
  document.activeElement?.blur?.();
  out[name] = log;
};
const paste = (el, text) => { const p = part(el); p.focus(); const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (t) => (t === 'text/plain' ? text : '') } }); p.dispatchEvent(e); };
const mod = navigator.platform.startsWith('Mac') ? 'Meta' : 'Control';

for (const tag of ['ui-input', 'ui-textarea', 'ui-number']) {
  const req = tag === 'ui-number' ? '' : 'required minlength="3"';
  await run(`${tag}: type, backspace, blur`, `<form><${tag} data-t name="n" aria-label="N" ${req}></${tag}><button>go</button></form>`, async (el, mark) => {
    el.focus(); await drive([{ type: '12' }]); mark('typed'); await drive([{ press: 'Backspace' }]); mark('bksp'); await drive([{ press: 'Tab' }]); mark('tab');
    el.focus(); await drive([{ type: '3' }, { press: 'Enter' }]); mark('enter'); await drive([{ press: 'Tab' }]);
  });
  await run(`${tag}: maxlength typing and paste`, `<${tag} data-t aria-label="N" maxlength="3"></${tag}>`, async (el, mark) => {
    el.focus(); await drive([{ type: '12345' }]); mark('typed'); await drive([{ press: 'Backspace' }, { press: 'Backspace' }]); paste(el, '6789'); mark('pasted'); await drive([{ press: 'Tab' }]);
  });
  await run(`${tag}: paste with line breaks`, `<${tag} data-t aria-label="N" value="0"></${tag}>`, async (el, mark) => { el.focus(); paste(el, '1\n2\r\n3'); mark('pasted'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: undo`, `<${tag} data-t aria-label="N"></${tag}>`, async (el, mark) => { el.focus(); await drive([{ type: '123' }]); await drive([{ press: `${mod}+z` }]); mark('undo'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: select all, type over, same char`, `<${tag} data-t aria-label="N" value="1"></${tag}>`, async (el, mark) => { el.select(); await drive([{ type: '1' }]); mark('same'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: insertText (one-shot composition in firefox)`, `<${tag} data-t aria-label="N" value="1"></${tag}>`, async (el, mark) => { el.focus(); await drive([{ insert: '23' }]); mark('inserted'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: composition, text first lands at compositionend, input after`, `<${tag} data-t aria-label="N" value="1"></${tag}>`, async (el, mark) => {
    const p = part(el); p.focus();
    p.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    p.textContent = '12'; p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: '2', isComposing: true })); mark('step');
    p.textContent = '13'; p.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '3' })); mark('end');
    p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: '3', isComposing: false })); mark('late input');
    p.blur();
  });
  await run(`${tag}: page reformats in input listener`, `<${tag} data-t aria-label="N"></${tag}>`, async (el, mark) => { el.addEventListener('input', () => { el.value = el.value.replace(/1/g, '7'); }); el.focus(); await drive([{ type: '12' }]); mark('typed'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: reset and restore`, `<form><${tag} data-t name="n" aria-label="N" value="5"></${tag}></form>`, async (el, mark) => { el.focus(); await drive([{ type: '1' }]); el.form.reset(); mark('reset'); el.formStateRestoreCallback?.('9', 'restore'); mark('restore'); await drive([{ press: 'Tab' }]); });
  await run(`${tag}: in ui-field and ui-join, label click then type`, `<ui-field label="Name"><ui-join><${tag} data-t aria-label="N"></${tag}><ui-button>x</ui-button></ui-join></ui-field>`, async (el, mark) => { const l = stage.querySelector('label'); if (l) await drive([{ click: mid(l) }]); mark('label'); await drive([{ type: '4' }, { press: 'Tab' }]); });
}
await run('ui-number: arrows, shift, limits, blur', '<form><ui-number data-t name="n" aria-label="N" min="0" max="12" value="2"></ui-number></form>', async (el, mark) => {
  el.focus(); await drive([{ press: 'ArrowUp' }]); mark('up'); await drive([{ press: 'Shift+ArrowUp' }]); mark('shift up'); await drive([{ press: 'ArrowUp' }]); mark('at max'); await drive([{ press: 'Alt+ArrowDown' }]); mark('alt down');
  await drive([{ type: '1' }, { press: 'ArrowDown' }]); mark('typed then down'); await drive([{ press: 'Tab' }]);
});
await run('ui-number: minlength, step', '<form><ui-number data-t name="n" aria-label="N" minlength="3" value="5"></ui-number></form>', async (el, mark) => { el.focus(); await drive([{ press: 'ArrowUp' }]); mark('up'); await drive([{ press: 'Tab' }]); });
await run('ui-number: required, typed then step then blur', '<form><ui-number data-t name="n" aria-label="N" required></ui-number></form>', async (el, mark) => { el.focus(); await drive([{ press: 'ArrowUp' }]); mark('up'); await drive([{ press: 'Backspace' }]); mark('cleared'); await drive([{ press: 'Tab' }]); });
await run('ui-number: stepBy from a script, step listener takes over', '<ui-number data-t aria-label="N" value="5"></ui-number>', async (el, mark) => { mark('ret ' + JSON.stringify(el.stepBy(1))); el.addEventListener('step', (e) => { e.preventDefault(); el.value = '40'; }); el.focus(); await drive([{ press: 'ArrowUp' }]); mark('taken'); await drive([{ press: 'Tab' }]); });

const slider = '<form><ui-slider data-t name="s" aria-label="S" min="0" max="100" step="5" value="50" style="width:200px"></ui-slider></form>';
await run('ui-slider: keys', slider, async (el, mark) => { el.focus(); for (const k of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'PageUp', 'PageDown', 'End', 'End', 'Home']) { await drive([{ press: k }]); } });
await run('ui-slider: press, drag, release', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }]); mark('down'); await drive([{ move: [b.left + 120, y] }, { move: [b.left + 121, y] }, { move: [b.left + 180, y] }]); mark('moved'); await drive([{ up: [b.left + 180, y] }]); });
await run('ui-slider: press and release without move, then click at same place', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ click: [b.left + 40, y] }]); mark('once'); await drive([{ click: [b.left + 40, y] }]); });
await run('ui-slider: key during drag', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }, { press: 'ArrowRight' }]); mark('key'); await drive([{ up: [b.left + 40, y] }]); });
await run('ui-slider: drag then pointercancel', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }, { move: [b.left + 120, y] }]); mark('moved'); el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1, isPrimary: true })); mark('cancel'); await drive([{ up: [b.left + 120, y] }]); });
await run('ui-slider: disabled during drag', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; await drive([{ down: [b.left + 40, y] }, { move: [b.left + 120, y] }]); el.disabled = true; await settled(); mark('disabled'); await drive([{ move: [b.left + 160, y] }, { up: [b.left + 160, y] }]); mark('up'); el.disabled = false; });
await run('ui-slider: synthetic touch drag and cancel', slider, async (el, mark) => { const b = el.getBoundingClientRect(); const y = b.top + b.height / 2; const pe = (t, x, o = {}) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1, clientX: x, clientY: y, ...o })); pe('pointerdown', b.left + 40); pe('pointermove', b.left + 120); mark('moved ' + el.hasPointerCapture?.(7)); pe('pointercancel', b.left + 120, { buttons: 0 }); });
await run('ui-slider: reset and restore', slider, async (el, mark) => { el.focus(); await drive([{ press: 'ArrowRight' }]); el.form.reset(); mark('reset'); el.formStateRestoreCallback?.('75', 'restore'); });
await run('ui-slider: in ui-field', '<ui-field label="Size"><ui-slider data-t min="0" max="10" value="5"></ui-slider></ui-field>', async (el, mark) => { await drive([{ click: mid(stage.querySelector('label')) }]); mark('label'); await drive([{ press: 'ArrowRight' }]); });

const select = (attrs = '') => `<form><ui-select data-t name="c" aria-label="C" ${attrs}><div data-part="list"><ui-option value="a">Apple</ui-option><ui-option value="b">Banana</ui-option><ui-option value="c" disabled>Cherry</ui-option><ui-option value="d">Date</ui-option><ui-option value="b">Banana two</ui-option></div></ui-select></form>`;
const opt = (el, i) => el.querySelectorAll('ui-option')[i];
await run('ui-select: mouse open, click option', select(), async (el, mark) => { await drive([{ click: mid(el) }]); await wait(50); mark('open'); await drive([{ click: mid(opt(el, 1)) }]); await wait(50); mark('picked'); await drive([{ click: mid(el) }]); await wait(50); await drive([{ click: mid(opt(el, 1)) }]); await wait(50); mark('same again'); await drive([{ click: mid(el) }]); await wait(50); await drive([{ click: mid(opt(el, 2)) }]); await wait(50); mark('disabled option'); await drive([{ press: 'Escape' }]); });
await run('ui-select: press, drag to option, release', select(), async (el, mark) => { await drive([{ down: mid(el) }]); await wait(80); await drive([{ move: mid(opt(el, 3)) }, { up: mid(opt(el, 3)) }]); await wait(50); });
await run('ui-select: duplicate value click', select(), async (el, mark) => { await drive([{ click: mid(el) }]); await wait(50); await drive([{ click: mid(opt(el, 4)) }]); await wait(50); });
await run('ui-select: keyboard', select(), async (el, mark) => { el.focus(); await drive([{ press: 'Enter' }]); mark('open'); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); mark('enter pick'); await drive([{ press: 'Space' }, { press: 'ArrowDown' }, { press: 'ArrowDown' }, { press: 'Space' }]); mark('space pick'); await drive([{ press: 'Alt+ArrowDown' }, { press: 'Home' }, { press: 'Alt+ArrowUp' }]); mark('alt up pick'); await drive([{ press: 'Enter' }, { press: 'End' }, { press: 'Tab' }]); mark('tab pick'); });
await run('ui-select: typeahead closed and open, arrows closed', select(), async (el, mark) => { el.focus(); await drive([{ type: 'd' }]); mark('typed d closed'); await wait(600); await drive([{ press: 'ArrowUp' }]); mark('arrow up closed'); await drive([{ press: 'Enter' }]); await drive([{ type: 'a' }]); mark('typed a open'); await drive([{ press: 'Escape' }]); mark('escape'); });
await run('ui-select: change listener reopens', select(), async (el, mark) => { el.addEventListener('change', () => { el.open = true; }); el.focus(); await drive([{ press: 'Enter' }, { press: 'ArrowDown' }, { press: 'Enter' }]); await wait(50); mark('after pick'); el.open = false; });
await run('ui-select: input listener writes value', select(), async (el, mark) => { el.addEventListener('input', () => { el.value = 'd'; }); el.focus(); await drive([{ press: 'Enter' }, { press: 'ArrowDown' }, { press: 'Enter' }]); await wait(50); });
await run('ui-select: options leave and arrive', select('value="b"'), async (el, mark) => { mark('start'); opt(el, 1).remove(); await settled(); mark('b left'); const o = document.createElement('ui-option'); o.setAttribute('value', 'z'); o.textContent = 'Zed'; el.querySelector('[data-part="list"]').prepend(o); await settled(); mark('z arrived'); el.value = 'd'; await settled(); mark('written'); el.form.reset(); await settled(); mark('reset'); el.formStateRestoreCallback?.('a', 'restore'); await settled(); });
await run('ui-select: in ui-field and placeholder', '<ui-field label="Fruit"><ui-select data-t placeholder="Pick"><div data-part="list"><ui-option value="a">Apple</ui-option><ui-option value="b">Banana</ui-option></div></ui-select></ui-field>', async (el, mark) => { await drive([{ click: mid(stage.querySelector('label')) }]); mark('label'); await drive([{ press: 'Enter' }, { press: 'ArrowDown' }, { press: 'Enter' }]); await wait(50); });

const radios = (attrs = '') => `<form><ui-radio-group data-t name="p" aria-label="P" ${attrs}><ui-radio value="a">A</ui-radio><ui-radio value="b">B</ui-radio><ui-radio value="c" disabled>C</ui-radio><ui-radio value="d">D</ui-radio></ui-radio-group></form>`;
const radio = (el, i) => el.querySelectorAll('ui-radio')[i];
await run('ui-radio-group: click, click same, click disabled', radios(), async (el, mark) => { await drive([{ click: mid(radio(el, 1)) }]); mark('b'); await drive([{ click: mid(radio(el, 1)) }]); mark('b again'); await drive([{ click: mid(radio(el, 2)) }]); mark('disabled'); });
await run('ui-radio-group: tab in, Space, arrows', radios(), async (el, mark) => { radio(el, 0).focus(); await drive([{ press: 'Space' }]); mark('space'); await drive([{ press: 'ArrowDown' }]); mark('down'); await drive([{ press: 'ArrowRight' }]); mark('right skips disabled'); await drive([{ press: 'ArrowRight' }]); mark('wraps'); await drive([{ press: 'ArrowUp' }]); mark('up'); await drive([{ press: 'ArrowLeft' }]); mark('left'); });
await run('ui-radio-group: arrow when click is cancelled by the page', radios('value="a"'), async (el, mark) => { el.addEventListener('click', (e) => { e.stopImmediatePropagation(); }, { capture: true }); radio(el, 0).focus(); await drive([{ press: 'ArrowDown' }]); mark('down'); });
await run('ui-radio-group: reset, restore, script click', radios('value="b"'), async (el, mark) => { radio(el, 3).click(); mark('script click'); el.form.reset(); mark('reset'); el.formStateRestoreCallback?.('d', 'restore'); mark('restore'); });
await run('ui-radio-group: in ui-field, disabled group', '<ui-field label="Plan"><ui-radio-group data-t disabled value="a"><ui-radio value="a">A</ui-radio><ui-radio value="b">B</ui-radio></ui-radio-group></ui-field>', async (el, mark) => { await drive([{ click: mid(radio(el, 1)) }]); radio(el, 1).click(); mark('clicked'); el.disabled = false; await settled(); await drive([{ click: mid(radio(el, 1)) }]); });
await run('ui-button: click, Space, Enter, submit', '<form><ui-input name="n" value="1" aria-label="N"></ui-input><ui-button data-t type="submit">Go</ui-button></form>', async (el, mark) => { await drive([{ click: mid(el) }]); mark('click'); el.focus(); await drive([{ press: 'Space' }, { press: 'Enter' }]); });
window.probe = out;
