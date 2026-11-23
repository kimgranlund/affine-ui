import { signal, settled } from '../core/signals.js';
import { html, render, repeat } from '../core/html.js';
import { place } from '../components/shared.js';
import { stage, eq, test, data } from './harness.js';

// ---- templates ----
await test('html: every kind of hole, written once and updated in place', async () => {
  let clicks = 0;
  const view = (label, off, cls) => html`<button class="b ${cls}" ?disabled=${off} .title=${label} data-x=${null} @click=${() => clicks++}>${label}</button>`;
  render(view('Save', false, 'one'), stage);
  const button = stage.querySelector('button');
  eq([button.className, button.disabled, button.title, button.textContent, button.hasAttribute('data-x')], ['b one', false, 'Save', 'Save', false], 'first render');
  button.click();
  render(view('Saved', true, 'two'), stage);
  eq(stage.querySelector('button') === button, true, 'the node is reused');
  eq([button.className, button.disabled, button.title, button.textContent, clicks], ['b two', true, 'Saved', 'Saved', 1], 'second render');
});

await test('html: a signal in a hole updates that hole alone, and text is never parsed as HTML', async () => {
  const name = signal('<b>Ada</b>'), on = signal(false);
  let renders = 0;
  const view = () => { renders++; return html`<p class=${() => (on.value ? 'on' : 'off')}>Hello ${name}</p>`; };
  render(view(), stage);
  const p = stage.querySelector('p');
  eq([p.textContent, p.children.length, p.className], ['Hello <b>Ada</b>', 0, 'off'], 'first');
  name.value = 'Grace'; on.value = true;
  await settled();
  eq([p.textContent, p.className, renders], ['Hello Grace', 'on', 1], 'after the signals changed');
});

await test('html: nested templates, conditionals, lists and keyed lists keep their nodes', async () => {
  const items = signal([{ id: 1, t: 'a' }, { id: 2, t: 'b' }, { id: 3, t: 'c' }]);
  const show = signal(true);
  render(html`<ul>${() => repeat(items.value, (i) => i.id, (i) => html`<li>${i.t}</li>`)}</ul>${() => (show.value ? html`<em>yes</em>` : null)}${[1, 2].map((n) => html`<i>${n}</i>`)}`, stage);
  const [a, b, c] = stage.querySelectorAll('li');
  eq([stage.querySelectorAll('li').length, !!stage.querySelector('em'), stage.querySelectorAll('i').length], [3, true, 2], 'first');
  items.value = [{ id: 3, t: 'c' }, { id: 1, t: 'A' }];
  show.value = false;
  await settled();
  const after = [...stage.querySelectorAll('li')];
  eq([after.length, after[0] === c, after[1] === a, after[1].textContent, b.isConnected, !!stage.querySelector('em')], [2, true, true, 'A', false, false], 'after reorder');
});

await test('html: an element hole runs once and its cleanup runs on removal', async () => {
  const log = [];
  const dispose = render(html`<div ${(el) => { log.push('in ' + el.localName); return () => log.push('out'); }}></div>`, stage);
  dispose();
  eq([log, stage.childNodes.length], [['in div', 'out'], 0], 'ref');
});
