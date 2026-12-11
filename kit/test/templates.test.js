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

// ---- html and jsx bind alike (kit/core/bind.js is the one core under both) ----
const { h, For, Fragment, mount: mountJsx } = await import('../core/jsx.js');
const tick = () => new Promise((r) => setTimeout(r));
if (!customElements.get('x-bind-row')) {
  customElements.define('x-bind-row', class extends HTMLElement {
    connectedCallback() { this.log?.push('c'); }
    connectedMoveCallback() { this.log?.push('m'); }
  });
}

/** One row builds the same thing as a template and as a description, drives both, and says what each must end as. */
const matrix = [
  {
    name: 'attributes: text, numbers, true, false, null, undefined, empty',
    init: () => ({ a: signal('x'), n: signal(0) }),
    html: (s) => html`<p data-a=${s.a} data-n=${s.n} data-t=${true} data-f=${false} data-z=${null} data-u=${undefined} data-e=${''}></p>`,
    jsx: (s) => h('p', { 'data-a': s.a, 'data-n': s.n, 'data-t': true, 'data-f': false, 'data-z': null, 'data-u': undefined, 'data-e': '' }),
    steps: [(s) => { s.a.value = 'y'; s.n.value = 5; }],
    want: { html: '<p data-a="y" data-n="5" data-t="" data-e=""></p>' },
  },
  {
    name: 'aria booleans are written as text, not removed',
    init: () => ({ p: signal(false) }),
    html: (s) => html`<p aria-pressed=${s.p} aria-expanded=${true} aria-hidden=${false} aria-busy=${null} aria-label=${() => 'x'}></p>`,
    jsx: (s) => h('p', { 'aria-pressed': s.p, 'aria-expanded': true, 'aria-hidden': false, 'aria-busy': null, 'aria-label': () => 'x' }),
    probe: (host) => [host.firstElementChild.getAttribute('aria-pressed'), host.firstElementChild.getAttribute('aria-expanded'), host.firstElementChild.getAttribute('aria-hidden'), host.firstElementChild.hasAttribute('aria-busy'), host.firstElementChild.getAttribute('aria-label')],
    steps: [(s) => { s.p.value = true; }],
    want: { state: ['true', 'true', 'false', false, 'x'] },
  },
  {
    name: 'a function in a property hole is a plain value, a signal is live',
    init: () => ({ v: signal('a'), fn: () => 'x' }),
    html: (s) => html`<div .probe=${s.fn} .live=${s.v}></div>`,
    jsx: (s) => h('div', { 'prop:probe': s.fn, 'prop:live': s.v }),
    probe: (host, s) => [host.firstElementChild.probe === s.fn, host.firstElementChild.live],
    steps: [(s) => { s.v.value = 'b'; }],
    want: { state: [true, 'b'] },
  },
  {
    name: 'a ref returns a cleanup, which runs when the node is removed',
    init: () => ({}),
    html: (s, log) => html`<div ${(el) => { log.push('in ' + el.localName); return () => log.push('out'); }}></div>`,
    jsx: (s, log) => h('div', { ref: (el) => { log.push('in ' + el.localName); return () => log.push('out'); } }),
    want: { log: ['in div', 'out'] },
  },
  {
    name: 'events: a function, a handleEvent object, listener options, and removal',
    init: () => ({}),
    html: (s, log) => {
      s.obj ??= { handleEvent(e) { log.push(`obj ${this === s.obj} ${e.type}`); } };
      s.fn ??= function (e) { log.push(`fn ${this === e.currentTarget}`); };
      return html`<button @click=${s.obj} @ping=${[s.fn, { once: true }]}></button>`;
    },
    jsx: (s, log) => {
      s.obj ??= { handleEvent(e) { log.push(`obj ${this === s.obj} ${e.type}`); } };
      s.fn ??= function (e) { log.push(`fn ${this === e.currentTarget}`); };
      return h('button', { onClick: s.obj, 'on:ping': [s.fn, { once: true }] });
    },
    steps: [(s) => { s.el.click(); s.el.dispatchEvent(new Event('ping')); s.el.dispatchEvent(new Event('ping')); }],
    after: (s) => { s.el.click(); s.el.dispatchEvent(new Event('ping')); },
    want: { log: ['obj true click', 'fn true'] },
  },
  {
    name: 'non-string iterables, also from a function hole',
    init: () => ({ items: signal(['a', 'b']) }),
    html: (s) => html`<ul>${new Set([html`<li>1</li>`, html`<li>2</li>`])}</ul><p>${() => new Set(s.items.value)}${(function* () { yield '-'; yield 'z'; })()}</p>`,
    jsx: (s) => h(Fragment, null, h('ul', null, new Set([h('li', null, '1'), h('li', null, '2')])), h('p', null, () => new Set(s.items.value), (function* () { yield '-'; yield 'z'; })())),
    steps: [(s) => { s.items.value = ['c']; }],
    probe: (host) => [host.querySelectorAll('li').length, host.querySelector('p').textContent],
    want: { state: [2, 'c-z'] },
  },
  {
    name: 'a boolean attribute from any truthy value',
    init: () => ({ d: signal(false) }),
    html: (s) => html`<button ?disabled=${s.d} ?hidden=${0} ?data-z=${''} ?data-a=${'a'} ?data-f=${() => 1}></button>`,
    jsx: (s) => h('button', { 'bool:disabled': s.d, 'bool:hidden': 0, 'bool:data-z': '', 'bool:data-a': 'a', 'bool:data-f': () => 1 }),
    steps: [(s) => { s.d.value = true; }, (s) => { s.d.value = 0; }, (s) => { s.d.value = 'yes'; }],
    probe: (host) => [...host.firstElementChild.attributes].map((a) => a.name).sort(),
    want: { state: ['data-a', 'data-f', 'disabled'] },
  },
  {
    name: 'an attribute is written only when its value differs: no mutation records for the same value',
    init: () => ({ t: signal(0) }),
    html: (s) => html`<p class=${() => 'c'} title=${() => 'same'} ?data-b=${() => true}>${() => 'text'}</p>`,
    jsx: (s) => h('p', { class: () => (s.t.value, 'c'), title: () => (s.t.value, 'same'), 'data-b': () => (s.t.value, true) }, () => (s.t.value, 'text')),
    redraw: true,
    steps: [(s) => { s.t.value++; }, (s) => { s.t.value++; }],
    muts: 0,
    want: { html: '<p class="c" title="same" data-b="">text</p>' },
  },
  {
    name: 'children: nothing, text, numbers, nodes and nested arrays',
    init: () => ({ n: signal(1) }),
    html: (s) => html`<p>${null}|${false}|${true}|${0}|${'a'}|${s.n}|${[1, [2, 3].map((x) => html`<i>${x}</i>`)]}|${document.createElement('b')}</p>`,
    jsx: (s) => h('p', null, null, '|', false, '|', true, '|', 0, '|', 'a', '|', s.n, '|', [1, [2, 3].map((x) => h('i', null, x))], '|', document.createElement('b')),
    steps: [(s) => { s.n.value = 2; }],
    want: { html: '<p>|||0|a|2|1<i>2</i><i>3</i>|<b></b></p>' },
  },
  {
    name: 'a keyed list keeps focus and connected elements through a reorder',
    only: 'moveBefore' in Element.prototype,
    init: () => ({ items: signal(['a', 'b', 'c']) }),
    html: (s, log) => html`<ul>${() => repeat(s.items.value, (k) => k, (k) => html`<li><input data-k=${k}><x-bind-row .log=${log}></x-bind-row></li>`)}</ul>`,
    jsx: (s, log) => h('ul', null, h(For, { each: s.items, key: (k) => k }, (k) => h('li', null, h('input', { 'data-k': k }), h('x-bind-row', { 'prop:log': log })))),
    steps: [(s, log, host) => { s.before = [...host.querySelectorAll('input')]; host.querySelector('[data-k=b]').focus(); s.items.value = ['c', 'b', 'a']; }],
    probe: (host, s, log) => [document.activeElement === s.before[1], [...host.querySelectorAll('input')].map((i) => i.dataset.k).join(''), [...host.querySelectorAll('input')].every((i) => s.before.includes(i)), log.filter((x) => x === 'c').length, log.includes('m')],
    want: { state: [true, 'cba', true, 3, true] },
  },
];

const drive = async (row, mode) => {
  const host = stage.appendChild(document.createElement('div'));
  const s = row.init(), log = [];
  const view = () => (mode === 'html' ? row.html(s, log) : row.jsx(s, log));
  let stop = mode === 'html' ? render(view(), host) : mountJsx(view(), host);
  await settled();
  s.el = host.firstElementChild;
  const records = [];
  const mo = new MutationObserver((r) => records.push(...r));
  mo.observe(host, { attributes: true, childList: true, characterData: true, subtree: true });
  for (const step of row.steps ?? []) {
    step(s, log, host);
    if (mode === 'html' && row.redraw) stop = render(view(), host);
    await settled(); await tick();
  }
  records.push(...mo.takeRecords()); mo.disconnect();
  const out = { html: host.innerHTML.replaceAll('<!---->', ''), state: row.probe?.(host, s, log), muts: records.length };
  stop();
  await settled();
  row.after?.(s);
  out.log = [...log];
  host.remove();
  return out;
};

for (const row of matrix) {
  if (row.only === false) continue;
  await test(`html and jsx bind alike: ${row.name}`, async () => {
    const a = await drive(row, 'html'), b = await drive(row, 'jsx');
    for (const [mode, out] of [['html', a], ['jsx', b]]) {
      if (row.want.html !== undefined) eq(out.html, row.want.html, `${mode}: the markup`);
      if (row.want.state !== undefined) eq(out.state, row.want.state, `${mode}: what a page can read`);
      if (row.want.log !== undefined) eq(out.log, row.want.log, `${mode}: the log of calls`);
      if (row.muts !== undefined) eq(out.muts, row.muts, `${mode}: mutation records after the first build`);
    }
    if (row.muts === undefined && row.want.html === undefined) eq(a.html, b.html, 'the two markups');
  });
}

await test('bind: attributeText, setAttribute, setBoolean, setProperty and placeKeyed', async () => {
  const bind = await import('../core/bind.js');
  const { attributeText, setAttribute, setBoolean, setProperty, placeKeyed, isLive, read } = bind;
  eq([attributeText('x', null), attributeText('x', undefined), attributeText('x', false), attributeText('x', true), attributeText('x', 0), attributeText('x', 'a')], [null, null, null, '', '0', 'a'], 'plain names');
  eq([attributeText('aria-pressed', false), attributeText('aria-pressed', true), attributeText('aria-pressed', null), attributeText('aria-label', 'x')], ['false', 'true', null, 'x'], 'aria booleans are text');
  const el = document.createElement('div');
  const records = [];
  const mo = new MutationObserver((r) => records.push(...r));
  mo.observe(el, { attributes: true });
  setAttribute(el, 'data-a', 'x'); setAttribute(el, 'data-a', 'x'); setBoolean(el, 'hidden', 1); setBoolean(el, 'hidden', true); setAttribute(el, 'data-b', null); setBoolean(el, 'data-c', 0);
  await tick();
  eq([records.length, el.getAttribute('data-a'), el.hasAttribute('hidden'), el.hasAttribute('data-b')], [2, 'x', true, false], 'a write that changes nothing makes no record');
  let sets = 0;
  Object.defineProperty(el, 'probe', { get: () => 1, set: () => { sets++; }, configurable: true });
  setProperty(el, 'probe', 1); setProperty(el, 'probe', 2);
  eq(sets, 1, 'a property is written only when it differs');
  const f = () => 1;
  eq([isLive(f, 'text'), isLive(f, 'attr'), isLive(f, 'bool'), isLive(f, 'prop'), isLive(signal(1), 'prop'), isLive('x', 'text'), read(signal(3)), read(f)], [true, true, true, false, true, false, 3, 1], 'a function is live except in a property hole');
  const ul = stage.appendChild(document.createElement('ul'));
  const [x, y] = ['x', 'y'].map((t) => ul.appendChild(Object.assign(document.createElement('li'), { id: t })));
  placeKeyed(ul, [y, x], null);
  eq([...ul.children].map((c) => c.id).join(''), 'yx', 'placed in order');
  ul.remove();
});

await test('bind: setProperty trusts a read-back only when this write made it (L-339)', async () => {
  const { setProperty } = await import('../core/bind.js');
  // A property that reads '' until it is ready (as a group's value before its children), then what was written.
  const el = document.createElement('div');
  let held = '', ready = false, sets = 0;
  Object.defineProperty(el, 'probe', { get: () => (ready ? held : ''), set: (v) => { sets++; held = v; }, configurable: true });
  setProperty(el, 'probe', 'b');
  eq(sets, 1, 'the first write');
  ready = true; held = '';
  setProperty(el, 'probe', 'b');
  eq([sets, el.probe], [2, 'b'], 'the control reads "" by other means: the same value is written again, as at base');
  // A setter that stores a frozen copy: the copy is the witness, until the property reads another.
  const box = document.createElement('div'); let copy = null; sets = 0;
  Object.defineProperty(box, 'files', { get: () => copy, set: (v) => { sets++; copy = Object.freeze([...v]); }, configurable: true });
  const list = ['a'];
  setProperty(box, 'files', list); setProperty(box, 'files', list);
  eq(sets, 1, 'the same value while the property still reads the copy that write made: one write');
  copy = Object.freeze(['z']);
  setProperty(box, 'files', list);
  eq(sets, 2, 'the property reads another copy: written again');
});
