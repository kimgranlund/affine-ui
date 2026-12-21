import { signal, settled } from '../core/signals.js';
import { stage, eq, test, mount, data, key } from './harness.js';

// ---- jsx (for blocks and pages; written as h() calls, since the suite has no compile step) ----
const { h, Fragment, For, mount: mountJsx } = await import('../core/jsx.js');

await test('jsx: a live hole updates its own node, and nothing is built twice', async () => {
  const count = signal(0);
  let builds = 0;
  const view = () => { builds++; return h(Fragment, null, h('p', { id: 'p' }, 'Count ', count, ', double ', () => count.value * 2, ', once ', count.value), () => (count.value > 1 ? h('em', { id: 'big' }, 'big') : null)); };
  mountJsx(view(), stage);
  const p = stage.querySelector('#p');
  eq(p.textContent, 'Count 0, double 0, once 0', 'the first build is finished when mount returns');
  const live = [...p.childNodes].filter((n) => n.nodeType === 3 && n.data === '0');
  eq([live.length, !!stage.querySelector('#big')], [3, false], 'three text nodes read 0, and the conditional built nothing');
  count.value = 2;
  eq(p.textContent, 'Count 0, double 0, once 0', 'a change is not written before the effect runs');
  await settled();
  eq(p.textContent, 'Count 2, double 4, once 0', 'the signal and the function hole updated; a value read when the description was made did not');
  eq([live[0].data, live[0].isConnected, live[1].data, builds, stage.querySelector('#big').textContent], ['2', true, '4', 1, 'big'], 'the same text nodes were written, the view ran once, and the conditional built its element');
  count.value = 0; await settled();
  eq([!!stage.querySelector('#big'), p.isConnected], [false, true], 'the conditional removed only its own element');
});

await test('jsx: attributes, boolean attributes, aria, properties, events and ref', async () => {
  const off = signal(false), pressed = signal(false), title = signal(null), val = signal('a');
  let clicks = 0, customs = 0, once = 0, seen = null;
  mountJsx(h('ui-button', { id: 'b', disabled: off, 'aria-pressed': pressed, title, hidden: false, 'data-on': true, 'prop:probe': val,
    onClick: () => clicks++, 'on:Step-Done': () => customs++, onKeyDown: [() => once++, { once: true }], ref: (el) => { seen = el; } }, 'Go'), stage);
  await settled();
  const b = stage.querySelector('#b');
  eq([seen === b, b.hasAttribute('disabled'), b.getAttribute('aria-pressed'), b.hasAttribute('title'), b.hasAttribute('hidden'), b.getAttribute('data-on'), b.probe],
    [true, false, 'false', false, false, '', 'a'], 'false and null leave an attribute out, true writes it empty, an aria false is written, a property is set');
  off.value = true; pressed.value = true; title.value = 'Run'; val.value = 'b'; await settled();
  eq([b.getAttribute('disabled'), b.getAttribute('aria-pressed'), b.getAttribute('title'), b.probe, b.hasAttribute('prop:probe')], ['', 'true', 'Run', 'b', false], 'each follows its signal');
  off.value = false; await settled();
  eq(b.hasAttribute('disabled'), false, 'a boolean attribute goes when its signal is false');
  b.click(); b.dispatchEvent(new Event('Step-Done')); b.dispatchEvent(new Event('step-done'));
  b.dispatchEvent(new KeyboardEvent('keydown')); b.dispatchEvent(new KeyboardEvent('keydown'));
  eq([clicks, customs, once], [1, 1, 1], 'onClick listens for click, on: keeps the name as written, and listener options are passed');
});

await test('jsx: svg puts what is below it in the SVG namespace, and foreignObject puts its children back', async () => {
  const r = signal(2), SVG = 'http://www.w3.org/2000/svg', HTML = 'http://www.w3.org/1999/xhtml';
  mountJsx(h('div', { id: 'd' }, h('svg', { viewBox: '0 0 10 10', class: 'pic' }, h('g', null, h('circle', { r, cx: 5 })), h('a', { href: '#x' }, h('title', null, 'T')), h('foreignObject', null, h('p', { id: 'fo' }, h('a', { id: 'ha' }, 'x')))), h('a', { id: 'after' })), stage);
  const ns = (sel) => stage.querySelector(sel).namespaceURI;
  eq([ns('#d'), ns('svg'), ns('g'), ns('circle'), ns('svg > a'), ns('svg > a > title'), ns('foreignObject'), ns('#fo'), ns('#ha'), ns('#after')],
    [HTML, SVG, SVG, SVG, SVG, SVG, SVG, HTML, HTML, HTML], 'each element is in the namespace of where it sits, also a tag both have');
  eq([stage.querySelector('svg').getAttribute('viewBox'), stage.querySelector('svg').getAttribute('class'), stage.querySelector('circle').getAttribute('r')], ['0 0 10 10', 'pic', '2'], 'viewBox keeps its case, class is an attribute');
  eq(Math.round(stage.querySelector('circle').getBoundingClientRect().width) > 0, true, 'the circle is drawn, so it is a real SVG element');
  r.value = 3; await settled();
  eq(stage.querySelector('circle').getAttribute('r'), '3', 'a live attribute in SVG follows its signal');
  const inSvg = document.createElementNS(SVG, 'svg'); stage.append(inSvg);
  mountJsx(h('rect', { width: 1 }), inSvg);
  eq(inSvg.querySelector('rect').namespaceURI, SVG, 'mounted into an svg host, the namespace is the host\'s');
});

await test('jsx: For keeps a row per key, builds only new rows and removes only the ones that left', async () => {
  const items = signal([{ id: 'a', t: 'A' }, { id: 'b', t: 'B' }, { id: 'c', t: 'C' }]), mark = signal('!'), tick = signal(0);
  let made = 0, connects = 0, plain = 0, moves = 0;
  // Two elements: one that says it can be moved, and one that does not (the browser then disconnects and connects it).
  if (!customElements.get('x-jsx-row')) {
    customElements.define('x-jsx-row', class extends HTMLElement { connectedCallback() { this.count?.(); } connectedMoveCallback() { this.moved?.(); } });
    customElements.define('x-jsx-plain', class extends HTMLElement { connectedCallback() { this.count?.(); } });
  }
  mountJsx(h('ul', { id: 'l' }, h('li', { id: 'head' }, 'head'), h(For, { each: items, key: (x) => x.id }, (item, index) => { made++; return h('li', { 'data-k': item.id, 'data-t': tick.value }, index, ':', item.t, mark, h('x-jsx-row', { 'prop:count': () => connects++, 'prop:moved': () => moves++ }), h('x-jsx-plain', { 'prop:count': () => plain++ })); }), h('li', { id: 'foot' }, 'foot')), stage);
  const texts = () => [...stage.querySelectorAll('#l > li')].map((l) => l.textContent);
  eq([texts(), made, connects, plain], [['head', '0:A!', '1:B!', '2:C!', 'foot'], 3, 3, 3], 'three rows between the siblings');
  eq(tick._n.o.size, 0, 'a signal a row function reads while it builds does not subscribe the list');
  const b = stage.querySelector('[data-k=b]'), c = stage.querySelector('[data-k=c]');
  items.value = [{ id: 'c', t: 'C' }, { id: 'b', t: 'B' }, { id: 'd', t: 'D' }]; await settled();
  eq([texts(), made], [['head', '0:C!', '1:B!', '2:D!', 'foot'], 4], 'reordered, a gone, d built, each index right, and only one row was built');
  eq([stage.querySelector('[data-k=b]') === b, stage.querySelector('[data-k=c]') === c, !!stage.querySelector('[data-k=a]')], [true, true, false], 'the rows that stayed are the same elements');
  if ('moveBefore' in Element.prototype) eq([connects, moves > 0, plain > 4], [4, true, true], 'moved with moveBefore: an element with connectedMoveCallback is told it moved and is not connected again; one without it is');
  else eq([connects > 4, moves], [true, 0], 'without moveBefore a moved row\'s elements are connected again');
  mark.value = '?'; await settled();
  eq([texts(), made], [['head', '0:C?', '1:B?', '2:D?', 'foot'], 4], 'a signal a row reads updates the rows and rebuilds none');
  tick.value = 1; await settled();
  eq([made, stage.querySelector('[data-k=b]').getAttribute('data-t')], [4, '0'], 'and a change to it rebuilds nothing');
  items.value = []; await settled();
  eq(texts(), ['head', 'foot'], 'an empty list leaves the siblings');
  items.value = [{ id: 'b', t: 'B2' }]; await settled();
  eq([texts(), made, stage.querySelector('[data-k=b]') === b], [['head', '0:B2?', 'foot'], 5, false], 'a key that left and came back is a new row');
});

await test('jsx: what mount returns stops every effect and listener and removes only its own nodes', async () => {
  const count = signal(0), items = signal(['x', 'y']), off = signal(false);
  let clicks = 0;
  const host = document.createElement('section');
  const own = host.appendChild(document.createElement('span'));
  stage.append(host);
  const stop = mountJsx(h(Fragment, null, h('button', { id: 'k', disabled: off, onClick: () => clicks++ }, count), h('ul', null, h(For, { each: items }, (item) => h('li', null, item, count))), () => (count.value ? h('i', null, count) : 'none')), host);
  count.value = 1; await settled();
  const k = host.querySelector('#k');
  eq([host.firstChild === own, k.textContent, host.querySelectorAll('li').length, host.querySelector('i').textContent], [true, '1', 2, '1'], 'built after the child the host already had');
  eq([count._n.o.size > 0, items._n.o.size, off._n.o.size], [true, 1, 1], 'the signals have subscribers while it is mounted');
  stop();
  eq([host.childNodes.length, host.firstChild === own], [1, true], 'only the host\'s own child is left');
  eq([count._n.o.size, items._n.o.size, off._n.o.size], [0, 0, 0], 'no signal keeps a subscriber: the rows, the conditional and the holes inside them were all disposed');
  count.value = 5; items.value = ['z']; off.value = true; await settled();
  eq([k.textContent, k.hasAttribute('disabled')], ['1', false], 'nothing is written after it stopped');
  k.click();
  eq(clicks, 0, 'the listener was removed');
  stop();
  eq(host.childNodes.length, 1, 'stopping twice does nothing more');
});

await test('jsx: the automatic runtime builds what h() builds (jsx, jsxs and Fragment; the key is ignored)', async () => {
  const { jsx, jsxs, Fragment: RuntimeFragment } = await import('../core/jsx-runtime.js');
  const n = signal(1), row = (p) => h('b', null, p.children);
  const same = (a, b, what) => eq(JSON.stringify(a), JSON.stringify(b), what);
  eq(RuntimeFragment === Fragment, true, 'Fragment is the one jsx.js exports');
  same(jsx('p', { id: 'x', children: 'one' }), h('p', { id: 'x' }, 'one'), 'one child');
  same(jsxs('p', { children: ['a', 'b', ['c']] }), h('p', {}, 'a', 'b', ['c']), 'a list of children is spread, one level');
  same(jsx('p', null), h('p', null), 'no props, no children');
  same(jsx('p', { id: 'x' }, 'k1'), h('p', { id: 'x' }), 'the key is ignored');
  eq(jsx('p', { children: n }).children[0] === n, true, 'a signal child stays a signal');
  const mounted = (d) => { const host = document.createElement('div'); stage.append(host); const stop = mountJsx(d, host); const html = host.innerHTML; stop(); host.remove(); return html; };
  eq(mounted(jsx(Fragment, { children: [jsx('i', { 'aria-hidden': true, children: 'x' }), jsx(row, { children: 'y' })] })), mounted(h(Fragment, null, h('i', { 'aria-hidden': true }, 'x'), h(row, null, 'y'))), 'mounted, the same markup, a component included');
});

// ---- L-339: a signal bound by prop: to a group or list holds its control, and a value no child matches settles ----
await import('../components/listbox/listbox.define.js');
await import('../components/checkbox/checkbox.define.js');
await import('../components/checkbox-group/checkbox-group.define.js');
await import('../components/toggle-group/toggle-group.define.js');
await import('../components/select/select.define.js');
await import('../components/button/button.define.js');

const KIDS = {
  'ui-listbox': () => ['a', 'b', 'c'].map((v) => h('ui-option', { value: v }, v)),
  'ui-checkbox-group': () => ['a', 'b', 'c'].map((v) => h('ui-checkbox', { value: v }, v)),
  'ui-toggle-group': () => ['a', 'b', 'c'].map((v) => h('ui-button', { value: v }, v)),
  'ui-select': () => [h('div', { 'data-part': 'list' }, ['a', 'b', 'c'].map((v) => h('ui-option', { value: v }, v)))],
};

for (const tag of ['ui-listbox', 'ui-checkbox-group', 'ui-toggle-group']) {
  await test(`jsx: ${tag} bound by prop:value holds its control after the control reads '' by other means (L-339)`, async () => {
    const sig = signal('b');
    const form = document.createElement('form'); stage.append(form);
    const stop = mountJsx(h(tag, { 'aria-label': 'Pick', name: 'x', 'prop:value': sig }, ...KIDS[tag]()), form);
    const el = form.querySelector(tag);
    await settled();
    eq(el.value, 'b', 'the first write reads back "" (no children yet) and the children then hold the value');
    el.value = ''; await settled();
    eq(el.value, 'b', 'a page write of "" is put back by the signal, as the plain binding does');
    el.value = 'c'; await settled();
    eq(el.value, 'b', 'another value too');
    el.value = ''; form.reset(); await settled();
    eq(el.value, 'b', 'after form.reset() the signal writes its value again');
    stop(); form.remove();
  });
}

for (const tag of ['ui-listbox', 'ui-checkbox-group', 'ui-toggle-group', 'ui-select']) {
  await test(`jsx: ${tag} bound by prop:value to a value no child matches settles, with no error (L-339)`, async () => {
    const errors = [], onError = (e) => { errors.push(e.message ?? String(e)); e.preventDefault(); };
    window.addEventListener('error', onError);
    const host = document.createElement('div'); stage.append(host);
    const sig = signal('zzz');
    const stop = mountJsx(h(tag, { 'aria-label': 'Pick', 'prop:value': sig }, ...KIDS[tag]()), host);
    const el = host.querySelector(tag);
    await settled(); await new Promise((r) => setTimeout(r, 30)); await settled();
    // The loop began at a write by the page, after mount: the effect writes the signal's value back, and each write stored a fresh list.
    el.value = 'page'; await settled(); await new Promise((r) => setTimeout(r, 30)); await settled();
    window.removeEventListener('error', onError);
    eq(errors, [], 'no 100-round error at mount or after a page write');
    stop(); host.remove();
  });
}
