// Small questions, on a copy of the tree: the context's select with one argument, the field mark after an action, a drop.
import { settled } from '/kit/core/signals.js';
import { RadioContext } from '/kit/components/radio-group/radio-group.js';
import { ContextRequestEvent } from '/kit/core/context.js';
const stage = document.getElementById('stage');
const out = {};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const part = (el) => el.querySelector(':scope > [data-part="text"]');
document.addEventListener('invalid', (e) => e.preventDefault(), { capture: true });
const mount = async (markup) => { stage.innerHTML = markup; await settled(); await settled(); await wait(20); return stage.querySelector('[data-t]') ?? stage.firstElementChild; };
{
  const el = await mount('<ui-radio-group data-t value="a"><ui-radio value="a">A</ui-radio><ui-radio value="b">B</ui-radio></ui-radio-group>');
  const lines = out['RadioContext.select(value) with the old one argument'] = [];
  const heard = []; for (const t of ['beforechange', 'input', 'change']) el.addEventListener(t, (e) => heard.push(t));
  let group; el.firstElementChild.dispatchEvent(new ContextRequestEvent(RadioContext, (s) => { group = s; }));
  lines.push('context: ' + (group ? Object.keys(group.value ?? group).join(',') : 'none'));
  try { (group.value ?? group).select('b'); lines.push(`ok: value=${el.value} heard=${heard}`); } catch (e) { lines.push(`THROWS ${e} value=${el.value} heard=${heard}`); }
}
for (const tag of ['ui-input', 'ui-number']) {
  const el = await mount(`<form><${tag} data-t name="n" aria-label="N" required value="5"></${tag}></form>`);
  const lines = out[`${tag}: is the field marked after clear() and after a step`] = [];
  lines.push(`clear() ${el.clear()}`); await settled(); await wait(20);
  lines.push(`after clear: valueMissing=${el.validity.valueMissing} userInvalid=${el.matches(':state(user-invalid)')} aria-invalid=${part(el).getAttribute('aria-invalid')}`);
}
{
  const el = await mount('<ui-input data-t aria-label="N" value="ab"></ui-input>');
  const lines = out['ui-input: a synthetic drop reads the last pointer'] = [];
  el.addEventListener('beforechange', (e) => lines.push(JSON.stringify({ v: e.detail.value, r: e.detail.reason, s: e.detail.source, x: e.cancelable })));
  const p = part(el); p.focus(); p.textContent = 'abZ'; p.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromDrop', data: 'Z' }));
  lines.push('value ' + el.value);
}
{
  // A real IME in Firefox: every step is an input with isComposing, then compositionend, then one more input. Here the commit differs from the last step.
  const el = await mount('<ui-input data-t aria-label="N" value="1"></ui-input>');
  const lines = out['ui-input: one-shot insertText, counted'] = [];
  for (const t of ['beforechange', 'input']) el.addEventListener(t, (e) => { if (e.target === el) lines.push(`${t} value=${el.value}${t === 'beforechange' ? ' -> ' + e.detail.value : ''}`); });
  for (const t of ['compositionstart', 'compositionend']) el.addEventListener(t, () => lines.push(`${t} value=${el.value}`));
  el.focus(); await drive([{ insert: '23' }]); await settled();
  lines.push('final ' + el.value);
}
window.probe = out;
