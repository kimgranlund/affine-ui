// Browser tests. Open test/index.html through a server, or run `npm test`. Results land on window.results.
import { signal, computed, settled } from '../core/signals.js';
import { html, render, repeat } from '../core/html.js';
import { createContext } from '../core/context.js';
import { UIElement, define } from '../core/element.js';
import { UIFormElement } from '../core/form.js';
import '../components/icon/icon.define.js';
import '../components/button/button.define.js';
import '../components/field/field.define.js';
import '../components/field-group/field-group.define.js';
import '../components/input/input.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import '../components/number/number.define.js';
import '../components/textarea/textarea.define.js';
import '../components/slider/slider.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/switch/switch.define.js';
import '../components/radio-group/radio-group.define.js';
import '../components/radio/radio.define.js';
import '../components/stack/stack.define.js';
import '../components/card/card.define.js';
import '../components/join/join.define.js';
import '../components/tier/tier.define.js';
import { registerIcons, setIconSource } from '../components/icon/icon.js';
import { TierContext } from '../components/tier/tier.js';
import { UITextElement } from '../components/text/text.js';
import { place, anchored } from '../components/shared.js';
import { icons } from './icons.js';

// The tests are offline: every icon they use is registered here, and loading is off except in the test of the loader.
registerIcons(icons);
setIconSource(null);
const stage = document.getElementById('stage');
/** The parent page's stylesheet links (tokens, then each component file), for a frame that should look like the page. */
const pageSheets = () => [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => `<link rel="stylesheet" href="${l.href}">`).join('');
const results = [];
// A failed submit makes Firefox run its reporting step, and after it every real mouse press is lost (keys still arrive) until the control is blurred or typed into.
// It is the browser's reporting step, not the event and not the focus. Cancelling `invalid` skips the step; the event still reaches every listener, so the kit's own handling of it is unchanged.
// The cost: the browser no longer moves focus to the first invalid control, so no test in this suite can observe failed-submit focus.
stage.addEventListener('invalid', (e) => e.preventDefault(), true);
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const test = async (name, fn) => {
  // A test that failed between a down and its up leaves the mouse button pressed: let it up before the next test (a no-op when no button is held, or without window.drive).
  await window.drive?.([{ release: true }]);
  stage.replaceChildren();
  try { await fn(); results.push({ name, ok: true }); } catch (error) { results.push({ name, ok: false, error: String(error.message ?? error) }); }
};
const mount = async (markup) => { stage.innerHTML = markup; await settled(); await settled(); return stage.firstElementChild; };
const px = (el, prop) => Math.round(parseFloat(getComputedStyle(el)[prop]) * 100) / 100;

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
  mountJsx(h('ul', { id: 'l' }, h('li', { id: 'head' }, 'head'), h(For, { each: items, key: (x) => x.id }, (item, index) => { made++; return h('li', { 'data-k': item.id, 'data-t': tick.value }, index, ':', item.t, mark, h('x-jsx-row', { 'prop:count': () => () => connects++, 'prop:moved': () => () => moves++ }), h('x-jsx-plain', { 'prop:count': () => () => plain++ })); }), h('li', { id: 'foot' }, 'foot')), stage);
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

// ---- UIElement ----
class TCounter extends UIElement {
  static props = { count: { type: Number, default: 0 }, tone: { type: String, values: ['plain', 'loud'], default: 'plain' }, open: Boolean, data: Object };
  log = [];
  connected() { this.log.push('connected'); this.listen(this, 'click', () => this.count++); }
  disconnected() { this.log.push('disconnected'); }
  changed(name, value, before) { this.log.push(`${name}:${before}>${value}`); }
  rendered(first) { this.log.push(first ? 'rendered first' : 'rendered'); }
  render() { return html`<span>${this.count}</span>`; }
}
define('t-counter', TCounter);
const soon = async () => { await new Promise((r) => setTimeout(r)); await settled(); await settled(); };

await test('UIElement: props are signals with attributes; defaults are not written; enums and numbers parse', async () => {
  const el = await mount('<t-counter count="2" tone="nope" open></t-counter>');
  eq([el.count, el.tone, el.open, el.getAttribute('tone')], [2, 'plain', true, 'nope'], 'from attributes');
  el.count = 5; el.tone = 'loud'; el.open = false;
  eq([el.getAttribute('count'), el.getAttribute('tone'), el.hasAttribute('open')], ['5', 'loud', false], 'reflected');
  el.count = 0;
  eq(el.hasAttribute('count'), false, 'the default removes the attribute');
  el.data = { a: 1 };
  eq([el.data, el.hasAttribute('data')], [{ a: 1 }, false], 'an Object prop is property-only');
});

await test('UIElement: lifecycle order, render on change, and everything stops on disconnect', async () => {
  const el = await mount('<t-counter></t-counter>');
  eq([el.log, el.shadowRoot], [['connected', 'rendered first'], null], 'connect, with no shadow root');
  el.click(); el.click();
  eq(el.count, 2, 'listener');
  await el.updated;
  eq([el.querySelector('span').textContent, el.log.at(-1)], ['2', 'rendered'], 'one render for two writes');
  el.remove();
  await Promise.resolve(); await settled();
  eq(el.log.at(-1), 'disconnected', 'disconnected');
  const before = el.count;
  el.click();
  eq(el.count, before, 'the listener is gone');
  stage.append(el);
  await settled();
  eq([el.log.at(-2), el.log.at(-1), el.querySelectorAll('span').length], ['connected', 'rendered first', 1], 'reconnect renders once more, once');
});

await test('UIElement: a property set before the element is defined is kept', async () => {
  const el = document.createElement('t-late');
  el.count = 7;
  stage.append(el);
  class TLate extends UIElement { static props = { count: Number }; render() { return html`${this.count}`; } }
  define('t-late', TLate);
  await settled();
  eq([el.count, el.getAttribute('count'), el.textContent], [7, '7', '7'], 'early property');
});

await test('UIElement: props add up down the class chain, and render() writes after the author\'s children', async () => {
  class Base extends UIElement { static props = { a: String }; }
  class Leaf extends Base { static props = { b: Number }; render() { return html`<i>${this.b}</i>`; } }
  define('t-leaf', Leaf);
  const el = await mount('<t-leaf a="x" b="2"><b>mine</b></t-leaf>');
  const mine = el.querySelector('b');
  eq([el.a, el.b, el.firstElementChild === mine, el.lastElementChild.textContent], ['x', 2, true, '2'], 'inherited, and the author\'s child is untouched');
});

await test('UIElement: a part is the author\'s child, or one the element creates once at the stated end', async () => {
  class TParts extends UIElement { static parts = { mark: { tag: 'span', at: 'start', attrs: { 'aria-hidden': 'true' } }, note: { tag: 'em', at: 'end' } }; connected() { this.ensurePart('mark'); this.ensurePart('note'); } }
  define('t-parts', TParts);
  const made = await mount('<t-parts>text</t-parts>');
  eq([made.firstChild.getAttribute('data-part'), made.firstChild.getAttribute('aria-hidden'), made.firstChild.hasAttribute('data-created'), made.childNodes[1].textContent, made.lastChild.localName], ['mark', 'true', true, 'text', 'em'], 'created at the start and the end, around the text');
  const own = await mount('<t-parts>text<b data-part="mark">x</b></t-parts>');
  const b = own.querySelector('b');
  eq([own.ensurePart('mark') === b, own.querySelectorAll('[data-part="mark"]').length, b.hasAttribute('data-created'), own.childNodes[0].textContent], [true, 1, false, 'text'], 'the author\'s part is used where it is');
  stage.append(made); await settled();
  eq([made.querySelectorAll('[data-part="mark"]').length, made.ensurePart('nope')], [1, null], 'a move adds no second part');
});

// ---- context ----
await test('context: a consumer finds its provider at any depth, follows changes, and falls back', async () => {
  const Theme = createContext('theme', 'none');
  class TProvider extends UIElement { static props = { theme: { type: String, default: 'a' } }; connected() { this.provide(Theme, this.prop('theme')); } }
  class TConsumer extends UIElement { connected() { this.theme = this.consume(Theme); } render() { return html`${this.theme}`; } }
  define('t-consumer', TConsumer);
  stage.innerHTML = '<t-provider><t-consumer id="child"></t-consumer><div><p><t-consumer id="deep"></t-consumer></p></div></t-provider><t-consumer id="outside"></t-consumer>';
  await settled();
  const child = stage.querySelector('#child'), deep = stage.querySelector('#deep'), outside = stage.querySelector('#outside');
  eq([child.textContent, outside.textContent], ['none', 'none'], 'no provider yet: the fallback');
  define('t-provider', TProvider); // the provider arrives after its consumers
  await settled();
  eq([child.textContent, deep.textContent, outside.textContent], ['a', 'a', 'none'], 'late provider');
  stage.querySelector('t-provider').theme = 'b';
  await settled();
  eq([child.textContent, deep.textContent], ['b', 'b'], 'live');
});

// ---- UIFormElement and the components ----
// Trusted keys and pointer: check.mjs exposes window.drive; a synthetic event is not trusted and fires no beforeinput in some engines.
const drive = (steps) => (window.drive ? window.drive(steps) : Promise.reject(new Error('needs trusted input: run it through npm run check')));
const form = async (inner) => mount(`<form>${inner}</form>`);
const data = (f) => Object.fromEntries(new FormData(f));
const key = (el, k, o) => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })); el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, ...o })); };
const color = (value) => { const probe = stage.appendChild(document.createElement('i')); probe.style.color = value; const c = getComputedStyle(probe).color; probe.remove(); return c; };

await test('ui-input: the element is the form control and the text part its textbox; the box follows its state and a press focuses the text', async () => {
  const f = await form('<fieldset><ui-input name="email" type="email" required value="a@b.co" aria-label="Email"></ui-input></fieldset>');
  await settled();
  const box = f.querySelector('ui-input'), part = box.querySelector(':scope > [data-part="text"]');
  eq([data(f), f.checkValidity(), box.children.length, box.lastElementChild === part, part.getAttribute('role'), part.getAttribute('aria-label'), part.textContent, box.querySelector('input, textarea, select'), box.internals.role], [{ email: 'a@b.co' }, true, 1, true, 'textbox', 'Email', 'a@b.co', null, null], 'first: one text part at the end, the textbox, named from the element, and no native control');
  box.value = 'nope';
  await settled();
  eq([data(f), box.validity.typeMismatch, f.checkValidity(), getComputedStyle(box).borderTopColor === color('var(--color-edge)'), part.textContent], [{ email: 'nope' }, true, false, true, 'nope'], 'an invalid value, not yet shown');
  f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), getComputedStyle(box).borderTopColor === color('var(--color-bad)'), part.getAttribute('aria-invalid')], [true, true, 'true'], 'shown after a failed submit');
  f.reset();
  await settled();
  eq([box.value, box.matches(':state(user-invalid)'), getComputedStyle(box).borderTopColor === color('var(--color-edge)'), part.getAttribute('aria-invalid')], ['a@b.co', false, true, null], 'reset');
  part.blur();
  eq(document.activeElement === part, false, 'the text starts unfocused');
  box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  eq(document.activeElement === part, true, 'a press on the box focuses the text');
  part.blur();
  const press = box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  eq([press, document.activeElement === part], [false, true], 'the press is taken over, so the browser does not move the focus off again');
  f.querySelector('fieldset').disabled = true;
  await settled();
  eq([box.matches(':state(disabled)'), getComputedStyle(box).opacity, data(f), part.getAttribute('contenteditable'), part.tabIndex], [true, '0.45', {}, 'false', -1], 'fieldset disabled');
});

await test('ui-input: types: typeMismatch, pattern and the inputmode each type sets; an author\'s inputmode wins', async () => {
  const f = await form('<ui-input id="e" type="email" name="e" value="x"></ui-input><ui-input id="u" type="url" name="u" value="nope"></ui-input><ui-input id="t" type="tel" name="t"></ui-input><ui-input id="s" type="search" name="s"></ui-input><ui-input id="p" name="p" pattern="[a-z]{3}" value="ab"></ui-input><ui-input id="m" type="email" inputmode="text" name="m"></ui-input>');
  await soon();
  const q = (id) => f.querySelector(id), part = (id) => q(id).querySelector(':scope > [data-part="text"]');
  const modes = ['#e', '#u', '#t', '#s', '#p', '#m'].map((id) => part(id).getAttribute('inputmode'));
  eq(modes, ['email', 'url', 'tel', 'search', null, 'text'], 'the inputmode each type sets, and the author\'s own');
  eq(['#e', '#u', '#t', '#s', '#p', '#m'].map((id) => part(id).getAttribute('spellcheck')), ['false', 'false', 'false', null, null, 'false'], 'spell checking is off where a native input has it off');
  eq([q('#e').validity.typeMismatch, q('#u').validity.typeMismatch, q('#p').validity.patternMismatch, q('#t').validity.valid, q('#m').validity.valid], [true, true, true, true, true], 'mismatches, and an empty value is fine');
  q('#e').value = 'a@b.co'; q('#u').value = 'https://example.com/a'; q('#p').value = 'abc';
  eq([q('#e').validity.valid, q('#u').validity.valid, q('#p').validity.valid], [true, true, true], 'valid values');
  q('#p').value = 'abcd';
  eq([q('#p').validity.patternMismatch, q('#p').validationMessage.length > 0], [true, true], 'the pattern must match the whole value');
  q('#e').value = 'a@b'; q('#e').type = 'text';
  await soon();
  eq([q('#e').validity.valid, part('#e').getAttribute('inputmode'), part('#e').getAttribute('spellcheck'), q('#e').hasAttribute('inputmode')], [true, null, null, false], 'a type changed later: no more mismatch, no more hint, and the element carries no attribute for it');
  q('#m').removeAttribute('inputmode');
  await soon();
  eq(part('#m').getAttribute('inputmode'), 'email', 'when the author\'s inputmode goes, the type\'s returns');
});

await test('ui-input: long text scrolls to keep the caret in the box', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:200px"><ui-input id="a" aria-label="long"></ui-input></div>');
  await settled();
  const box = row.querySelector('#a'), part = box.querySelector(':scope > [data-part="text"]');
  eq([part.scrollLeft, box.getBoundingClientRect().width, part.scrollWidth <= part.clientWidth], [0, 200, true], 'first: empty, nothing to scroll, the box is the width it was given');
  box.focus();
  await drive([{ type: 'abcdefghij'.repeat(8) }]);
  eq([box.value.length, part.scrollLeft > 0, box.getBoundingClientRect().width, part.scrollWidth > part.clientWidth], [80, true, 200, true], 'the text scrolls inside the box; the box does not grow');
  box.querySelector(':scope > [data-part="text"]').blur();
  await settled();
  eq([part.scrollLeft, document.activeElement === part], [0, false], 'on blur the text returns to its start, as a native input does');
});

await test('ui-input: a trailing kbd and a nested button sit after an author-written text part', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="a" placeholder="Search"><ui-icon name="user"></ui-icon><span data-part="text"></span><kbd id="k">⌘S</kbd></ui-input><ui-input id="b" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-input id="c"><span id="aff">http://</span></ui-input></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (sel) => row.querySelector(sel), r2 = (v) => Math.round(v * 100) / 100, rect = (el) => el.getBoundingClientRect();
  const a = q('#a'), b = q('#b'), c = q('#c');
  const part = (box) => box.querySelector(':scope > [data-part="text"]');
  eq([[...a.children].map((el) => el.localName), [...b.children].map((el) => el.localName), [...c.children].map((el) => el.localName), a.querySelectorAll('[data-created]').length, b.querySelectorAll('[data-created]').length], [['ui-icon', 'span', 'kbd'], ['span', 'ui-button'], ['span', 'span'], 0, 0], 'the author\'s part stays where it was written; a missing one is created at the end');
  eq([rect(part(a)).right <= rect(q('#k')).left, rect(q('#k')).height, r2(rect(a).right - rect(q('#k')).right), part(a).getAttribute('role'), a.querySelectorAll('[data-part="text"]').length], [true, 20, 5, 'textbox', 1], 'a key hint after the text: nested height, one margin from the end');
  const shown = (box) => getComputedStyle(part(box), '::before');
  eq([shown(a).content.startsWith('"Search"'), shown(a).content.endsWith('/ ""'), shown(a).color === color('var(--color-muted)'), shown(b).content], [true, true, true, 'none'], 'the placeholder is drawn, muted, while empty, and not once there is a value');
  const n = q('#n');
  eq([rect(n).height, r2(rect(n).top - rect(b).top), r2(rect(b).bottom - rect(n).bottom), r2(rect(b).right - rect(n).right), r2(rect(part(b)).left - rect(b).left + px(part(b), 'paddingLeft'))], [20, 5, 5, 5, 10], 'a nested button is one margin from top, bottom and end; the text keeps two margins at the start');
  eq([rect(part(c)).left >= rect(q('#aff')).right && rect(q('#aff')).left > rect(c).left, r2(rect(q('#aff')).left - rect(c).left + px(q('#aff'), 'paddingLeft')), part(c).getAttribute('role')], [true, 10, 'textbox'], 'a leading affix sits two margins in, and the created part follows it');
});

// The three text controls, each with the role its part carries.
const textOf = (el) => el.querySelector(':scope > [data-part="text"]');
const TEXTS = [['ui-input', 'textbox', ''], ['ui-number', 'spinbutton', ''], ['ui-textarea', 'textbox', '']];

await test('ui-input, ui-number, ui-textarea: a label element names the text part, and follows the label coming, going and being replaced by an aria-label', async () => {
  for (const [tag, role] of TEXTS) {
    const root = await mount(`<div><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box);
    eq([part.getAttribute('role'), box.labels.length, part.hasAttribute('aria-labelledby')], [role, 0, false], `${tag}: first: no label, no name`);
    root.insertAdjacentHTML('afterbegin', '<label for="x">Name</label>');
    await soon();
    const label = root.querySelector('label');
    eq([label.id.length > 0, part.getAttribute('aria-labelledby') === label.id, label.textContent, label.getAttribute('for')], [true, true, 'Name', 'x'], `${tag}: a label for the control names the part, and is given an id`);
    label.remove();
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: the label goes, the name goes`);
    root.insertAdjacentHTML('afterbegin', '<label id="mine">Mine</label>');
    root.firstElementChild.setAttribute('for', 'x');
    await soon();
    eq([part.getAttribute('aria-labelledby'), root.firstElementChild.id], ['mine', 'mine'], `${tag}: a label that has an id keeps it`);
    box.setAttribute('aria-label', 'Own');
    await soon();
    eq([part.getAttribute('aria-label'), part.hasAttribute('aria-labelledby')], ['Own', false], `${tag}: an aria-label on the element wins over a label`);
    box.removeAttribute('aria-label');
    await soon();
    eq([part.hasAttribute('aria-label'), part.getAttribute('aria-labelledby')], [false, 'mine'], `${tag}: and the label names it again when the aria-label goes`);
    const wrapped = await mount(`<label>Wrapped <${tag}></${tag}></label>`);
    const inner = wrapped.querySelector(tag), innerPart = textOf(inner);
    eq([inner.labels.length, innerPart.getAttribute('aria-labelledby') === wrapped.id && wrapped.id.length > 0], [1, true], `${tag}: a wrapping label names the part`);
  }
  const f = await mount('<ui-field label="Email"><ui-input name="e"></ui-input></ui-field>');
  await soon();
  const input = f.querySelector('ui-input'), lab = f.querySelector(':scope > [data-part="label"]');
  eq([input.getAttribute('aria-labelledby') === lab.id, textOf(input).getAttribute('aria-labelledby')], [true, lab.id], 'a ui-field names it once: the part carries the same single id');
});

await test('ui-input, ui-number, ui-textarea: the part says whether it is multi-line, as a native control does; a spinbutton says nothing', async () => {
  const root = await mount('<div><ui-input></ui-input><ui-number></ui-number><ui-textarea></ui-textarea></div>');
  eq([...root.children].map((el) => [textOf(el).getAttribute('role'), textOf(el).getAttribute('aria-multiline')]), [['textbox', 'false'], ['spinbutton', null], ['textbox', 'true']], 'aria-multiline on each');
});

await test('ui-input, ui-number, ui-textarea: a press on a disabled control (text, padding, icon), its own or a fieldset\'s, focuses nothing and draws no ring', async () => {
  const inside = (box) => box.contains(document.activeElement);
  for (const [tag] of TEXTS) {
    const icon = tag === 'ui-textarea' ? '' : '<ui-icon name="user"></ui-icon>';
    const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><fieldset id="fs"><${tag} id="x" value="${tag === 'ui-number' ? '12' : 'dis'}">${icon}</${tag}></fieldset></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = root.querySelector('#x'), part = textOf(box), fs = root.querySelector('#fs');
    const spots = () => {
      const r = box.getBoundingClientRect(), t = part.getBoundingClientRect(), i = box.querySelector('ui-icon')?.getBoundingClientRect();
      return { text: [t.left + 4, t.top + t.height / 2], padding: [r.left + 2, r.top + r.height / 2], ...(i ? { icon: [i.left + i.width / 2, i.top + i.height / 2] } : {}) };
    };
    for (const [where, at] of Object.entries(spots())) {
      document.activeElement?.blur();
      await drive([{ click: at }]);
      eq([inside(box), box.matches(':focus-within')], [true, true], `${tag}: first: an enabled control takes the press on its ${where}`);
    }
    document.activeElement?.blur();
    for (const how of ['own', 'fieldset']) {
      box.disabled = how === 'own'; fs.disabled = how === 'fieldset';
      await soon();
      eq(box.isDisabled, true, `${tag}: disabled by ${how}`);
      for (const [where, at] of Object.entries(spots())) {
        await drive([{ click: at }]);
        eq([inside(box), box.matches(':focus-within'), document.activeElement === document.body || !box.contains(document.activeElement)], [false, false, true], `${tag}: ${how}: a press on the ${where} focuses nothing in it`);
      }
      box.disabled = false; fs.disabled = false;
      await soon();
    }
  }
});

await test('ui-input: an email or a URL is submitted without the spaces around it; text keeps them, and the value stays as typed', async () => {
  const f = await form('<ui-input name="e" type="email" value="  a@b.co  "></ui-input><ui-input name="u" type="url" value="  https://a.co/  "></ui-input><ui-input name="t" value="  keep  "></ui-input>');
  await soon();
  const [e, u, t] = f.querySelectorAll('ui-input');
  eq([data(f), f.checkValidity(), e.value, textOf(e).textContent], [{ e: 'a@b.co', u: 'https://a.co/', t: '  keep  ' }, true, '  a@b.co  ', '  a@b.co  '], 'trimmed for email and url only; the value and the text are as written');
  e.type = 'text'; u.type = 'text';
  await soon();
  eq(data(f), { e: '  a@b.co  ', u: '  https://a.co/  ', t: '  keep  ' }, 'as text, the spaces are submitted');
  t.type = 'email';
  await soon();
  eq(data(f).t, 'keep', 'and trimmed once it is an email');
});

await test('ui-input: an author-written text part keeps its own inputmode and spellcheck, and the element\'s still win', async () => {
  const f = await form('<ui-input id="a" type="email"><span data-part="text" inputmode="numeric" spellcheck="true"></span></ui-input><ui-input id="b" type="email"></ui-input>');
  await soon();
  const a = f.querySelector('#a'), b = f.querySelector('#b');
  eq([textOf(b).getAttribute('inputmode'), textOf(b).getAttribute('spellcheck'), textOf(a).getAttribute('inputmode'), textOf(a).getAttribute('spellcheck')], ['email', 'false', 'numeric', 'true'], 'a created part gets the type\'s; the author\'s part keeps its own');
  a.type = 'url';
  await soon();
  eq([textOf(a).getAttribute('inputmode'), textOf(a).getAttribute('spellcheck')], ['numeric', 'true'], 'a later type change leaves them');
  a.setAttribute('inputmode', 'tel');
  await soon();
  eq(textOf(a).getAttribute('inputmode'), 'tel', 'the element\'s own wins');
  a.removeAttribute('inputmode');
  await soon();
  eq(textOf(a).getAttribute('inputmode'), 'url', 'and when it goes the type\'s returns');
});

await test('ui-input, ui-number, ui-textarea: a failed reportValidity moves the focus to the text part', async () => {
  const holder = document.body.appendChild(document.createElement('div'));
  try {
    for (const [tag] of TEXTS) {
      holder.innerHTML = `<form><${tag} name="n" required aria-label="n"></${tag}></form>`;
      await soon();
      const box = holder.querySelector(tag), part = textOf(box);
      document.activeElement?.blur();
      eq([document.activeElement === part, box.validity.valueMissing], [false, true], `${tag}: first: invalid, focus elsewhere`);
      const ok = box.reportValidity();
      await soon();
      eq([ok, document.activeElement === part], [false, true], `${tag}: reporting the problem focuses the text part`);
      part.blur();
    }
  } finally { holder.remove(); }
});

const frames2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const mid = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };
const optionsOf = (box) => [...box.querySelectorAll('ui-option')];
const listOf = (box) => box.querySelector(':scope > [data-part="list"]');
const isOpen = (box) => listOf(box).matches(':popover-open');
const textLeft = (el) => { const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) if (n.nodeValue.trim()) { const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().left * 100) / 100; } return null; };
const press = async (...keys) => { await drive(keys.map((k) => ({ press: k }))); await settled(); };

await test('ui-select: the element is the combobox; a pick submits, fires input and change, and a reset, a fieldset and the first-option rule follow', async () => {
  const f = await form('<fieldset><ui-select name="env" required placeholder="Choose"><div data-part="list"><ui-option value="dev">Dev</ui-option><ui-option value="prod">Prod</ui-option></div></ui-select></fieldset>');
  const box = f.querySelector('ui-select'), list = listOf(box), valuePart = box.querySelector(':scope > [data-part="value"]'), chevron = box.querySelector(':scope > [data-part="chevron"]');
  const [dev, prod] = optionsOf(box);
  const border = () => getComputedStyle(box).borderTopColor;
  box.scrollIntoView();
  await settled();
  eq([box.internals.role, box.tabIndex, box.children.length, box.lastElementChild === chevron, box.querySelector('select')], ['combobox', 0, 3, true, null], 'first: the element is the combobox with a tab stop; a list, a value and a chevron; no native select');
  eq([box.getAttribute('aria-haspopup'), box.getAttribute('aria-expanded'), box.getAttribute('aria-controls') === list.id && list.id !== '', list.getAttribute('role'), list.getAttribute('popover'), isOpen(box), getComputedStyle(list).display], ['listbox', 'false', true, 'listbox', 'manual', false, 'none'], 'closed: the pointers to the list, and the list hidden');
  eq([chevron.hasAttribute('data-created'), chevron.getAttribute('aria-hidden'), chevron.querySelector('path').getAttribute('d') === icons['caret-up-down']], [true, 'true', true], 'a created chevron with the caret-up-down glyph');
  eq([dev.internals.role, dev.id !== '', dev.internals.ariaSelected, prod.internals.ariaSelected], ['option', true, 'false', 'false'], 'options: role, an id, nothing selected');
  eq([data(f), box.value, valuePart.textContent, box.matches(':state(placeholder)'), box.validity.valueMissing, f.checkValidity(), getComputedStyle(valuePart).color === color('var(--color-muted)')], [{ env: '' }, '', 'Choose', true, true, false, true], 'the placeholder is shown, muted, and the value is missing');
  f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), border() === color('var(--color-bad)')], [true, true], 'shown after a failed submit');
  const log = [];
  for (const type of ['input', 'change']) box.addEventListener(type, (e) => log.push(`${type}:${e.target === box}:${box.value}:${data(f).env}`));
  await drive([{ click: mid(box) }]);
  await settled();
  eq([isOpen(box), box.matches(':state(open)'), box.getAttribute('aria-expanded'), log], [true, true, 'true', []], 'a press opens the list and picks nothing');
  eq([prod.matches(':state(selected)')], [false], 'nothing selected before the pick');
  await drive([{ click: mid(prod) }]);
  await settled();
  eq([log, isOpen(box), box.getAttribute('aria-expanded'), data(f), box.value, valuePart.textContent, box.matches(':state(placeholder)'), f.checkValidity(), border() === color('var(--color-edge)'), document.activeElement === box], [['input:true:prod:prod', 'change:true:prod:prod'], false, 'false', { env: 'prod' }, 'prod', 'Prod', false, true, true, true], 'a click on an option picks it, closes the list, fires input then change on the element, and the form follows');
  eq([prod.internals.ariaSelected, dev.internals.ariaSelected, prod.matches(':state(selected)'), dev.matches(':state(selected)'), getComputedStyle(valuePart).color === color('var(--color-ink)')], [ 'true', 'false', true, false, true], 'the option is selected, the text is ink');
  await drive([{ click: mid(box) }]);
  await drive([{ click: mid(prod) }]);
  await settled();
  eq([log.length, isOpen(box), box.value], [2, false, 'prod'], 'picking the chosen option again closes and fires nothing');
  f.reset();
  await soon();
  eq([data(f), valuePart.textContent, box.matches(':state(placeholder)'), box.matches(':state(user-invalid)')], [{ env: '' }, 'Choose', true, false], 'a reset returns to the placeholder');
  box.value = 'dev';
  await soon();
  eq([data(f), valuePart.textContent, log.length], [{ env: 'dev' }, 'Dev', 2], 'a script write sets the value and fires nothing');
  // The fieldset: the opposite state first.
  box.blur();
  eq([box.matches(':state(disabled)'), box.tabIndex, isOpen(box)], [false, 0, false], 'enabled and closed first');
  f.querySelector('fieldset').disabled = true;
  await soon();
  eq([box.matches(':state(disabled)'), box.tabIndex, getComputedStyle(box).opacity, data(f)], [true, -1, '0.45', {}], 'fieldset disabled: not submitted, out of the tab order');
  log.length = 0;
  await drive([{ click: mid(box) }]);
  await settled();
  eq([isOpen(box), document.activeElement === box, log], [false, false, []], 'a press on a disabled select neither opens it nor takes focus');
  box.focus();
  await drive([{ press: 'Enter' }, { press: ' ' }]);
  await settled();
  eq([isOpen(box), box.open], [false, false], 'a key does nothing');
  box.open = true;
  eq(isOpen(box), false, 'nor does the open property');
  f.querySelector('fieldset').disabled = false;
  await soon();
  eq([box.tabIndex, data(f)], [0, { env: 'dev' }], 'enabled again');
  // A disabled select ignores events a page sends it: it keeps focus away from a press, and opens on no key or pointer.
  box.disabled = true;
  await soon();
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  box.dispatchEvent(down);
  box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
  const kept = ['Enter', ' ', 'Escape'].map((k) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }); box.dispatchEvent(e); return e.defaultPrevented; });
  eq([down.defaultPrevented, isOpen(box), kept], [true, false, [false, false, false]], 'disabled: a press keeps focus away and opens nothing, and nor does a key');
  box.disabled = false;
  await soon();
  eq([box.matches(':state(disabled)'), isOpen(box)], [false, false], 'enabled and closed again');
  // Disabled while open closes it.
  await drive([{ click: mid(box) }]);
  eq(isOpen(box), true, 'open before it is disabled');
  box.disabled = true;
  await soon();
  eq([isOpen(box), box.getAttribute('aria-expanded')], [false, 'false'], 'disabling closes the list');
  box.disabled = false;
  await soon();
  eq(isOpen(box), false, 'enabling does not open it again');
});

await test('ui-select: the value rule: the first enabled option, the value attribute, the placeholder; options that come, go or change', async () => {
  const f = await form('<ui-select id="a" name="a"><div data-part="list"><ui-option value="x" disabled>X</ui-option><ui-option value="y">Why</ui-option><ui-option value="z">Zed</ui-option></div></ui-select><ui-select id="b" name="b" value="z"><div data-part="list"><ui-option value="y">Why</ui-option><ui-option value="z">Zed</ui-option></div></ui-select><ui-select id="c" name="c" placeholder="None"><div data-part="list"><ui-option value="y">Why</ui-option></div></ui-select><ui-select id="d" name="d" required><div data-part="list"></div></ui-select>');
  const q = (id) => f.querySelector('#' + id), text = (id) => q(id).querySelector(':scope > [data-part="value"]').textContent;
  eq([data(f), text('a'), text('b'), text('c'), q('d').validity.valueMissing], [{ a: 'y', b: 'z', c: '', d: '' }, 'Why', 'Zed', 'None', true], 'first: no attribute and no placeholder takes the first enabled option; an attribute and a placeholder win');
  q('a').querySelector('ui-option[disabled]').disabled = false;
  await soon();
  eq([q('a').value, text('a'), data(f).a], ['y', 'Why', 'y'], 'enabling an option before the chosen one changes nothing: the first-option default was settled on y');
  q('a').querySelector('ui-option').disabled = true;
  q('a').value = 'z'; await soon();
  q('a').querySelector('ui-option:nth-child(3)').textContent = 'Zed 2';
  await soon();
  eq([text('a'), q('a').value], ['Zed 2', 'z'], 'relabelling the chosen option changes the text');
  q('a').querySelector('ui-option:nth-child(3)').remove();
  await soon();
  eq([text('a'), q('a').value], ['Why', 'y'], 'removing the chosen option: the value names an option again, the first enabled one (x is disabled)');
  // an option that arrives later, and one made by script
  const late = document.createElement('ui-option'); late.value = 'q'; late.textContent = 'Queue';
  q('d').querySelector('[data-part="list"]').append(late);
  await soon();
  eq([q('d').value, text('d'), q('d').validity.valueMissing, data(f).d], ['q', 'Queue', false, 'q'], 'an option added later becomes the first enabled one, and the missing value is met');
  const g = document.createElement('ui-select');
  g.innerHTML = '<div data-part="list"><ui-option value="m">Em</ui-option></div>';
  f.append(g);
  await soon();
  eq([g.value, g.querySelector('[data-part="value"]').textContent], ['m', 'Em'], 'a select made by script reads its options');
});

await test('ui-select: named and described by its ui-field in every layout, and the field shows its error', async () => {
  const f = await form('<ui-field-group layout="hidden"><ui-field label="Region" id="r"><ui-select name="region"><div data-part="list"><ui-option value="x">X</ui-option><ui-option value="y">Y</ui-option></div></ui-select></ui-field></ui-field-group><ui-field label="Zone" help="Where it runs." layout="stacked" id="z"><ui-select name="zone" required placeholder="Choose"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-select></ui-field><label for="own">Own</label><ui-select id="own" name="own"><div data-part="list"><ui-option value="o">O</ui-option></div></ui-select>');
  await soon();
  const r = f.querySelector('#r'), z = f.querySelector('#z');
  const part = (field, name) => field.querySelector(`:scope > [data-part="${name}"]`);
  const rs = r.querySelector('ui-select'), zs = z.querySelector('ui-select');
  eq([rs.getAttribute('aria-labelledby') === part(r, 'label').id, zs.getAttribute('aria-labelledby') === part(z, 'label').id, rs.labels[0] === part(r, 'label'), zs.labels[0] === part(z, 'label')], [true, true, true, true], 'the field names each select');
  eq([part(r, 'label').getBoundingClientRect().width <= 1, zs.getAttribute('aria-describedby') === part(z, 'help').id], [true, true], 'hidden: clipped but still naming; stacked: described by the help');
  eq([f.querySelector('#own').labels[0].textContent, f.querySelector('#own').labels.length], ['Own', 1], 'a label for the id names it: the element is labelable');
  f.requestSubmit();
  await soon();
  eq([z.matches(':state(invalid)'), part(z, 'help').textContent.length > 0, part(z, 'help').textContent !== 'Where it runs.'], [true, true, true], 'after a failed submit the help shows the message');
  zs.value = 'a';
  await soon();
  eq([part(z, 'help').textContent, z.matches(':state(invalid)')], ['Where it runs.', false], 'fixed');
});

await test('ui-select: the list opens under the box one margin away, with control-height rows, one margin of padding and the control\'s corner; a click picks, Escape closes, a press outside closes and picks nothing; fieldset disabled', async () => {
  const opts = (n) => Array.from({ length: n }, (_, i) => `<ui-option value="v${i}">Option ${i}</ui-option>`).join('');
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:20px"><form id="f"><fieldset id="fs"><ui-select id="s" name="s" aria-label="S"><div data-part="list">${opts(3)}</div></ui-select><ui-select id="long" name="long" aria-label="L"><ui-icon name="house"></ui-icon><div data-part="list">${opts(12)}<ui-option value="w" disabled>Wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide</ui-option></div></ui-select></fieldset></form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), long = row.querySelector('#long'), fs = row.querySelector('#fs');
  const r2 = (v) => Math.round(v * 100) / 100, rect = (el) => el.getBoundingClientRect();
  const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
  const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.id}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  eq([isOpen(s), getComputedStyle(listOf(s)).display], [false, 'none'], 'first: closed, and the list takes no room');
  await drive([{ click: mid(s) }]);
  await settled();
  const list = listOf(s), [o0, o1, o2] = optionsOf(s), box = rect(s), l = rect(list), cs = getComputedStyle(list);
  eq([isOpen(s), list.dataset.side], [true, 'below'], 'open below the box');
  eq(r2(l.top - box.bottom), 5, 'the gap from box to list is one margin');
  eq([r2(l.left - box.left), r2(l.width), r2(l.height)], [0, r2(box.width), 100], 'as wide as the box and aligned to it; three rows and the paddings and borders: 90 + 8 + 2');
  eq([rect(o0).height, rect(o1).height, rect(o2).height, r2(rect(o0).top - l.top), r2(rect(o0).left - l.left), r2(l.right - rect(o0).right)], [30, 30, 30, 5, 5, 5], 'rows are a control tall inside the border and one margin of padding');
  eq([cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor === color('var(--color-edge)'), cs.boxShadow, cs.borderTopLeftRadius, getComputedStyle(o0).borderTopLeftRadius], ['1px', 'solid', true, 'none', '8px', '3px'], 'a border, no shadow, the control\'s corner, rows at the nested radius');
  eq(textLeft(o0) === textLeft(s.querySelector('[data-part="value"]')), true, 'option text lines up with the box\'s text');
  eq([s.getAttribute('aria-activedescendant') === o0.id, o0.matches(':state(active)'), o0.matches(':state(selected)')], [true, true, true], 'the list opens with the chosen option active, and named by aria-activedescendant');
  await drive([{ move: mid(o2) }]);
  await settled();
  eq([s.getAttribute('aria-activedescendant') === o2.id, o2.matches(':state(active)'), o0.matches(':state(active)'), getComputedStyle(o2).backgroundColor === color('var(--color-tint)'), getComputedStyle(o0).fontWeight, getComputedStyle(o2).fontWeight], [true, true, false, true, '500', '400'], 'the pointer makes an option active (tint, named by aria-activedescendant); the selected one is weight 500');
  // Escape: closes without a pick, and is stopped only when the list was open.
  s.focus();
  keys.length = 0;
  await press('Escape');
  eq([isOpen(s), keys, s.value, log, s.getAttribute('aria-activedescendant')], [false, [], 'v0', [], null], 'Escape closes without a pick, and is kept from the page (it never reaches the stage)');
  keys.length = 0;
  await press('Escape');
  eq(keys, [['Escape', false]], 'Escape on a closed select goes on to the page');
  // Enter and Space open the closed box and do not submit.
  keys.length = 0;
  await press('Enter');
  eq([isOpen(s), submits.length, keys], [true, 0, [['Enter', true]]], 'Enter on the closed box opens the list, is kept from the form and does not submit');
  keys.length = 0;
  await press('Escape', ' ');
  eq([isOpen(s), submits.length, keys], [true, 0, [[' ', true]]], 'Space opens it too, and does not scroll the page');
  // Enter with the list open picks the active option.
  await drive([{ move: mid(o1) }]);
  await press('Enter');
  eq([isOpen(s), s.value, log, submits.length], [false, 'v1', ['input:s:v1', 'change:s:v1'], 0], 'Enter on the open list picks the active option');
  // A press outside closes and picks nothing.
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open before the outside press');
  log.length = 0;
  await drive([{ click: [3, 3] }]);
  await settled();
  eq([isOpen(s), s.value, log], [false, 'v1', []], 'a press outside closes it and picks nothing');
  // A press on the box closes it again; a click on a disabled option does nothing.
  await drive([{ click: mid(s) }, { click: mid(s) }]);
  await settled();
  eq(isOpen(s), false, 'a second press on the box closes the list');
  // The long list: 8 rows and a scroll, the widest option, a disabled option.
  long.scrollIntoView(); await settled();
  await drive([{ click: mid(long) }]);
  await settled();
  const ll = listOf(long), lr = rect(ll), lbox = rect(long);
  eq([r2(lr.height), ll.scrollHeight > ll.clientHeight, getComputedStyle(ll).overflowY], [250, true, 'auto'], 'eight rows plus the paddings, then it scrolls');
  eq([lr.width > lbox.width, lr.width <= document.documentElement.clientWidth], [true, true], 'it grows to the widest option, within the viewport');
  const wide = optionsOf(long).at(-1);
  eq([getComputedStyle(wide).color === color('var(--color-muted)'), wide.internals.ariaDisabled, wide.matches(':state(disabled)')], [true, 'true', true], 'a disabled option is muted');
  wide.scrollIntoView({ block: 'nearest' });
  await drive([{ click: mid(wide) }]);
  await settled();
  eq([isOpen(long), long.value], [true, 'v0'], 'a click on a disabled option picks nothing and keeps the list open');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(long), false, 'closed');
  // fieldset disabled while open closes it; a press then does nothing.
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open before the fieldset is disabled');
  fs.disabled = true;
  await soon();
  eq([isOpen(s), s.matches(':state(disabled)')], [false, true], 'a disabled fieldset closes it');
  log.length = 0;
  await drive([{ click: mid(s) }]);
  await settled();
  eq([isOpen(s), log], [false, []], 'a press does nothing');
  fs.disabled = false;
  await soon();
});

await test('ui-select: the open list stays with the box in a scrolled container, and everything it started stops when it closes', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="box" style="height:200px;width:300px;overflow:auto"><div style="height:600px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div></div>');
  const box = row.querySelector('#box'), s = row.querySelector('#s'), list = listOf(s);
  box.scrollIntoView(); await settled();
  await drive([{ click: mid(s) }]);
  await settled();
  const gap = () => Math.round(list.getBoundingClientRect().top - s.getBoundingClientRect().bottom);
  eq([isOpen(s), gap()], [true, 5], 'open under the box');
  box.scrollTop = 20;
  await frames2();
  eq([gap(), Math.round(list.getBoundingClientRect().left - s.getBoundingClientRect().left)], [5, 0], 'a scroll in the container moves the list with the box');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(s), false, 'closed by an outside press');
  const top = list.style.getPropertyValue('--popup-y');
  box.scrollTop = 0;
  await frames2();
  window.dispatchEvent(new Event('resize'));
  eq(list.style.getPropertyValue('--popup-y'), top, 'closed: a scroll and a resize place nothing');
  // disconnect while open: the browser hides the list; that nothing is left listening is measured in "ui-select: open is whether the list is showing"
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open again');
  const parent = s.parentElement;
  s.remove();
  await soon();
  eq(list.matches(':popover-open'), false, 'removing the select while open hides the list');
  parent.append(s);
  await soon();
  eq([isOpen(s), s.getAttribute('aria-expanded')], [false, 'false'], 'reconnected closed');
});

// ---- ui-select keys (trusted input) ----
const selectKit = (id, label, opts, attrs = '') => `<ui-select id="${id}" name="${id}" aria-label="${label}" ${attrs}><div data-part="list">${opts.map(([v, t, off]) => `<ui-option value="${v}"${off ? ' disabled' : ''}>${t}</ui-option>`).join('')}</div></ui-select>`;
const activeOf = (box) => optionsOf(box).find((o) => o.id === box.getAttribute('aria-activedescendant'))?.value ?? null;

await test('ui-select keys: open, move, skip a disabled option, pick, cancel', async () => {
  const errors = []; const onError = (e) => errors.push(e.message); window.addEventListener('error', onError);
  try {
    const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f"><fieldset id="fs">${selectKit('s', 'S', [['a', 'Alpha'], ['b', 'Bravo'], ['c', 'Charlie', 1], ['d', 'Delta'], ['e', 'Echo'], ['f', 'Foxtrot', 1]], 'value="b"')}${selectKit('edge', 'Edge', [['x', 'X', 1], ['y', 'Y'], ['z', 'Z'], ['w', 'W', 1]], 'value="z"')}${selectKit('none', 'None', [['p', 'P', 1], ['q', 'Q', 1]], 'placeholder="Nothing"')}${selectKit('off', 'Off', [['a', 'A'], ['b', 'B']], 'disabled')}</fieldset></form></div>`);
    const f = row.querySelector('#f'), s = row.querySelector('#s'), edge = row.querySelector('#edge'), none = row.querySelector('#none'), off = row.querySelector('#off'), fs = row.querySelector('#fs');
    const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
    const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
    const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.id}:${e.target.value}`));
    s.scrollIntoView(); await settled();
    await drive([{ move: [3, 3] }]);
    const state = (box = s) => [isOpen(box), activeOf(box), box.value];
    // press from the closed state, read, and close with Escape (and see it closed: the opposite state for the next key)
    const closedKey = async (k, want, box = s) => {
      const was = keys.length;
      await press(k);
      eq([state(box), keys.slice(was).filter((x) => x[0] !== 'Alt')], [want, [[k.split('+').at(-1), true]]], `closed, ${k}`);
      await press('Escape');
      eq(isOpen(box), false, `closed again after ${k}`);
    };
    s.focus();
    eq([document.activeElement === s, state()], [true, [false, null, 'b']], 'first: focused, closed, no active option, the value b');
    await closedKey('ArrowDown', [true, 'b', 'b']);
    await closedKey('Enter', [true, 'b', 'b']);
    await closedKey(' ', [true, 'b', 'b']);
    await closedKey('ArrowUp', [true, 'a', 'b']);
    await closedKey('Home', [true, 'a', 'b']);
    await closedKey('End', [true, 'e', 'b']);
    await closedKey('Alt+ArrowDown', [true, 'b', 'b']);
    eq([submits.length, log], [0, []], 'opening submits nothing and changes nothing');
    // Page keys and Alt+Up are not the closed box's.
    keys.length = 0;
    await press('PageDown', 'PageUp', 'Alt+ArrowUp');
    eq([state(), keys.filter((k) => ['PageDown', 'PageUp', 'ArrowUp'].includes(k[0])).map((k) => k[1])], [[false, null, 'b'], [false, false, false]], 'a closed box leaves Page Up, Page Down and Alt+Up alone');
    // Moving: skips disabled, no wrap, no value change.
    await press('ArrowDown');
    eq(state(), [true, 'b', 'b'], 'open on b');
    const walk = async (k, want, what) => { const was = keys.length; await press(k); eq([activeOf(s), s.value, isOpen(s), keys.slice(was).map((x) => x[1]), optionsOf(s).filter((o) => o.matches(':state(active)')).map((o) => o.value)], [want, 'b', true, [true], [want]], what); };
    await walk('ArrowDown', 'd', 'Down skips the disabled c');
    await walk('ArrowDown', 'e', 'Down to e');
    await walk('ArrowDown', 'e', 'Down at the last enabled option stays put (f is disabled, no wrap)');
    await walk('ArrowUp', 'd', 'Up skips c');
    await walk('ArrowUp', 'b', 'Up to b');
    await walk('ArrowUp', 'a', 'Up to a');
    await walk('ArrowUp', 'a', 'Up at the first stays put');
    await walk('End', 'e', 'End goes to the last enabled option, not the disabled f');
    await walk('Home', 'a', 'Home');
    await walk('PageDown', 'e', 'Page Down clamps at the last enabled option');
    await walk('PageUp', 'a', 'Page Up clamps at the first');
    eq(log, [], 'moving changed no value');
    // Escape after moving restores nothing: nothing changed.
    await press('ArrowDown', 'ArrowDown');
    eq(state(), [true, 'd', 'b'], 'moved to d, the value still b');
    await press('Escape');
    eq([state(), log], [[false, null, 'b'], []], 'Escape closes without a pick');
    // Picks. Each starts closed, on b.
    await press('ArrowDown', 'ArrowDown', 'Enter');
    eq([state(), log], [[false, null, 'd'], ['input:s:d', 'change:s:d']], 'Enter picks the active option, closes, and fires input and change');
    log.length = 0;
    await press('Enter');
    eq(state(), [true, 'd', 'd'], 'open on the picked option');
    await press('Enter');
    eq([state(), log], [[false, null, 'd'], []], 'picking the value it already has fires nothing');
    await press('Enter', 'ArrowUp', ' ');
    eq([state(), log], [[false, null, 'b'], ['input:s:b', 'change:s:b']], 'Space picks');
    log.length = 0;
    await press('Enter', 'ArrowDown', 'Alt+ArrowUp');
    eq([state(), log], [[false, null, 'd'], ['input:s:d', 'change:s:d']], 'Alt+Up picks and closes');
    await press('Alt+ArrowDown');
    eq(state(), [true, 'd', 'd'], 'Alt+Down opens on the selected option');
    await press('ArrowUp', 'Alt+ArrowDown');
    eq(state(), [true, 'b', 'd'], 'Alt+Down on the open list moves nothing');
    await press('Escape');
    eq([submits.length, log.length], [0, 2], 'no key submitted the form');
    // Disabled options at the ends: Home and End and the closed keys skip them too.
    log.length = 0;
    edge.focus();
    await closedKey('Home', [true, 'y', 'z'], edge);
    await closedKey('End', [true, 'z', 'z'], edge);
    await closedKey('ArrowUp', [true, 'y', 'z'], edge);
    await press('Enter', 'Home');
    eq(activeOf(edge), 'y', 'Home on the open list skips the disabled first option');
    await press('End');
    eq(activeOf(edge), 'z', 'End skips the disabled last option');
    await press('PageUp');
    eq(activeOf(edge), 'y', 'Page Up skips the disabled first option');
    await press('PageDown');
    eq(activeOf(edge), 'z', 'Page Down skips the disabled last option');
    await press('Escape');
    // Nothing to land on: no active option, no throw.
    none.focus();
    eq(state(none), [false, null, ''], 'all disabled: empty value');
    for (const k of ['ArrowDown', 'Enter', 'Escape', 'ArrowUp', 'Home', 'End', 'Enter', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'a', 'Alt+ArrowUp', 'Escape']) {
      await press(k);
      eq([activeOf(none), none.value, none.getAttribute('aria-activedescendant')], [null, '', null], `all disabled: ${k} leaves no active option`);
    }
    await press('Enter');
    eq(isOpen(none), true, 'all disabled: the list still opens');
    await press('Enter');
    eq([isOpen(none), none.value, log], [false, '', []], 'all disabled: Enter closes, picks nothing');
    eq(errors, [], 'no key threw');
    // A disabled select handles no key: its own attribute, and a fieldset's.
    const ev = (box, k, o = {}) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }); box.dispatchEvent(e); return e.defaultPrevented; };
    const tried = (box) => ['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End', 'a', 'Tab'].map((k) => ev(box, k));
    eq([tried(off), isOpen(off)], [[false, false, false, false, false, false, false, false], false], 'a disabled select handles no key');
    fs.disabled = true;
    await soon();
    eq([tried(s), isOpen(s), s.matches(':state(disabled)')], [[false, false, false, false, false, false, false, false], false, true], 'a select in a disabled fieldset handles no key');
    fs.disabled = false;
    await soon();
    // Modifiers: Control and Meta keys are the browser's.
    eq([ev(s, 'ArrowDown', { ctrlKey: true }), ev(s, 'ArrowDown', { metaKey: true }), isOpen(s)], [false, false, false], 'Ctrl and Meta with a key are left alone');
  } finally { window.removeEventListener('error', onError); }
});

await test('ui-select typeahead and Tab', async () => {
  const fruit = [['apple', 'Apple'], ['apricot', 'Apricot'], ['banana', 'Banana'], ['black', 'Blackberry', 1], ['blue', 'Blueberry'], ['cherry', 'Cherry'], ['ny', 'New York'], ['nw', 'Newark']];
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', fruit, 'value="banana"')}<div id="after" tabindex="0">after</div></form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), after = row.querySelector('#after');
  const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  const state = () => [isOpen(s), activeOf(s), s.value];
  const fresh = async () => { s.blur(); await settled(); s.focus(); await settled(); eq([state(), document.activeElement === s], [[false, null, 'banana'], true], 'a fresh, closed select'); };
  await fresh();
  // A key from the closed box opens on the first match; the value stays.
  keys.length = 0;
  await drive([{ type: 'c' }]);
  await settled();
  eq([state(), keys, log], [[true, 'cherry', 'banana'], [['c', true]], []], 'c opens on Cherry; the key is kept from the page; the value is untouched');
  await drive([{ type: 'a' }]);
  eq(state(), [true, 'cherry', 'banana'], 'no option starts with "ca": the active option stays');
  // Focus leaving by a script closes the list and picks nothing.
  after.focus(); await settled();
  eq([state(), log], [[false, null, 'banana'], []], 'a script moving focus away closes the list without a pick');
  await fresh();
  await drive([{ type: 'ap' }]);
  eq(state(), [true, 'apple', 'banana'], 'ap: the first option that starts with it');
  await drive([{ type: 'r' }]);
  eq(state(), [true, 'apricot', 'banana'], 'apr: the string grows');
  await press('Escape');
  await fresh();
  await drive([{ type: 'B' }]);
  eq(state(), [true, 'banana', 'banana'], 'B matches banana: case does not matter');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'blue', 'the same letter again goes to the next option that starts with it, skipping the disabled Blackberry');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'and round to the first');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'blue', 'and on');
  eq(s.value, 'banana', 'typing changed no value');
  await press('Escape');
  await fresh();
  // Space belongs to the string while one is in progress.
  await drive([{ type: 'new y' }]);
  eq([state(), log], [[true, 'ny', 'banana'], []], '"new y": a space inside the string neither picks nor closes');
  await press('Escape');
  await fresh();
  await drive([{ type: 'newa' }]);
  eq(activeOf(s), 'nw', 'newa: Newark');
  await press('Escape');
  await fresh();
  // The string starts again after 500 ms.
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'b: Banana');
  await new Promise((r) => setTimeout(r, 560));
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'a second b after the reset starts a new string: Banana again, not the cycle');
  await press('Escape');
  // Control, Meta and Alt with a character are not typeahead.
  await fresh();
  const ev = (k, o) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }); s.dispatchEvent(e); return e.defaultPrevented; };
  eq([ev('c', { ctrlKey: true }), ev('c', { metaKey: true }), ev('c', { altKey: true }), state()], [false, false, false, [false, null, 'banana']], 'a shortcut is not a typed letter');
  // Tab picks, closes and moves on.
  await fresh();
  keys.length = 0;
  await press('ArrowDown', 'ArrowDown');
  eq(state(), [true, 'blue', 'banana'], 'open on blue');
  await press('Tab');
  eq([state(), log, keys.at(-1), document.activeElement === after], [[false, null, 'blue'], ['input:blue', 'change:blue'], ['Tab', false], true], 'Tab picks, closes, is not cancelled, and focus moved on');
  log.length = 0;
  s.focus(); await settled();
  await press('ArrowDown', 'Tab');
  eq([state(), log, document.activeElement === after], [[false, null, 'blue'], [], true], 'Tab on the chosen option fires nothing');
  s.focus(); await settled();
  keys.length = 0;
  await press('Tab');
  eq([state(), log, keys, document.activeElement === after], [[false, null, 'blue'], [], [['Tab', false]], true], 'Tab on the closed box does nothing special');
  // The timer: one is pending after a key, and none after the select is disabled or removed.
  const real = { set: window.setTimeout, clear: window.clearTimeout }, live = new Set();
  window.setTimeout = (fn, ms, ...rest) => { const id = real.set.call(window, (...a) => { live.delete(id); fn(...a); }, ms, ...rest); if (ms === 500) live.add(id); return id; };
  window.clearTimeout = (id) => { live.delete(id); real.clear.call(window, id); };
  try {
    const type = (k) => s.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    eq(live.size, 0, 'no timer before a key');
    type('b');
    eq(live.size, 1, 'a key starts one 500 ms timer');
    type('b');
    eq(live.size, 1, 'the next key replaces it');
    s.disabled = true;
    await soon();
    eq(live.size, 0, 'disabling stops the timer');
    s.disabled = false;
    await soon();
    s.open = false;
    type('b');
    eq(live.size, 1, 'a timer again');
    s.remove();
    await soon();
    eq(live.size, 0, 'removing the select stops the timer');
  } finally { window.setTimeout = real.set; window.clearTimeout = real.clear; }
});

await test('ui-select: the active option stays in view in a long list', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px"><ui-select id="s" name="s" aria-label="S"><div data-part="list">${many.map(([v, t]) => `<ui-option value="${v}">${t}</ui-option>`).join('')}</div></ui-select></div></div>`);
  const s = row.querySelector('#s'), list = listOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  const scrolls = () => [window.scrollX, window.scrollY, document.scrollingElement.scrollTop, stage.scrollTop];
  const before = scrolls();
  await press('ArrowDown');
  const at = list.getBoundingClientRect(), place0 = [at.top, at.left, at.height];
  eq([isOpen(s), activeOf(s), list.scrollTop, list.scrollHeight > list.clientHeight], [true, 'v0', 0, true], 'open on the first option, list not scrolled; the list is longer than its box');
  const inside = (what) => {
    const o = optionsOf(s).find((x) => x.matches(':state(active)')), r = o.getBoundingClientRect(), l = list.getBoundingClientRect();
    const top = l.top + list.clientTop, bottom = top + list.clientHeight;
    eq([r.top >= top, r.bottom <= bottom, scrolls(), [l.top, l.left, l.height], isOpen(s), s.getAttribute('aria-activedescendant') === o.id], [true, true, before, place0, true, true], `${what}: the active option (${o.value}) is inside the list, the page did not scroll, the list did not move`);
    return o.value;
  };
  await press(...Array(7).fill('ArrowDown'));
  eq([inside('Down to the 8th row'), list.scrollTop], ['v7', 0], 'the 8th row fits without scrolling');
  await press('ArrowDown');
  eq([inside('Down past the fold'), list.scrollTop > 0], ['v8', true], 'the 9th row scrolls the list');
  await press('End');
  eq([inside('End'), list.scrollTop], ['v19', list.scrollHeight - list.clientHeight], 'End: the last option, the list scrolled to its end');
  await press(...Array(8).fill('ArrowUp'));
  eq(inside('Up past the top fold'), 'v11', 'Up past the fold scrolls back');
  await press('Home');
  eq([inside('Home'), list.scrollTop], ['v0', 0], 'Home: the first option, the list at its top');
  await press('PageDown');
  eq(inside('Page Down'), 'v10', 'Page Down moves ten');
  await press('PageDown');
  eq(inside('Page Down again'), 'v19', 'Page Down clamps at the end');
  await press('PageUp');
  eq(inside('Page Up'), 'v9', 'Page Up moves ten');
  await press('PageUp');
  eq(inside('Page Up again'), 'v0', 'Page Up clamps at the start');
  eq(s.value, 'v0', 'no value changed');
  // A typed string also brings its option into view, and a list opened on the chosen option shows it.
  await press('Escape');
  await drive([{ type: 'option 15' }]);
  eq([inside('typeahead'), list.scrollTop > 0], ['v15', true], 'a typed string scrolls to its match');
  await press('Enter');
  await press('ArrowDown');
  eq([inside('reopened'), s.value], ['v15', 'v15'], 'the list opens on the chosen option, in view');
});

// ---- ui-select: what the review found (open follows the list, the value names an option, touch, repeat, rest) ----
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const end = performance.now() + ms; while (performance.now() < end) { if (fn()) return true; await wait(30); } return !!fn(); };
// Counts the listeners added to window and document that are still live: a removeEventListener removes one, and so does an aborted signal.
const watchListeners = () => {
  const entries = [], targets = [window, document];
  for (const target of targets) {
    const add = target.addEventListener, remove = target.removeEventListener;
    target.addEventListener = function (type, listener, options) { entries.push({ target, type, listener, options }); return add.call(this, type, listener, options); };
    target.removeEventListener = function (type, listener, options) { const i = entries.findIndex((e) => e.target === target && e.type === type && e.listener === listener); if (i >= 0) entries.splice(i, 1); return remove.call(this, type, listener, options); };
  }
  return {
    live: () => entries.filter((e) => !(e.options && typeof e.options === 'object' && e.options.signal?.aborted)).length,
    stop: () => { for (const target of targets) { delete target.addEventListener; delete target.removeEventListener; } },
  };
};
const shape = (box) => [box.open, !!listOf(box)?.matches(':popover-open'), box.getAttribute('aria-expanded'), box.matches(':state(open)')];
const CLOSED = [false, false, 'false', false], OPEN = [true, true, 'true', true];

await test('ui-select: open is whether the list is showing: a move, the page hiding it, a list that goes or is replaced and a removal all close it, and nothing is left listening', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div id="a">${selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C']])}</div><div id="b"></div></div>`);
  const s = row.querySelector('#s'), a = row.querySelector('#a'), b = row.querySelector('#b');
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  const watch = watchListeners();
  try {
    const base = watch.live();
    const delta = () => watch.live() - base;
    // Opened by property, not focus: a browser that blurs a removed select must not be what closes it.
    const openIt = async () => { s.blur(); s.open = true; await soon(); eq([shape(s), delta()], [OPEN, 3], 'opened: the list shows, and window scroll, window resize and the document press are the three listeners'); };
    eq([shape(s), delta()], [CLOSED, 0], 'first: closed and nothing listening');
    await openIt();
    s.open = false; await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'closed by the property: no listener left');
    // A move within one task: disconnect and connect with no disposal between, and the browser hides the list.
    await openIt();
    b.append(s);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'moved while open: closed, and no listener left');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 3], 'one press opens it again');
    s.open = false; await soon();
    a.append(s);
    await soon();
    // The page hides the popover itself.
    await openIt();
    listOf(s).hidePopover();
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'the page called hidePopover(): closed, and no listener left');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 3], 'one press opens it again');
    s.open = false; await soon();
    // The list part is taken out and put back, or swapped for another.
    await openIt();
    const list = listOf(s);
    list.remove();
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'the list part was removed: closed, and no listener left');
    s.append(list);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'put back: still closed');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 3], 'one press opens it again');
    s.open = false; await soon();
    await openIt();
    const next = document.createElement('div');
    next.dataset.part = 'list';
    next.innerHTML = '<ui-option value="n">N</ui-option><ui-option value="m">M</ui-option>';
    list.replaceWith(next);
    await soon();
    eq([shape(s), delta(), list.matches(':popover-open'), s.getAttribute('aria-controls') === next.id && next.id !== '', next.getAttribute('role')], [CLOSED, 0, false, true, 'listbox'], 'the list part was replaced: closed, no listener left, and the new list is the box\'s');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta(), next.matches(':popover-open')], [OPEN, 3, true], 'one press opens the new list');
    s.open = false; await soon();
    // Removing the select while open.
    await openIt();
    const parent = s.parentElement;
    s.remove();
    await soon();
    eq([next.matches(':popover-open'), s.open, delta()], [false, false, 0], 'removed while open: the list is hidden and no listener is left');
    parent.append(s);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'put back: closed');
    // Disabled while open, with no focus to lose: a disabled select is closed.
    await openIt();
    s.disabled = true;
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'disabled while open: closed, and no listener left');
    s.disabled = false;
    await soon();
    eq(shape(s), CLOSED, 'enabled again: still closed');
  } finally { watch.stop(); }
});

await test('ui-select: the value is a native select\'s: an option without a value is its text, a value no option has is not kept, and a settled value is not changed by a new option', async () => {
  const f = await form(`<ui-select id="t" name="t" aria-label="T"><div data-part="list"><ui-option>One</ui-option><ui-option>Two</ui-option></div></ui-select>
    <ui-select id="z" name="z" aria-label="Z" value="zzz" required placeholder="Pick"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="n" name="n" aria-label="N"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="p" name="p" aria-label="P"><div data-part="list"><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>`);
  const q = (id) => f.querySelector('#' + id), text = (id) => q(id).querySelector(':scope > [data-part="value"]').textContent;
  const opt = (id, i) => optionsOf(q(id))[i], sel = (id) => optionsOf(q(id)).map((o) => o.matches(':state(selected)'));
  q('t').scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // 6. An option without a value attribute has its text as its value.
  eq([optionsOf(q('t')).map((o) => o.value), q('t').value, sel('t'), data(f).t], [['One', 'Two'], 'One', [true, false], 'One'], 'first: an option without a value has its text, and the first one is chosen, alone');
  await drive([{ click: mid(q('t')) }]);
  await drive([{ click: mid(opt('t', 1)) }]);
  await settled();
  eq([q('t').value, sel('t'), data(f).t, text('t'), isOpen(q('t'))], ['Two', [false, true], 'Two', 'Two', false], 'a click on Two gives the value "Two" and only Two is selected');
  opt('t', 0).textContent = 'Uno';
  await soon();
  eq([opt('t', 0).value, q('t').value, sel('t')], ['Uno', 'Two', [false, true]], 'a value that is text follows the text, and the chosen value stays on Two');
  opt('t', 0).value = '';
  eq([opt('t', 0).value, opt('t', 0).hasAttribute('value')], ['', true], 'writing an empty value to the property gives an empty value, not the text');
  opt('t', 0).removeAttribute('value');
  eq(opt('t', 0).value, 'Uno', 'without the attribute it is the text again');
  // 7. A value no option has.
  const z = q('z');
  eq([z.value, text('z'), z.validity.valueMissing, z.checkValidity(), data(f).z, z.matches(':state(placeholder)')], ['', 'Pick', true, false, '', true], 'a value attribute that no option has: empty, the placeholder, required fails, and "" is submitted');
  z.value = 'b'; await soon();
  eq([z.value, z.checkValidity(), data(f).z], ['b', true, 'b'], 'a value an option has is kept');
  z.value = 'nope'; await soon();
  eq([z.value, text('z'), z.checkValidity(), data(f).z], ['', 'Pick', false, ''], 'a script write of a value no option has: empty, and required fails');
  z.value = 'b'; await soon();
  optionsOf(z)[1].remove(); await soon();
  eq([z.value, text('z'), z.checkValidity(), data(f).z], ['', 'Pick', false, ''], 'the chosen option removed: empty, not the old value behind an empty box');
  z.querySelector('[data-part="list"]').append(Object.assign(document.createElement('ui-option'), { value: 'b', textContent: 'B' })); await soon();
  eq([z.value, data(f).z], ['', ''], 'the option coming back does not bring the value back');
  z.value = 'a'; await soon();
  optionsOf(z)[0].value = 'aa'; await soon();
  eq([z.value, text('z'), data(f).z], ['', 'Pick', ''], 'the chosen option\'s value changed: empty');
  const n = q('n');
  eq([n.value, text('n')], ['a', 'A'], 'no placeholder: the first enabled option');
  n.value = 'zzz'; await soon();
  eq([n.value, text('n'), data(f).n], ['a', 'A', 'a'], 'a write of a value no option has: the first enabled option');
  n.value = 'b'; await soon();
  optionsOf(n)[1].remove(); await soon();
  eq([n.value, text('n'), data(f).n], ['a', 'A', 'a'], 'the chosen option removed: the first enabled option');
  // Options that are not there yet: the written value waits for them.
  const g = document.createElement('ui-select');
  g.name = 'g'; g.setAttribute('aria-label', 'G');
  f.append(g); await soon();
  g.value = 'm'; await soon();
  eq([g.value, data(f).g], ['m', 'm'], 'with no options a written value is kept and submitted');
  g.insertAdjacentHTML('afterbegin', '<div data-part="list"><ui-option value="k">K</ui-option><ui-option value="m">M</ui-option></div>'); await soon();
  eq([g.value, g.querySelector('[data-part="value"]').textContent, data(f).g], ['m', 'M', 'm'], 'the options arrive: the value that was written names one of them');
  const h = document.createElement('ui-select');
  h.name = 'h'; h.setAttribute('aria-label', 'H'); h.setAttribute('placeholder', 'None');
  f.append(h); await soon();
  h.value = 'nope'; await soon();
  h.insertAdjacentHTML('afterbegin', '<div data-part="list"><ui-option value="k">K</ui-option></div>'); await soon();
  eq([h.value, data(f).h], ['', ''], 'options arrive that do not have the written value: empty');
  // A settled value is not changed by an option that comes before it.
  const p = q('p');
  eq([p.value, data(f).p], ['b', 'b'], 'p: the first option, settled');
  p.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([p.value, text('p'), data(f).p], ['b', 'B', 'b'], 'an option added before it does not change the value');
  p.querySelector('ui-option[value="b"]').remove(); await soon();
  eq([p.value, text('p')], ['n', 'N'], 'its option going away does: the first enabled option');
  p.value = 'c'; await soon();
  p.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'x', textContent: 'X' })); await soon();
  eq(p.value, 'c', 'a written value is not changed by an option added before it either');
  f.reset(); await soon();
  eq([p.value, data(f).p], ['x', 'x'], 'a reset goes back to the first enabled option as it is now');
  // A value attribute that names a real option, then written "" and a value no option has: the write wins over the attribute.
  f.insertAdjacentHTML('beforeend', `<ui-select id="w1" name="w1" aria-label="W1" value="b" placeholder="Pick" required><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="w2" name="w2" aria-label="W2" value="zzz"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="w3" name="w3" aria-label="W3" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>`);
  await soon();
  const w1 = q('w1'), w2 = q('w2'), w3 = q('w3');
  eq([w1.value, w1.validity.valueMissing], ['b', false], 'w1: the attribute names option b');
  w1.value = ''; await soon();
  eq([w1.value, text('w1'), data(f).w1, w1.validity.valueMissing, w1.matches(':state(placeholder)')], ['', 'Pick', '', true, true], 'an empty write over an attribute that names an option: empty, the placeholder, valueMissing, "" submitted');
  w1.value = 'a'; await soon();
  w1.value = 'nope'; await soon();
  eq([w1.value, text('w1'), data(f).w1, w1.validity.valueMissing], ['', 'Pick', '', true], 'a write of a value no option has, over the attribute: empty, not the attribute\'s b');
  // An attribute that names no option, then an option before the first: the value had settled on the first option.
  eq([w2.value, text('w2'), data(f).w2], ['a', 'A', 'a'], 'w2: an attribute no option has reads as never given: the first option');
  w2.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([w2.value, text('w2'), data(f).w2], ['a', 'A', 'a'], 'an option added before it does not change a value that has settled on an option');
  // The chosen option removed, then an option before the first.
  eq(w3.value, 'b', 'w3: the attribute names option b');
  optionsOf(w3)[1].remove(); await soon();
  eq([w3.value, data(f).w3], ['a', 'a'], 'its option going away: the first enabled option');
  w3.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([w3.value, text('w3'), data(f).w3], ['a', 'A', 'a'], 'then an option added before it does not change that');
});

await test('ui-select: the value model, as a table: one chosen option, which changes only at a first option, a pick, a write, a reset or the attribute, and its option going away', async () => {
  // An option is its value, upper-cased as its text; a trailing "!" is a disabled one. An action is [what, argument]; after each, the value is expected.
  const make = (v) => { const o = document.createElement('ui-option'); o.value = v.replace('!', ''); o.textContent = o.value.toUpperCase(); if (v.endsWith('!')) o.disabled = true; return o; };
  const acts = {
    prepend: (s, v) => listOf(s).prepend(make(v)),
    append: (s, v) => listOf(s).append(make(v)),
    remove: (s, v) => optionsOf(s).find((o) => o.value === v).remove(),
    disable: (s, v) => { optionsOf(s).find((o) => o.value === v).disabled = true; },
    enable: (s, v) => { optionsOf(s).find((o) => o.value === v).disabled = false; },
    revalue: (s, v) => { const [from, to] = v.split('>'); optionsOf(s).find((o) => o.value === from).value = to; },
    write: (s, v) => { s.value = v; },
    pick: (s, v) => { s.open = true; optionsOf(s).find((o) => o.value === v).click(); },
    attr: (s, v) => { s.setAttribute('value', v); },
    // Several actions in one task: the later one wins over the earlier.
    attrwrite: (s, v) => { const [a, w] = v.split('>'); s.setAttribute('value', a); s.value = w; },
    attrpick: (s, v) => { const [a, p] = v.split('>'); s.setAttribute('value', a); s.open = true; optionsOf(s).find((o) => o.value === p).click(); },
    // The attribute, then the list rebuilt in the same task: the choice is made against the list as it is when the task is settled.
    attrreplace: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).replaceChildren(...l.split(',').map(make)); },
    attrempty: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).replaceChildren(); listOf(s).append(...l.split(',').map(make)); },
    attrhtml: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).innerHTML = l.split(',').map((x) => `<ui-option value="${x}">${x.toUpperCase()}</ui-option>`).join(''); },
    attrappend: (s, v) => { const [a, n] = v.split('>'); s.setAttribute('value', a); listOf(s).append(make(n)); },
    reset: (s) => { s.closest('form').reset(); },
    fill: (s, v) => listOf(s).append(...v.split(',').map(make)),
  };
  const rows = [
    // first options
    ['no attribute, no placeholder: the first option', '', ['a', 'b'], [['start', '', 'a']]],
    ['no attribute, a placeholder: none', 'placeholder="Pick"', ['a', 'b'], [['start', '', '']]],
    ['the attribute names an option', 'value="b"', ['a', 'b'], [['start', '', 'b']]],
    ['the attribute names an option, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['start', '', 'b']]],
    ['the attribute names a disabled option: it is chosen', 'value="a"', ['a!', 'b'], [['start', '', 'a']]],
    ['the attribute names no option: the first enabled one', 'value="zzz"', ['a!', 'b'], [['start', '', 'b']]],
    ['the attribute names no option, a placeholder: none', 'value="zzz" placeholder="Pick"', ['a', 'b'], [['start', '', '']]],
    ['all disabled: none', '', ['a!', 'b!'], [['start', '', '']]],
    ['options arrive for a select that had none', 'value="b"', [], [['fill', 'a,b', 'b']]],
    ['options arrive, the attribute names none', 'value="zzz"', [], [['fill', 'a,b', 'a'], ['append', 'zzz', 'a']]],
    ['a value written before the options arrive is met by them', '', [], [['write', 'b', 'b'], ['fill', 'a,b', 'b']]],
    // a pick
    ['a pick', 'value="b"', ['a', 'b', 'c'], [['pick', 'c', 'c'], ['pick', 'a', 'a']]],
    // a write
    ['a write names an option', 'value="b"', ['a', 'b', 'c'], [['write', 'c', 'c']]],
    ['a write of a value no option has: the first enabled option', 'value="b"', ['a!', 'b', 'c'], [['write', 'nope', 'b'], ['write', 'c', 'c'], ['write', '', 'b']]],
    ['a write of a value no option has: none with a placeholder', 'value="b" placeholder="Pick" required', ['a', 'b'], [['write', 'nope', ''], ['write', 'b', 'b'], ['write', '', '']]],
    // a reset and the attribute
    ['a reset resolves as at first', 'value="b"', ['a', 'b', 'c'], [['write', 'c', 'c'], ['reset', '', 'b']]],
    ['a reset against the list as it is now', '', ['b', 'c'], [['pick', 'c', 'c'], ['prepend', 'x', 'c'], ['reset', '', 'x']]],
    ['a reset with a placeholder', 'placeholder="Pick"', ['a', 'b'], [['write', 'b', 'b'], ['reset', '', '']]],
    ['the attribute changing', 'value="b"', ['a', 'b', 'c'], [['write', 'a', 'a'], ['attr', 'c', 'c'], ['attr', 'zzz', 'a']]],
    ['the attribute changing, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['attr', 'zzz', ''], ['attr', 'c', 'c']]],
    ['finding: an attribute set and then a value written in one task: the write wins', 'value="b"', ['a', 'b', 'c'], [['attrwrite', 'c>a', 'a']]],
    ['finding: an attribute set and then a pick in one task: the pick wins', 'value="b"', ['a', 'b', 'c'], [['attrpick', 'c>a', 'a']]],
    ['finding: the attribute set, then the list replaced in one task: the attribute\'s option', 'value="x"', ['x', 'y'], [['attrreplace', 'y>x,y,z', 'y'], ['attrreplace', 'c>a,b,c', 'c']]],
    ['finding: the attribute set, then the list set by innerHTML', 'value="x"', ['x', 'y'], [['attrhtml', 'y>x,y,z', 'y']]],
    ['finding: the attribute set, the list emptied and filled', 'value="x"', ['x', 'y'], [['attrempty', 'y>x,y,z', 'y']]],
    ['finding: the attribute names no option, then it is appended in one task', 'value="b"', ['a', 'b'], [['attrappend', 'zzz>zzz', 'zzz']]],
    ['finding: the attribute set to the text it has is no change', 'value="b"', ['a', 'b', 'c'], [['pick', 'c', 'c'], ['attr', 'b', 'c'], ['write', 'a', 'a'], ['attr', 'b', 'a'], ['attr', 'c', 'c']]],
    // the chosen option going away
    ['the chosen option goes: the first enabled one', 'value="b"', ['a!', 'b', 'c'], [['remove', 'b', 'c']]],
    ['the chosen option goes: none with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove', 'b', '']]],
    ['the chosen option goes, all others disabled: none', 'value="b"', ['a!', 'b', 'c!'], [['remove', 'b', '']]],
    ['the chosen option\'s own value changes', 'value="b"', ['a', 'b', 'c'], [['revalue', 'b>bb', 'a']]],
    ['the chosen option\'s own value changes, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['revalue', 'b>bb', '']]],
    // at no other moment
    ['an option before or after the chosen one changes nothing', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['append', 'z', 'b'], ['prepend', 'm', 'b']]],
    ['enabling or disabling another option changes nothing', '', ['a!', 'b', 'c'], [['enable', 'a', 'b'], ['disable', 'c', 'b'], ['disable', 'a', 'b']]],
    ['disabling the chosen option changes nothing', 'value="b"', ['a', 'b'], [['disable', 'b', 'b'], ['enable', 'b', 'b']]],
    // the findings
    ['finding 1: a disabled later, b removed: the first enabled option, not a disabled one', 'value="b"', ['a', 'b', 'c'], [['disable', 'a', 'b'], ['remove', 'b', 'c'], ['write', 'nope', 'c']]],
    ['finding 2: n prepended, b removed: the first option as it is now', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 2: the same with b written', '', ['a', 'b'], [['write', 'b', 'b'], ['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 2: the same with b picked', '', ['a', 'b'], [['pick', 'b', 'b'], ['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 3: n prepended, then a value no option has is written', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['write', 'nope', 'n']]],
    ['finding 4: an option with the attribute\'s value arrives later', 'value="zzz"', ['a', 'b'], [['append', 'zzz', 'a']]],
    ['finding 4: with an earlier written value', 'value="b"', ['a', 'b'], [['write', 'zzz', 'a'], ['append', 'zzz', 'a']]],
    ['finding 5: b removed, a new b arrives', 'value="b"', ['a', 'b'], [['remove', 'b', 'a'], ['append', 'b', 'a']]],
    ['finding 5: the same with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove', 'b', ''], ['append', 'b', '']]],
  ];
  // One form for each row, so that a reset reaches one select. Every mismatch is collected, so that one run names every row that fails.
  const bad = [];
  for (const [name, attrs, opts, steps] of rows) {
    const f = await form(`<ui-select name="s" aria-label="S" ${attrs}><div data-part="list">${opts.map((v) => `<ui-option value="${v.replace('!', '')}"${v.endsWith('!') ? ' disabled' : ''}>${v.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`);
    const s = f.querySelector('ui-select'), placeholder = (attrs.match(/placeholder="([^"]*)"/) ?? [])[1] ?? '';
    for (const [what, arg, want] of steps) {
      if (what !== 'start') { acts[what](s, arg); await soon(); }
      const got = [s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], expect = [want, want && optionsOf(s).length ? want.toUpperCase() : placeholder, want];
      if (JSON.stringify(got) !== JSON.stringify(expect)) bad.push(`${name}: after ${what}${arg ? ' ' + arg : ''}: the value, the shown text and the submitted value: expected ${JSON.stringify(expect)}, got ${JSON.stringify(got)}`);
    }
  }
  eq(bad, [], 'every row');
});

await test('ui-select: a select taken out of the document makes its choice when the value attribute changes, and a data-part="value" above it hides nothing', async () => {
  const f = await form(`<ui-select name="s" aria-label="S" value="b"><div data-part="list">${['a', 'b', 'c'].map((v) => `<ui-option value="${v}">${v.toUpperCase()}</ui-option>`).join('')}</div></ui-select>`);
  const s = f.querySelector('ui-select'), list = s.querySelector('[data-part="list"]');
  s.remove(); await soon();
  s.setAttribute('value', 'zzz'); await soon();
  list.prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq(s.value, 'a', 'out of the document: the attribute chose the first enabled option, and an option prepended a task later moves nothing');
  list.querySelector('ui-option').disabled = true; await soon();
  eq(s.value, 'a', 'and nor does disabling it');
  f.append(s); await soon();
  eq([s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], ['a', 'A', 'a'], 'after connecting again');
  // An ancestor marked data-part="value" does not make the select ignore its own mutations.
  const outer = document.createElement('div'); outer.dataset.part = 'value'; f.append(outer); outer.append(s); await soon();
  s.querySelector('ui-option[value=c]').remove(); s.querySelector('ui-option[value=a]').remove(); await soon();
  eq([s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], ['b', 'B', 'b'], 'under a data-part="value" ancestor: the chosen option left, the first enabled one is chosen and shown');
});

await test('ui-select: markup parsed after the kit is defined (the bundle as a classic script in head) waits for its later options', async () => {
  const frame = document.createElement('iframe');
  frame.src = new URL('./parse.html', import.meta.url).href;
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  document.body.append(frame);
  try {
    await loaded; await soon();
    const d = frame.contentDocument, at = (id) => d.getElementById(id);
    const read = (id) => [at(id).value, at(id).querySelector(':scope > [data-part="value"]').textContent, new FormData(d.getElementById('f')).get(id)];
    eq([read('p1'), read('p2'), read('p3')], [['b', 'B', 'b'], ['c', 'C', 'c'], ['b', 'B', 'b']], 'value="b"; value="c" with a placeholder; the first option disabled: each names an option that is parsed after the first');
    // Parsing is done: the choice was made then, so an option prepended now changes nothing (p3 had no attribute: the first enabled option).
    at('p3').querySelector('[data-part="list"]').prepend(Object.assign(d.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
    eq(read('p3'), ['b', 'B', 'b'], 'an option prepended after the page loaded does not move a choice made when parsing ended');
  } finally { frame.remove(); }
});

await test('ui-select: a kit template that writes the value attribute before its options, rendered again, ends on the attribute\'s option', async () => {
  const f = await form('<div id="host"></div>'), host = f.querySelector('#host');
  const view = (v, opts) => html`<ui-select name="s" aria-label="S" value=${v}><div data-part="list">${opts.map((o) => html`<ui-option value=${o}>${o.toUpperCase()}</ui-option>`)}</div></ui-select>`;
  const read = (s) => [s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s];
  const v = signal('x'), o = signal(['x']);
  render(html`<ui-select name="s" aria-label="S" value=${() => v.value}><div data-part="list">${() => o.value.map((x) => html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host);
  await soon();
  const s = host.querySelector('ui-select');
  v.value = 'y'; o.value = ['x', 'y', 'z']; await soon();
  eq(read(s), ['y', 'Y', 'y'], 'signals in the holes, both written in one task');
  v.value = 'c'; o.value = ['a', 'b', 'c']; await soon();
  eq(read(s), ['c', 'C', 'c'], 'again, with fresh options');
  host.replaceChildren();
  render(view('x', ['x']), host); await soon();
  render(view('y', ['x', 'y', 'z']), host); await soon();
  eq(read(host.querySelector('ui-select')), ['y', 'Y', 'y'], 'the same template rendered again with value y and options x y z');
  render(view('c', ['a', 'b', 'c']), host); await soon();
  eq(read(host.querySelector('ui-select')), ['c', 'C', 'c'], 'and with value c and options a b c');
});

await test('ui-select: a touch scroll that starts on the box opens nothing, a tap opens it, a mouse opens on the press, a right press does not, and a release over an option picks it', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C', 1], ['d', 'D']])}</form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), [oa, ob, oc, od] = optionsOf(s);
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // Synthetic: the suite cannot send real touch. The sequence is what a touch scroll produces: pointerdown, then pointercancel.
  const send = (type, o = {}) => s.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'touch', pointerId: 7, ...o }));
  for (const pointerType of ['touch', 'pen']) {
    eq(isOpen(s), false, `${pointerType}: first closed`);
    send('pointerdown', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: the press alone opens nothing`);
    send('pointercancel', { pointerType });
    send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: a press that was cancelled (a scroll) leaves it closed, even if an up arrives`);
    send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: an up with no press opens nothing`);
    send('pointerdown', { pointerType }); send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), true, `${pointerType}: a tap (down and up, no cancel) opens it`);
    send('pointerdown', { pointerType }); send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: a tap on the open box closes it`);
  }
  send('pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 8 }); send('pointerup', { pointerType: 'touch', isPrimary: false, pointerId: 8 });
  await settled();
  eq(isOpen(s), false, 'a second finger does nothing');
  // The mouse: on the press. A right press does not.
  const mouse = (type, o = {}) => s.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse', pointerId: 1, ...o }));
  mouse('pointerdown', { button: 2 });
  await settled();
  eq(isOpen(s), false, 'a right press does not open it');
  mouse('pointerdown');
  await settled();
  eq(isOpen(s), true, 'a left press opens it');
  mouse('pointerup');
  s.open = false; await settled();
  await drive([{ down: mid(s) }]);
  await settled();
  eq(isOpen(s), true, 'a real mouse press opens it before the release');
  await drive([{ up: mid(s) }]);
  await settled();
  eq([isOpen(s), s.value, log], [true, 'a', []], 'released back on the box: the list stays open, nothing is picked');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(s), false, 'closed');
  // Press on the box, move, release over an option: it picks. Over a disabled one it does not.
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(oc) }]);
  await settled();
  eq([isOpen(s), activeOf(s)], [true, 'a'], 'opened by the press on the chosen option; moving over the disabled option does not make it active');
  await drive([{ up: mid(oc) }]);
  await settled();
  eq([isOpen(s), s.value, log], [true, 'a', []], 'released over a disabled option: nothing is picked and the list stays open');
  await drive([{ click: [3, 3] }]);
  await settled();
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(od) }]);
  await settled();
  eq([isOpen(s), activeOf(s), s.value], [true, 'd', 'a'], 'moving over an option makes it active and picks nothing');
  await drive([{ up: mid(od) }]);
  await settled();
  eq([isOpen(s), s.value, log, data(f).s, document.activeElement === s], [false, 'd', ['input:d', 'change:d'], 'd', true], 'released over an enabled option: it is picked, the list closes, input and change fire once, focus stays on the select');
  // A release over an option after a press that did not open the list (it closed it) picks nothing.
  await drive([{ click: mid(s) }]);
  log.length = 0;
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(ob) }, { up: mid(ob) }]);
  await settled();
  eq([isOpen(s), s.value, log], [false, 'd', []], 'a press that closed the list is not one whose release picks: it stays closed');
  await drive([{ click: mid(s) }]);
  await settled();
  await drive([{ click: mid(ob) }]);
  await settled();
  eq([isOpen(s), s.value], [false, 'b'], 'a later click on an option picks it as before');
});

await test('ui-select: a pointer resting on the list does not take the active option from the keys, and a list that scrolls under it is not a move', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px">${selectKit('s', 'S', many)}${selectKit('p', 'P', many)}</div></div>`);
  const s = row.querySelector('#s'), [r0, , , r3] = optionsOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // A pointer parked where a row will appear, on a select that has seen no pointer event over an option: opened by a key and
  // scrolled by more keys, the row that arrives under the parked pointer is not a move, and Enter picks what the keys chose.
  const p = row.querySelector('#p'), p3 = await (async () => { p.open = true; await soon(); const at = mid(optionsOf(p)[3]); p.open = false; await soon(); return at; })();
  await drive([{ move: p3 }]);
  p.focus();
  await press('ArrowDown');
  await frames2(); await wait(400);
  eq([isOpen(p), activeOf(p)], [true, 'v0'], 'a pointer parked where row 3 appears: the list opens on the chosen option, not on the row under the pointer');
  for (let i = 0; i < 12; i++) { await press('ArrowDown'); await frames2(); }
  await wait(600);
  eq(activeOf(p), 'v12', 'twelve Downs scroll the list under the parked pointer: the active option is still v12 after the list settled');
  await press('Enter');
  await settled();
  eq([isOpen(p), p.value], [false, 'v12'], 'Enter picks what the keys chose, not the row under the parked pointer');
  await drive([{ move: [3, 3] }]);
  await drive([{ click: mid(s) }]);
  await settled();
  const at = mid(r3);
  await press('Escape');
  await drive([{ move: [3, 3] }]);
  // The pointer really moves onto row 3.
  await drive([{ click: mid(s) }]);
  await settled();
  await drive([{ move: at }]);
  await settled();
  eq(activeOf(s), 'v3', 'a pointer that moved onto row 3 makes it the active option');
  // Then it rests, and the keys have the list.
  // WebKit sends its move for a list that scrolled under a still pointer about 100 ms after the scroll: read late, not at once.
  const seen = [];
  for (let i = 0; i < 9; i++) { await press('ArrowDown'); await frames2(); seen.push(activeOf(s)); }
  await wait(400);
  eq([seen, activeOf(s)], [['v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12'], 'v12'], 'Down nine times past the fold, the pointer resting on row 3: one row at a time, and still on v12 after the list has settled, never back to the row under the pointer');
  await press('End'); await frames2(); await wait(400);
  eq(activeOf(s), 'v19', 'End goes to the last option');
  await press('Home'); await frames2(); await wait(400);
  eq(activeOf(s), 'v0', 'Home goes to the first');
  await drive([{ type: 'option 15' }]);
  await frames2(); await wait(400);
  eq(activeOf(s), 'v15', 'typing a string goes to its match');
  await press('Home', ...Array(12).fill('ArrowDown'));
  await frames2(); await wait(400);
  eq(activeOf(s), 'v12', 'twelve Downs from the top');
  await press('Enter');
  eq([s.value, isOpen(s)], ['v12', false], 'Enter picks what the keys chose, not the row under the pointer');
});

await test('ui-select: a touch or pen event over an option is a move only when its coordinates changed', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px">${selectKit('s', 'S', Array.from({ length: 8 }, (_, i) => [`v${i}`, `Option ${i}`]))}</div>`);
  const s = row.querySelector('#s'), o3 = optionsOf(s)[3];
  s.scrollIntoView(); await settled();
  s.focus(); await press('ArrowDown'); await settled();
  const [x, y] = mid(o3), over = (dx) => o3.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'pen', clientX: x + dx, clientY: y }));
  eq([isOpen(s), activeOf(s)], [true, 'v0'], 'first: open on the chosen option');
  over(0); await settled();
  eq(activeOf(s), 'v3', 'a pen event at a new position makes the option active');
  await press('ArrowDown'); await settled();
  eq(activeOf(s), 'v4', 'a key moves on');
  over(0); await settled();
  eq(activeOf(s), 'v4', 'a pen event at the same position is no move');
  over(1); await settled();
  eq(activeOf(s), 'v3', 'a pen event at another position is');
});

await test('ui-select: a held key repeats arrows, Page keys and letters, and does nothing for Enter and Space', async () => {
  const fruit = [['apple', 'Apple'], ['apricot', 'Apricot'], ['banana', 'Banana'], ['blue', 'Blueberry'], ['cherry', 'Cherry']];
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', fruit, 'value="banana"')}</form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s');
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  // A repeat is a keydown with repeat: true. Synthetic: the harness cannot hold a key; the first press of each is real.
  const again = (k) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, repeat: true }); s.dispatchEvent(e); return e.defaultPrevented; };
  const state = () => [isOpen(s), activeOf(s), s.value, log.length];
  eq(state(), [false, null, 'banana', 0], 'first: closed');
  // Space held: it opens, and the repeat does not close it.
  await press(' ');
  eq(state(), [true, 'banana', 'banana', 0], 'Space opens');
  eq([again(' '), state()], [true, [true, 'banana', 'banana', 0]], 'a repeated Space does not pick or close, and is kept from the page');
  await press('Escape');
  // Enter held: it opens, and the repeats neither pick nor reopen.
  await press('Enter');
  eq(state(), [true, 'banana', 'banana', 0], 'Enter opens');
  eq([again('Enter'), again('Enter'), state()], [true, true, [true, 'banana', 'banana', 0]], 'repeated Enter does not pick: the list is still open and nothing fired');
  // Open on another option: a repeated Enter picks nothing; the press picks.
  await press('ArrowDown');
  eq(state(), [true, 'blue', 'banana', 0], 'moved to blue');
  eq([again('Enter'), again(' '), state()], [true, true, [true, 'blue', 'banana', 0]], 'repeated Enter and Space on the open list pick nothing');
  await press('Enter');
  eq([state(), log], [[false, null, 'blue', 2], ['input:blue', 'change:blue']], 'a real Enter picks it, once');
  // After the pick: the held key's repeats do not open it again.
  eq([again('Enter'), again(' '), state()], [true, true, [false, null, 'blue', 2]], 'repeats after the pick do not open the list again');
  eq(submits.length, 0, 'nothing submitted');
  // The keys that may repeat do.
  await press('ArrowDown');
  eq(state()[0], true, 'opened');
  const repeated = async (k) => { const prevented = again(k); await settled(); return [prevented, activeOf(s)]; };
  eq(await repeated('ArrowDown'), [true, 'cherry'], 'a repeated Down moves');
  eq(await repeated('ArrowUp'), [true, 'blue'], 'a repeated Up moves');
  eq(await repeated('PageUp'), [true, 'apple'], 'a repeated Page Up moves');
  eq(await repeated('End'), [true, 'cherry'], 'a repeated End moves');
  await press('Escape');
  eq([...await repeated('b'), isOpen(s)], [true, 'banana', true], 'a repeated letter is typeahead: it opens on the first match');
  await press('Escape');
});

await test('ui-select: Tab from an open list that scrolls picks the option and focus goes to the next control, not to the list', async () => {
  const many = Array.from({ length: 29 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f"><ui-input id="before" name="before" aria-label="Before"></ui-input>${selectKit('s', 'S', many)}<ui-input id="after" name="after" aria-label="After"></ui-input></form></div>`);
  const s = row.querySelector('#s'), before = row.querySelector('#before'), after = row.querySelector('#after'), list = listOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  await press('ArrowDown', 'ArrowDown', 'ArrowDown');
  eq([isOpen(s), activeOf(s), list.scrollHeight > list.clientHeight, after.contains(document.activeElement)], [true, 'v2', true, false], 'first: open on a list longer than its cap, focus on the select');
  await press('Tab');
  await settled();
  eq([isOpen(s), s.value, after.contains(document.activeElement), document.activeElement === document.body, list.contains(document.activeElement)], [false, 'v2', true, false, false], 'Tab picked, closed, and focus is inside the next control');
  s.focus(); await settled();
  await press('ArrowDown', 'ArrowDown');
  await drive([{ press: 'Shift+Tab' }]);
  await settled();
  eq([isOpen(s), s.value, before.contains(document.activeElement), list.contains(document.activeElement)], [false, 'v3', true, false], 'Shift+Tab picks and closes too, and focus goes to the control before, not to the list');
});

await test('ui-select: the combobox has the chosen text as its value, is required when it is, and names its list', async () => {
  const opts = '<ui-option value="a">Alpha</ui-option><ui-option value="b">Bravo</ui-option>';
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><ui-select id="a" name="a" aria-label="A" value="b"><div data-part="list">${opts}</div></ui-select><ui-select id="p" name="p" aria-label="P" placeholder="Pick"><div data-part="list">${opts}</div></ui-select><ui-field label="Region" id="fld"><ui-select id="r" name="r"><div data-part="list">${opts}</div></ui-select></ui-field><label for="own" id="ownl">Own</label><ui-select id="own" name="own"><div data-part="list">${opts}</div></ui-select><ui-select id="mine" aria-label="Sel"><div data-part="list" aria-label="Mine">${opts}</div></ui-select></div>`);
  const q = (id) => row.querySelector('#' + id), part = (id) => q(id).querySelector(':scope > [data-part="value"]');
  q('a').scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // The value: the chosen text is not hidden from the accessibility tree, the placeholder is.
  eq([part('a').textContent, part('a').getAttribute('aria-hidden'), part('p').textContent, part('p').getAttribute('aria-hidden')], ['Bravo', null, 'Pick', 'true'], 'closed: the chosen text is exposed as the value, the placeholder is not');
  q('a').open = true; await soon();
  eq(part('a').getAttribute('aria-hidden'), 'true', 'open: the listbox\'s selected option is read as the value, so the box\'s copy is hidden');
  q('a').open = false; await soon();
  eq(part('a').getAttribute('aria-hidden'), null, 'closed again: exposed');
  q('p').value = 'a'; await soon();
  eq([part('p').textContent, part('p').getAttribute('aria-hidden')], ['Alpha', null], 'a placeholder select with a value: exposed');
  q('p').value = ''; await soon();
  eq(part('p').getAttribute('aria-hidden'), 'true', 'and hidden again when the value is empty');
  // Required follows the property.
  eq([q('a').internals.ariaRequired, q('p').internals.ariaRequired], [null, null], 'not required: no aria-required');
  q('p').required = true; await soon();
  eq(q('p').internals.ariaRequired, 'true', 'required: aria-required true');
  q('p').required = false; await soon();
  eq(q('p').internals.ariaRequired, null, 'not required again');
  // The list is named from the select.
  const name = (id) => [listOf(q(id)).getAttribute('aria-label'), listOf(q(id)).getAttribute('aria-labelledby')];
  eq(name('a'), ['A', null], 'the select\'s aria-label is copied to the list');
  q('a').setAttribute('aria-label', 'A2'); await soon();
  eq(name('a'), ['A2', null], 'and follows a change');
  q('a').setAttribute('aria-labelledby', 'ownl'); await soon();
  eq(name('a'), [null, 'ownl'], 'an aria-labelledby wins and is copied');
  q('a').removeAttribute('aria-labelledby'); await soon();
  eq(name('a'), ['A2', null], 'and back');
  eq([listOf(q('r')).getAttribute('aria-labelledby') === q('fld').querySelector('[data-part="label"]').id, listOf(q('r')).getAttribute('aria-label')], [true, null], 'a ui-field\'s label, which it writes after the select has connected, names the list');
  eq([name('own'), listOf(q('own')).getAttribute('aria-labelledby') === q('ownl').id], [[null, 'ownl'], true], 'a label for the select names the list');
  q('mine').setAttribute('aria-label', 'Other'); await soon();
  eq(name('mine'), ['Mine', null], 'a name the author wrote on the list is kept');
});

await test('ui-select: the open list sets overscroll-behavior contain, is as wide as the viewport at most, is capped by the room, follows its options, and drops an active option that goes', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const wideText = 'W'.repeat(400);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px">${selectKit('s', 'S', many)}${selectKit('w', 'W', [['w1', wideText], ['w2', 'Short']])}${selectKit('d', 'D', [['a', 'Alpha'], ['b', 'Bravo'], ['c', 'Charlie', 1], ['e', 'Echo']], 'value="c"')}${selectKit('g', 'G', [['a', 'A'], ['b', 'B'], ['c', 'C']])}${selectKit('fresh', 'Fresh', many)}</div></div>`);
  const q = (id) => row.querySelector('#' + id);
  const s = q('s'), r2 = (v) => Math.round(v * 100) / 100;
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.open = true; await soon();
  eq([getComputedStyle(listOf(s)).overscrollBehaviorY], ['contain'], 'the list sets overscroll-behavior: contain (the browser then keeps a wheel at its end off the page; only the style is asserted)');
  s.open = false; await soon();
  // An option wider than the viewport.
  const w = q('w');
  w.open = true; await soon();
  const wl = listOf(w).getBoundingClientRect();
  eq([r2(wl.width), r2(wl.left), optionsOf(w)[0].scrollWidth > window.innerWidth], [window.innerWidth, 0, true], 'an option wider than the viewport: the list is exactly the viewport wide, from its edge');
  w.open = false; await soon();
  // A disabled chosen option is not made active on open.
  const d = q('d');
  d.focus();
  await press('ArrowDown');
  eq([isOpen(d), activeOf(d), optionsOf(d).filter((o) => o.matches(':state(active)')).length, optionsOf(d)[2].matches(':state(selected)')], [true, null, 0, true], 'a chosen option that is disabled: it is selected but not active when the list opens');
  await press('Escape');
  // Re-placed when options come and go while open; an active option that is removed or disabled is dropped.
  const g = q('g');
  g.focus();
  await press('ArrowDown');
  const gl = listOf(g), h = () => r2(gl.getBoundingClientRect().height);
  eq([h(), activeOf(g)], [100, 'a'], 'open on three options');
  gl.append(Object.assign(document.createElement('ui-option'), { value: 'd', textContent: 'D' }), Object.assign(document.createElement('ui-option'), { value: 'e', textContent: 'E' }));
  await soon();
  eq(h(), 160, 'two options added while open: the list is taller');
  await press('ArrowDown', 'ArrowDown');
  eq(activeOf(g), 'c', 'moved to c');
  optionsOf(g)[2].remove();
  await soon();
  eq([activeOf(g), g.getAttribute('aria-activedescendant'), h(), isOpen(g)], [null, null, 130, true], 'the active option was removed: none is active, and the list is shorter');
  await press('ArrowDown');
  eq(activeOf(g), 'a', 'the keys go on from the top');
  await press('ArrowDown', 'ArrowDown');
  eq(activeOf(g), 'd', 'moved to d');
  optionsOf(g)[2].disabled = true;
  await soon();
  eq([activeOf(g), g.getAttribute('aria-activedescendant')], [null, null], 'the active option became disabled: none is active');
  await press('Escape');
  // The list opens on a chosen option that is out of its first view, and shows it. A fresh select: its list has never scrolled.
  const fresh = q('fresh');
  fresh.value = 'v17';
  await soon();
  eq(listOf(fresh).scrollTop, 0, 'first: the list has not scrolled');
  fresh.open = true; await soon();
  const list = listOf(fresh), lb = list.getBoundingClientRect(), ob = optionsOf(fresh)[17].getBoundingClientRect();
  eq([activeOf(fresh), list.scrollTop > 0, ob.top >= lb.top && ob.bottom <= lb.bottom], ['v17', true, true], 'opened on the chosen option, scrolled to it, in view');
  fresh.open = false; await soon();
});

await test('ui-select: a list is capped by the room in a short viewport, and a box that scrolls out of its container takes its list with it', async () => {
  const frame = document.createElement('iframe');
  const css = (path) => new URL(path, import.meta.url).href;
  frame.style.cssText = 'width:600px;height:300px;border:0;display:block';
  const many = Array.from({ length: 12 }, (_, i) => `<ui-option value="v${i}">Option ${i}</ui-option>`).join('');
  frame.srcdoc = `<!doctype html>${pageSheets()}<body style="margin:0;font-size:14px"><div style="height:120px"></div><div style="width:300px"><ui-select id="s" aria-label="S"><div data-part="list">${many}</div></ui-select></div><div style="height:90px"></div><div style="width:300px"><ui-select id="t" aria-label="T"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select></div>`;
  stage.append(frame);
  await new Promise((r) => frame.addEventListener('load', r, { once: true }));
  const win = frame.contentWindow, doc = frame.contentDocument;
  for (const file of ['select/select.define.js', 'option/option.define.js']) await new Promise((resolve, reject) => { const sc = doc.createElement('script'); sc.type = 'module'; sc.src = css('../components/' + file); sc.onload = resolve; sc.onerror = reject; doc.head.append(sc); });
  await win.customElements.whenDefined('ui-select');
  await wait(100);
  const s = doc.getElementById('s'), list = s.querySelector('[data-part="list"]'), view = doc.documentElement.clientHeight;
  eq([view, s.getBoundingClientRect().bottom], [300, 150], 'first: a 300px viewport, the box ends at 150');
  s.open = true; await wait(100);
  const lb = list.getBoundingClientRect(), room = view - 150 - 5;
  eq([list.dataset.side, Math.round(lb.height * 100) / 100, room < 250, list.scrollHeight > list.clientHeight], ['below', room, true, true], 'the list is as tall as the room below the box (less than eight rows), and scrolls');
  s.open = false; await wait(50);
  // Near the bottom the list opens above the box, so its place depends on its height: when options come while it is open it is placed again.
  const t = doc.getElementById('t'), tl = t.querySelector('[data-part="list"]');
  const gapAbove = () => Math.round((t.getBoundingClientRect().top - tl.getBoundingClientRect().bottom) * 100) / 100;
  t.open = true; await wait(100);
  eq([tl.dataset.side, gapAbove(), Math.round(tl.getBoundingClientRect().height)], ['above', 5, 100], 'near the bottom the list opens above the box, one margin away');
  for (const v of ['d', 'e']) { const o = doc.createElement('ui-option'); o.value = v; o.textContent = v.toUpperCase(); tl.append(o); }
  await wait(100);
  eq([tl.dataset.side, gapAbove(), Math.round(tl.getBoundingClientRect().height)], ['above', 5, 160], 'two options added while it is open: the list grows upwards and stays one margin from the box');
  t.open = false; await wait(50);
  frame.remove();
  // The box scrolls out of its container: the list does not stay drawn where it was.
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="box" style="height:200px;width:300px;overflow:auto"><div style="height:900px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div></div>');
  const box = row.querySelector('#box'), u = row.querySelector('#s');
  box.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  u.open = true; await soon();
  eq([u.open, isOpen(u)], [true, true], 'first: open, the box in view');
  box.scrollTop = 30; await frames2(); await wait(100);
  eq([u.open, isOpen(u)], [true, true], 'a box that is partly out of view keeps its list');
  box.scrollTop = 400;
  eq(await until(() => !u.open), true, 'a box scrolled out of its container closes the list');
  eq([isOpen(u), u.getAttribute('aria-expanded')], [false, 'false'], 'hidden, and the box says so');
  box.scrollTop = 0; await frames2(); await soon();
  eq(u.open, false, 'scrolled back: it stays closed');
});

await test('ui-select: options defined after the select are read as they will be, and the upgrade changes nothing', async () => {
  // One page defines a tag once, so this runs in a frame that has the select and not yet the option.
  const frame = document.createElement('iframe');
  const url = (path) => new URL(path, import.meta.url).href;
  frame.style.cssText = 'width:600px;height:300px;border:0;display:block';
  frame.srcdoc = `<!doctype html>${pageSheets()}<body style="font-size:14px"><form id="f"><ui-select id="a" name="a" aria-label="A"><div data-part="list"><ui-option value="x" disabled>X</ui-option><ui-option>Two</ui-option><ui-option id="late">Three</ui-option></div></ui-select></form>`;
  stage.append(frame);
  await new Promise((r) => frame.addEventListener('load', r, { once: true }));
  const win = frame.contentWindow, doc = frame.contentDocument;
  const load = (file) => new Promise((resolve, reject) => { const sc = doc.createElement('script'); sc.type = 'module'; sc.src = url(`../components/${file}`); sc.onload = resolve; sc.onerror = reject; doc.head.append(sc); });
  await load('select/select.define.js');
  await win.customElements.whenDefined('ui-select');
  await wait(100);
  const a = doc.getElementById('a'), late = doc.getElementById('late'), shown = () => a.querySelector('[data-part="value"]').textContent;
  const f = doc.getElementById('f');
  eq([win.customElements.get('ui-option'), a.value, shown(), Object.fromEntries(new win.FormData(f))], [undefined, 'Two', 'Two', { a: 'Two' }], 'first: no option class; the first option that is not disabled, its text as its value');
  late.value = 'q';
  a.value = 'q'; await wait(50);
  eq([a.value, shown()], ['q', 'Three'], 'a value property written on an option that is not defined yet is read');
  a.value = 'Two'; await wait(50);
  eq([a.value, shown()], ['Two', 'Two'], 'and a text value is found');
  await load('option/option.define.js');
  await win.customElements.whenDefined('ui-option');
  await wait(100);
  const options = [...a.querySelectorAll('ui-option')];
  eq([options.map((o) => o.value), options.map((o) => o.matches(':state(selected)')), options.map((o) => o.disabled), late.getAttribute('value'), a.value, shown(), Object.fromEntries(new win.FormData(f))], [['x', 'Two', 'q'], [false, true, false], [true, false, false], 'q', 'Two', 'Two', { a: 'Two' }], 'defined: the same values, the same choice, the property is now an attribute, the chosen option is selected');
  a.value = 'q'; await wait(50);
  eq([a.value, shown(), options.map((o) => o.matches(':state(selected)'))], ['q', 'Three', [false, false, true]], 'and it can be picked by value');
  frame.remove();
});

await test('importing a class file registers nothing; a define file registers only its own tag', async () => {
  // A fresh frame: one page defines a tag once. The ids are the registry's, in its order.
  const ids = ['icon', 'button', 'field', 'field-group', 'input', 'select', 'option', 'number', 'textarea', 'slider', 'checkbox', 'switch', 'radio-group', 'radio', 'stack', 'card', 'join', 'tier'];
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
  frame.srcdoc = '<!doctype html><body></body>';
  stage.append(frame);
  await new Promise((r) => frame.addEventListener('load', r, { once: true }));
  const win = frame.contentWindow;
  const load = (file) => win.eval(`import(${JSON.stringify(new URL('../components/' + file, import.meta.url).href)})`);
  const defined = () => ids.filter((id) => win.customElements.get('ui-' + id));
  eq(ids.length, 18, 'first: all 18 components are listed');
  for (const id of ids) await load(id + '/' + id + '.js');
  eq(defined(), [], 'all 18 class files loaded: no tag is defined');
  const loaded = [];
  for (const id of ids) {
    await load(id + '/' + id + '.define.js');
    loaded.push(id);
    eq(defined(), loaded, id + '.define.js defines ui-' + id + ' and no other tag');
  }
  frame.remove();
});

await test('ui-switch: the track and its thumb change state over the motion tokens: 0.12s, ease', async () => {
  const sw = await mount('<ui-switch>Public</ui-switch>');
  const track = sw.querySelector('[data-part="track"]');
  const read = (style) => [style.transitionDuration, style.transitionTimingFunction];
  eq([read(getComputedStyle(track)), read(getComputedStyle(track, '::before'))], [['0.12s', 'ease'], ['0.12s', 'ease']], 'the track and its thumb');
  // Derived from its own properties, at F = 14 (slot 20, mark 16, track 28, thumb 12, padding 2): one size set moves the rest.
  const box = async (tag, style, on) => {
    const root = await mount(`<div class="scope" style="font-size:14px"><${tag} ${on ? 'checked' : ''} style="${style}">x</${tag}></div>`);
    const el = root.firstElementChild, part = el.firstElementChild, r = (e) => e.getBoundingClientRect();
    return { el, part, row: r(el).height, inside: r(part).top >= r(el).top && r(part).bottom <= r(el).bottom, mark: r(part), margin: parseFloat(getComputedStyle(part).marginTop), inner: (pseudo) => getComputedStyle(part, pseudo) };
  };
  // The row is the larger of the slot and the mark: an oversized mark grows it, a smaller one leaves it at the slot with the margin that centres the mark.
  let b = await box('ui-checkbox', '--checkbox-mark-size:30px');
  eq([b.margin, b.mark.width, b.row, b.inside, parseFloat(getComputedStyle(b.part.querySelector('svg')).width)], [0, 30, 30, true, 26], 'a checkbox mark of 30px: the row grows to it, no margin, the tick is the mark minus four borders');
  b = await box('ui-checkbox', '--checkbox-mark-size:12px');
  eq([b.margin, b.row, b.inside, (await box('ui-checkbox', '')).row], [4, 20, true, 20], 'a checkbox mark of 12px leaves the row at the slot, 20, with a margin of 4; with nothing set the row is the slot');
  b = await box('ui-radio', '--radio-mark-size:30px', true);
  eq([b.margin, b.mark.width, b.row, b.inside, b.inner('::before').width], [0, 30, 30, true, '14px'], 'a radio mark of 30px: the row grows to it, the dot is half the mark minus a border');
  b = await box('ui-radio', '--radio-mark-size:12px', true);
  eq([b.margin, b.row, b.inside, (await box('ui-radio', '', true)).row], [4, 20, true, 20], 'a radio mark of 12px: the row stays 20, margin 4; with nothing set the row is the slot');
  b = await box('ui-switch', '--switch-track-height:24px', true);
  eq([b.margin, b.mark.height, b.row, b.inside, (await box('ui-switch', '', true)).row], [0, 24, 24, true, 20], 'a switch track of 24px: the row grows to it; with nothing set the row is the slot');
  b = await box('ui-switch', '--switch-track-width:60px', true);
  eq([b.mark.width, b.inner('::before').translate], [60, '44px'], 'a track of 60px: the on thumb travels 60 - 12 - 2 x 2, so it ends one padding from the far end (58 of 60)');
  b = await box('ui-switch', '--switch-thumb-size:8px', true);
  eq([b.inner('::before').translate, b.inner('').paddingLeft], ['16px', '2px'], 'a thumb of 8px alone (28 - 8 - 2 x 2): the travel follows, the padding stays');
});

await test('tokens: each token file loads alone, at 16px: geometry, colour, motion and reset', async () => {
  const probe = async (file, read) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html><html data-theme="light"><link rel="stylesheet" href="${new URL('../../tokens/' + file, import.meta.url).href}"><body style="margin:0"><div id="p" class="scope" style="font-size:16px;height:var(--control-height);color:var(--color-accent)"></div>`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try { return read(frame.contentDocument, frame.contentWindow); } finally { frame.remove(); }
  };
  const got = {
    geometry: await probe('tokens.geometry.css', (d, w) => w.getComputedStyle(d.getElementById('p')).height),
    colour: await probe('tokens.color.css', (d, w) => w.getComputedStyle(d.getElementById('p')).color),
    motion: await probe('tokens.motion.css', (d, w) => w.getComputedStyle(d.documentElement).getPropertyValue('--motion-duration').trim()),
    reset: await probe('reset.css', (d, w) => [w.getComputedStyle(d.body).lineHeight, w.getComputedStyle(d.documentElement).backgroundColor]),
  };
  eq(got, { geometry: '38px', colour: 'rgb(124, 226, 254)', motion: '0.12s', reset: ['24px', 'rgb(245, 245, 245)'] }, 'one file each');
});

await test('tokens: the roles are the confirmed Radix steps in each mode, a page remaps an alias per mode, and a dark subtree reads the dark scale', async () => {
  const names = ['paper', 'bench', 'ink', 'muted', 'line', 'edge', 'accent', 'on-accent', 'tint', 'bad', 'track'];
  const show = async (theme, head, tail = '', extra = () => null) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    const swatches = names.map((n) => `<i data-role="${n}" style="color:var(--color-${n})"></i>`).join('') + '<i data-role="ring" style="outline:var(--focus-ring)"></i>';
    frame.srcdoc = `<!doctype html><html data-theme="${theme}"><link rel="stylesheet" href="${new URL('../../tokens/tokens.color.css', import.meta.url).href}">${head}<body>${swatches}${tail}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const roles = Object.fromEntries([...d.querySelectorAll('i[data-role]')].map((el) => [el.dataset.role, el.dataset.role === 'ring' ? w.getComputedStyle(el).outlineColor : w.getComputedStyle(el).color]));
      return { roles, extra: extra(d, w) };
    } finally { frame.remove(); }
  };
  const light = { paper: 'rgb(249, 249, 251)', bench: 'rgb(252, 252, 253)', ink: 'rgb(28, 32, 36)', muted: 'rgb(96, 100, 108)', line: 'rgb(217, 217, 224)', edge: 'rgb(205, 206, 214)', accent: 'rgb(124, 226, 254)', 'on-accent': 'rgb(28, 32, 36)', tint: 'rgb(190, 231, 245)', bad: 'rgb(206, 44, 49)', track: 'rgb(232, 232, 236)', ring: 'rgb(96, 179, 215)' };
  const dark = { paper: 'rgb(17, 17, 16)', bench: 'rgb(25, 25, 24)', ink: 'rgb(238, 238, 236)', muted: 'rgb(181, 179, 173)', line: 'rgb(59, 58, 55)', edge: 'rgb(73, 72, 68)', accent: 'rgb(0, 144, 255)', 'on-accent': 'rgb(255, 255, 255)', tint: 'rgb(0, 64, 116)', bad: 'rgb(255, 149, 146)', track: 'rgb(42, 42, 40)', ring: 'rgb(40, 112, 189)' };
  eq((await show('light', '')).roles, light, 'the roles in light: Slate and Sky');
  eq((await show('dark', '')).roles, dark, 'the roles in dark: Sand and Blue');
  const remap = '<style>:root { --accent-9: light-dark(#ff0000, #00ff00); --neutral-12: light-dark(#0000ff, #ffff00); }</style>';
  eq((await show('light', remap)).roles, { ...light, accent: 'rgb(255, 0, 0)', ink: 'rgb(0, 0, 255)' }, 'a remap on :root moves the accent and the ink in light and nothing else');
  eq((await show('dark', remap)).roles, { ...dark, accent: 'rgb(0, 255, 0)', ink: 'rgb(255, 255, 0)' }, 'the same rule moves them in dark');
  const sub = await show('light', '', '<div id="sub" style="color-scheme:dark;background:var(--color-paper)"></div>', (d, w) => w.getComputedStyle(d.getElementById('sub')).backgroundColor);
  eq(sub.extra, dark.paper, 'a subtree with color-scheme dark in a light page reads the Sand paper');
});

await test('tokens/fonts.css: the roles take Inter Tight and IBM Plex Mono, the pinned URL is asked once, and a page without it keeps its own --font-mono', async () => {
  if (!window.fontsAsked) throw new Error('needs the check to answer Google Fonts: run it through npm run check');
  const url = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@600;800&family=IBM+Plex+Mono:wght@400;500&display=swap';
  const link = (f) => `<link rel="stylesheet" href="${new URL('../../' + f, import.meta.url).href}">`;
  const parts = '<span id="d" class="ty t-display">D</span><h1 id="h" class="ty t-heading">H</h1><h2 id="s" class="ty t-subheading">S</h2><span id="k" class="ty t-kicker">K</span><ui-tier tier="brand"><span id="bd" class="ty t-display">B</span></ui-tier><ui-number><span data-part="text">1</span></ui-number><ui-textarea id="m" mono aria-label="m"></ui-textarea>';
  const show = async (head, tail) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html>${head}${pageSheets()}${tail}<body>${parts}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const family = (el) => w.getComputedStyle(el).fontFamily.replaceAll('"', ''); // engines differ on quoting a name with a space
      const weight = (id) => w.getComputedStyle(d.getElementById(id)).fontWeight;
      return Object.assign(['d', 'h', 's', 'k'].map((id) => family(d.getElementById(id))).concat(family(d.querySelector('ui-number > [data-part="text"]')), family(d.getElementById('m'))), { weights: ['d', 'bd', 'h'].map(weight) });
    } finally { frame.remove(); }
  };
  const loaded = await show('', link('tokens/fonts.css'));
  eq(loaded.map((f, i) => f.startsWith(i < 3 ? 'Inter Tight' : 'IBM Plex Mono')), [true, true, true, true, true, true], 'display, heading, subheading, kicker, number text, mono textarea');
  eq(loaded.weights, ['800', '800', '600'], 'with fonts.css: Display 800 at the root and in a Brand tier, heading stays 600');
  eq((await window.fontsAsked()).filter((u) => u === url).length, 1, 'the pinned URL asked once');
  // No fonts.css: a page's own --font-mono, set on html before the token files, is not outranked by a token file.
  const own = await show('<style>html { --font-mono: Courier, monospace; }</style>', '');
  eq(own.weights, ['600', '600', '600'], 'without fonts.css: Display stays 600');
  eq(own.slice(4), ['Courier, monospace', 'Courier, monospace'], 'the number text and a mono textarea read the page\'s own --font-mono');
});

await test('ui-checkbox and ui-switch: one base, click and keyboard, value only when on', async () => {
  const f = await form('<ui-checkbox name="updates" required>Email me</ui-checkbox><ui-switch name="public" value="yes" checked>Public</ui-switch>');
  const box = f.querySelector('ui-checkbox'), sw = f.querySelector('ui-switch');
  eq([data(f), f.checkValidity(), box.internals.role, sw.internals.role, box.tabIndex], [{ public: 'yes' }, false, 'checkbox', 'switch', 0], 'first');
  eq([box.firstElementChild.getAttribute('data-part'), box.lastChild.textContent, sw.firstElementChild.getAttribute('data-part'), box.shadowRoot], ['mark', 'Email me', 'track', null], 'the mark is created before the author\'s label');
  let changes = 0; f.addEventListener('change', () => changes++);
  box.click();
  key(sw, 'Enter');
  await settled();
  eq([data(f), f.checkValidity(), box.matches(':state(checked)'), sw.internals.ariaChecked, changes], [{ updates: 'on' }, true, true, 'false', 2], 'toggled');
  key(box, 'Enter'); key(sw, ' ');
  await settled();
  eq([box.checked, sw.checked, changes], [true, true, 3], 'Enter leaves a checkbox alone; Space toggles');
  f.reset();
  eq([box.checked, sw.checked], [false, true], 'reset');
  box.disabled = true; await settled(); box.click();
  eq([box.checked, box.tabIndex, box.internals.ariaDisabled], [false, -1, 'true'], 'disabled');
});

await test('ui-radio-group: radios find the group by context, one tab stop, arrows move and select', async () => {
  const f = await form('<ui-radio-group name="plan" value="team"><div><ui-radio value="free">Free</ui-radio></div><ui-radio value="team">Team</ui-radio><ui-radio value="org">Org</ui-radio></ui-radio-group>');
  const [free, team, org] = f.querySelectorAll('ui-radio');
  eq([data(f), team.matches(':state(checked)'), free.matches(':state(checked)'), [free.tabIndex, team.tabIndex, org.tabIndex]], [{ plan: 'team' }, true, false, [-1, 0, -1]], 'first');
  team.focus();
  team.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  await settled();
  eq([data(f), org.matches(':state(checked)'), org.tabIndex, document.activeElement === org], [{ plan: 'org' }, true, 0, true], 'arrow down');
  free.click();
  await settled();
  eq([data(f), free.internals.ariaChecked, free.firstElementChild.getAttribute('data-part')], [{ plan: 'free' }, 'true', 'mark'], 'click a nested radio');
  key(team, ' ');
  await settled();
  eq(data(f), { plan: 'team' }, 'Space selects');
});

await test('ui-field: names and describes its control, and shows the control\'s error in place of the help text', async () => {
  const f = await form('<ui-field label="Work email" help="Used to sign in."><ui-input name="email" type="email" required></ui-input></ui-field><ui-field label="Terms" id="terms"><ui-checkbox name="ok" required>I agree</ui-checkbox></ui-field>');
  await soon();
  const field = f.querySelector('ui-field'), inner = f.querySelector('ui-input'), part = inner.querySelector('[data-part="text"]');
  const label = field.querySelector('[data-part="label"]'), help = field.querySelector('[data-part="help"]');
  eq([label.localName, label.textContent, inner.labels[0] === label, inner.getAttribute('aria-describedby') === help.id, help.textContent, field.matches(':state(invalid)')], ['label', 'Work email', true, true, 'Used to sign in.', false], 'first');
  eq([part.getAttribute('aria-labelledby') === label.id, part.getAttribute('aria-describedby') === help.id, label.htmlFor === inner.id, inner.id.length > 0], [true, true, true, true], 'the name and the help reach the text part, which is what is announced');
  eq(document.activeElement === part, false, 'the text starts unfocused');
  label.click();
  eq(document.activeElement === part, true, 'a click on the label focuses the text part');
  part.blur();
  eq([field.firstElementChild === label, field.lastElementChild === help, field.children[1].localName, field.shadowRoot], [true, true, 'ui-input', null], 'its parts sit around what the author wrote');
  const terms = f.querySelector('#terms'), box = terms.querySelector('ui-checkbox');
  eq([box.getAttribute('aria-labelledby') === terms.querySelector('[data-part="label"]').id, terms.querySelector('[data-part="help"]')], [true, null], 'a custom control is named by aria-labelledby; no help, no part');
  f.requestSubmit();
  await soon();
  eq([field.matches(':state(invalid)'), help.textContent.length > 0, help.textContent !== 'Used to sign in.', getComputedStyle(help).color === color('var(--color-bad)')], [true, true, true, true], 'after a failed submit');
  eq(terms.querySelector('[data-part="help"]').textContent, 'Please turn this on to continue.', 'a custom control\'s message shows too');
  inner.value = 'a@b.co'; inner.dispatchEvent(new Event('input', { bubbles: true }));
  await soon();
  eq([help.textContent, field.matches(':state(invalid)')], ['Used to sign in.', false], 'fixed');
});

class TFace extends UIFormElement {
  connected() { super.connected(); if (!this.hasAttribute('tabindex')) this.tabIndex = 0; }
}
define('t-face', TFace);

await test('ui-field: names a form-associated control as it names a native one, and never a ui-button', async () => {
  const f = await form('<ui-field label="Code" help="Six digits." id="a"><ui-button>Paste</ui-button><t-face name="code" required></t-face></ui-field><ui-field id="b"><ui-button>Go</ui-button></ui-field><ui-field label="Outer" id="c"><ui-field label="Inner" id="d"><t-face name="in"></t-face></ui-field></ui-field>');
  await soon();
  const a = f.querySelector('#a'), face = a.querySelector('t-face'), label = a.querySelector('[data-part="label"]'), help = a.querySelector('[data-part="help"]');
  eq([a.control === face, label.htmlFor === face.id, face.id.length > 0], [true, true, true], 'the field finds it, past the button, and the label points at it');
  eq([face.getAttribute('aria-labelledby') === label.id, face.getAttribute('aria-describedby') === help.id, a.querySelector('ui-button').hasAttribute('aria-labelledby')], [true, true, false], 'named and described');
  eq([a.matches(':state(invalid)'), help.textContent], [false, 'Six digits.'], 'quiet before a submit');
  f.requestSubmit();
  await soon();
  eq([a.matches(':state(invalid)'), help.textContent.length > 0, help.textContent !== 'Six digits.'], [true, true, true], 'shows the error after a failed submit');
  const b = f.querySelector('#b');
  eq([b.control, b.querySelector('[data-part="label"]')?.hidden ?? true], [null, true], 'a ui-button is not a control: the field has none and no label');
  eq([f.querySelector('#c').control, f.querySelector('#d').control === f.querySelector('t-face[name="in"]')], [null, true], 'a nested field keeps its own control');
});

await test('ui-field: names a control that is defined or upgraded after the field, and an author-written label names it at once', async () => {
  const named = (field) => { const c = field.control, l = field.querySelector('[data-part="label"]'); return [!!c && !!l && c.getAttribute('aria-labelledby') === l.id && l.id.length > 0, !!l && l.htmlFor.length > 0 && l.htmlFor === c?.id]; };
  // 1. A control whose class arrives after the field is mounted.
  const f = await form('<ui-field label="Late" id="l1"><t-zz-late name="x"></t-zz-late></ui-field><ui-field id="l2"><label data-part="label">Own</label><t-face name="q"></t-face></ui-field><ui-field id="l3"><label data-part="label">Alerts</label><ui-switch name="a"><span data-part="track"></span>On</ui-switch></ui-field>');
  const l1 = f.querySelector('#l1');
  eq([l1.control, f.querySelector('#l1 [data-part="label"]').htmlFor, f.querySelector('t-zz-late').hasAttribute('aria-labelledby')], [null, '', false], 'before the definition the field has no control');
  class TLate extends UIFormElement {}
  define('t-zz-late', TLate);
  await soon();
  eq(named(l1), [true, true], 'defined later: named without any event');
  // 2. An already-defined control that creates no child, under a label the author wrote.
  eq(named(f.querySelector('#l2')), [true, true], 'an author-written label names a form-associated control that makes no part');
  // 3. A switch with its track written by the author, under a label the author wrote.
  eq(named(f.querySelector('#l3')), [true, true], 'an author-written label names a ui-switch whose track the author wrote');
});

await test('ui-field: waits once per undefined tag however often it reconnects, does nothing while detached, and its label follows the current control', async () => {
  const original = customElements.whenDefined;
  const asked = [];
  customElements.whenDefined = function (name) { asked.push(name); return original.call(this, name); };
  try {
    const f = await form('<ui-field label="Wait" id="w1"><t-zz-never-wait name="x"></t-zz-never-wait></ui-field>');
    const field = f.querySelector('#w1');
    const count = () => asked.filter((n) => n === 't-zz-never-wait').length;
    eq(count(), 1, 'one wait after the first connect');
    for (let i = 0; i < 5; i++) { field.remove(); await new Promise((r) => setTimeout(r)); f.append(field); await soon(); }
    eq(count(), 1, 'five removals and appends in separate tasks start no second wait');
    field.remove(); await soon();
    const label = field.querySelector('[data-part="label"]');
    class TNever extends UIFormElement {}
    define('t-zz-never-wait', TNever);
    await new Promise((r) => setTimeout(r)); await soon();
    eq([field.querySelector('[aria-labelledby]'), label.htmlFor, field.isConnected], [null, '', false], 'a detached field ignores the definition');
    f.append(field); await soon();
    const control = field.querySelector('t-zz-never-wait');
    eq([field.control === control, control.getAttribute('aria-labelledby') === label.id && label.id.length > 0], [true, true], 're-appended, the control is found and named');
  } finally { customElements.whenDefined = original; }
  // The label's for follows the current control; an author's for that still points inside the field stays.
  const g = await form('<ui-field label="One" id="g1"><ui-input name="a"></ui-input></ui-field><ui-field id="g2"><label data-part="label" for="g2-keep">Own</label><ui-input name="b"></ui-input><ui-input name="c" id="g2-keep"></ui-input></ui-field>');
  await soon();
  const one = g.querySelector('#g1'), first = one.control, lab = one.querySelector('[data-part="label"]');
  eq([lab.htmlFor === first.id, first.id.length > 0], [true, true], 'the label names the first control');
  first.remove();
  const next = document.createElement('ui-input'); next.name = 'z';
  one.append(next); await soon(); await soon();
  eq([one.control === next, lab.htmlFor === one.control.id, lab.htmlFor !== first.id], [true, true, true], 'a new control: the label follows it');
  eq(g.querySelector('#g2 label').htmlFor, 'g2-keep', 'an author-written for that points inside the field stays');
});

await test('ui-field: a tag that is defined but whose upgrade failed is not waited for: the page answers, and the field names the control that worked', async () => {
  const original = customElements.whenDefined, asked = [];
  customElements.whenDefined = function (name) { asked.push(name); return original.call(this, name); };
  const count = (tag) => asked.filter((n) => n === tag).length;
  // The browser reports the failed upgrade to window.onerror: this test expects it, so it must not fail the suite.
  const reported = [], swallow = (e) => { reported.push(String(e.message)); e.preventDefault(); };
  window.addEventListener('error', swallow);
  try {
    class Boom extends HTMLElement { constructor() { super(); throw new Error('t-zz-boom failed to upgrade'); } }
    customElements.define('t-zz-boom', Boom);
    const f = await form('<ui-field label="L" id="b1"><t-zz-boom></t-zz-boom><ui-input name="n"></ui-input></ui-field>');
    await soon();
    const b1 = f.querySelector('#b1'), input = b1.querySelector('ui-input'), label = b1.querySelector('[data-part="label"]');
    eq([b1.querySelector('t-zz-boom').matches(':defined'), customElements.get('t-zz-boom') === Boom, reported.length > 0], [false, true, true], 'first: the tag is defined and its element is not (the upgrade failed and was reported)');
    eq([b1.control === input, label.htmlFor === input.id && input.id.length > 0, input.getAttribute('aria-labelledby') === label.id], [true, true, true], 'the field names its real control');
    eq(count('t-zz-boom'), 1, 'one wait for the element, not one after another');
    // The same, when the tag is defined while the field waits.
    const g = await form('<ui-field label="L" id="b2"><t-zz-boom-late></t-zz-boom-late><ui-input name="m"></ui-input></ui-field>');
    await soon();
    const b2 = g.querySelector('#b2');
    eq([count('t-zz-boom-late'), b2.control === b2.querySelector('ui-input')], [1, true], 'first: one wait for the undefined tag, and the control is already found');
    customElements.define('t-zz-boom-late', class extends HTMLElement { constructor() { super(); throw new Error('t-zz-boom-late failed to upgrade'); } });
    await soon(); await new Promise((r) => setTimeout(r, 50)); await soon();
    eq([count('t-zz-boom-late'), b2.control === b2.querySelector('ui-input'), b2.querySelector('ui-input').getAttribute('aria-labelledby') === b2.querySelector('[data-part="label"]').id], [1, true, true], 'defined, and its upgrade failed: no second wait, the field still answers');
  } finally { customElements.whenDefined = original; window.removeEventListener('error', swallow); }
});

await test('ui-field: the label\'s for is the field\'s own only while the field wrote it: an author\'s for is never touched, in the page or in a shadow root; a control that is replaced loses the name the field gave it', async () => {
  // Opposite first: a label with no for gets one, and the custom control is named.
  const f = await form('<ui-field label="One" id="a"><ui-input name="a"></ui-input></ui-field><ui-input id="outside" aria-label="outside"></ui-input><ui-field id="b"><label data-part="label" for="outside">Out</label><ui-input name="b"></ui-input></ui-field><ui-field id="c"><label data-part="label" for="nowhere">Nowhere</label><ui-input name="c"></ui-input></ui-field>');
  await soon();
  const a = f.querySelector('#a'), first = a.control, label = a.querySelector('[data-part="label"]');
  eq([label.htmlFor === first.id && first.id.length > 0, first.getAttribute('aria-labelledby') === label.id], [true, true], 'first: the field wrote the for and named the control');
  // A control added before the current one: the for the field wrote follows, and the old control loses its name.
  const earlier = document.createElement('ui-input'); earlier.name = 'z';
  a.prepend(earlier);
  await soon(); await soon();
  eq([a.control === earlier, label.htmlFor === earlier.id, earlier.getAttribute('aria-labelledby') === label.id, first.hasAttribute('aria-labelledby')], [true, true, true, false], 'a control added before the first one takes the label, and the old one is no longer named by it');
  // An author's for, pointing outside the field or at nothing, stays.
  eq([f.querySelector('#b label').htmlFor, f.querySelector('#c label').htmlFor], ['outside', 'nowhere'], 'an author\'s for that points outside the field, or at no id, is not replaced');
  // In a shadow root, an author's for that points inside the field stays.
  const host = document.createElement('div');
  stage.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<ui-field id="s"><label data-part="label" for="second">Own</label><ui-input></ui-input><ui-input id="second"></ui-input></ui-field>';
  await soon();
  const s = root.querySelector('#s');
  eq([s.control === s.querySelector('ui-input'), s.querySelector('label').htmlFor], [true, 'second'], 'in a shadow root the author\'s for stays, wherever the control is');
});

await test('ui-field inline: labels sit beside controls, which line up whatever the label, and actions line up with them', async () => {
  const f = await form('<div class="scope" style="font-size:14px;width:400px"><ui-field-group layout="inline"><ui-field label="Env" id="a"><ui-input name="a"></ui-input></ui-field><ui-field label="A much longer environment label that has to wrap" id="b"><ui-input name="b"></ui-input></ui-field><ui-field id="c"><div id="acts"><ui-button>Go</ui-button></div></ui-field></ui-field-group></div>');
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const box = (id, sel) => f.querySelector(id).querySelector(sel).getBoundingClientRect();
  const a = box('#a', 'ui-input'), b = box('#b', 'ui-input'), acts = box('#c', '#acts');
  const label = box('#a', '[data-part="label"]');
  const host = f.querySelector('#a').getBoundingClientRect(), longHost = f.querySelector('#b').getBoundingClientRect();
  eq([a.height, a.left - host.left, b.left === a.left, acts.left === a.left, a.width, label.height, label.top === a.top], [30, 120, true, true, 280, 30, true], 'the label column is 4H, the control fills the rest');
  const shown = getComputedStyle(f.querySelector('#a [data-part="label"]'));
  eq([shown.fontWeight, shown.color === color('var(--color-muted)')], ['400', true], 'an inline label is regular weight and muted');
  eq([shown.paddingInlineStart, shown.paddingInlineEnd], ['0px', '10px'], 'an inline label starts at the field edge, under the group title, and keeps the text edge before the control');
  eq([longHost.height > 30, b.top === longHost.top], [true, true], 'a long label wraps and the control stays at the top');
  const field = f.querySelector('#a'), text = field.querySelector('[data-part="label"]');
  field.label = 'Supercalifragilisticexpialidocious'; field.help = 'Help';
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const help = box('#a', '[data-part="help"]'), now = box('#a', 'ui-input');
  eq([text.scrollWidth <= text.clientWidth, now.left === a.left, help.left === now.left, help.top - now.bottom], [true, true, true, 5], 'one long word breaks inside the column, and the help sits under the control');
  // The column is --field-label-column, declared on the field: set on the field or on an ancestor it reaches the field; the old --field-label-width changes nothing.
  const column = async (outer, own) => { const root = await mount(`<div class="scope" style="font-size:14px;width:400px;${outer}"><ui-field layout="inline" label="x" style="${own}"><ui-input></ui-input></ui-field></div>`); await soon(); const field = root.firstElementChild; return field.querySelector('ui-input').getBoundingClientRect().left - field.getBoundingClientRect().left; };
  eq([await column('', ''), await column('', '--field-label-column:50px'), await column('--field-label-column:50px', ''), await column('--field-label-width:100px', '')], [120, 50, 50, 120], 'the column: 4H with nothing set; the field\'s own property sets it; an ancestor\'s value reaches the field; the old --field-label-width does not');
});

await test('ui-field-group: a named group whose layout reaches its fields; a field\'s own layout wins', async () => {
  const f = await form('<ui-field-group heading="Sign in" layout="inline"><ui-field label="User" id="a"><ui-input name="u"></ui-input></ui-field><ui-field label="Pass" layout="stacked" id="b"><ui-input name="p"></ui-input></ui-field></ui-field-group><ui-field-group id="bare"><ui-field label="Loose" id="c"><ui-input name="l"></ui-input></ui-field></ui-field-group><ui-field label="Alone" id="d"><ui-input name="x"></ui-input></ui-field>');
  await soon();
  const group = f.querySelector('ui-field-group'), bare = f.querySelector('#bare');
  const shows = (id) => { const field = f.querySelector(id), label = getComputedStyle(field.querySelector('[data-part="label"]')); return getComputedStyle(field).display === 'grid' ? 'inline' : label.position === 'absolute' ? 'hidden' : 'stacked'; };
  eq([shows('#a'), shows('#b'), shows('#c'), shows('#d')], ['inline', 'stacked', 'stacked', 'stacked'], 'first');
  const title = group.querySelector('[data-part="heading"]');
  eq([group.internals.role, group.internals.ariaLabel, bare.internals.ariaLabel, title.textContent, group.firstElementChild === title, bare.querySelector('[data-part="heading"]')], ['group', 'Sign in', null, 'Sign in', true, null], 'role, name and title');
  eq([px(group, 'borderTopWidth'), px(bare, 'borderTopWidth')], [1, 0], 'a rule only with a heading');
  const kicker = getComputedStyle(title);
  eq([kicker.textTransform, kicker.fontSize, kicker.fontWeight, kicker.color === color('var(--color-muted)')], ['uppercase', '12px', '500', true], 'the title is a kicker: label size, capitals, muted');
  group.layout = 'hidden';
  await settled();
  eq([shows('#a'), shows('#b')], ['hidden', 'stacked'], 'the group changed');
  const a = f.querySelector('#a'), label = a.querySelector('[data-part="label"]'), inner = a.querySelector('ui-input');
  eq([label.getBoundingClientRect().width <= 1, inner.labels[0] === label, getComputedStyle(label).display !== 'none'], [true, true, true], 'hidden: the label is clipped, and still names the control');
  a.layout = 'inline';
  await settled();
  eq(shows('#a'), 'inline', 'its own layout wins');
  group.heading = ''; a.hidden = true;
  await settled();
  eq([getComputedStyle(title).display, px(group, 'borderTopWidth'), getComputedStyle(a).display], ['none', 0, 'none'], 'a cleared heading and a hidden field take no room');
});

await test('ui-button: the element is the button; it submits and resets its form, and a disabled one is silent', async () => {
  const f = await form('<ui-input name="q" value="x"></ui-input><ui-button type="submit" variant="primary">Go</ui-button><ui-button type="reset">Clear</ui-button>');
  let submits = 0, by = null; f.addEventListener('submit', (e) => { e.preventDefault(); submits++; by = e.submitter; });
  const [go, clear] = f.querySelectorAll('ui-button'), q = f.querySelector('ui-input');
  const part = go.querySelector('button[data-part="submit"]');
  eq([go.internals.role, go.tabIndex, go.firstChild.textContent, part.type, part.hidden, getComputedStyle(part).display, clear.querySelector('button'), go.shadowRoot], ['button', 0, 'Go', 'submit', true, 'none', null, null], 'a button by role, with a hidden native submit part only while it submits');
  go.click();
  q.value = 'changed';
  clear.click();
  eq([submits, by === part, q.value], [1, true, 'x'], 'submit and reset');
  key(go, 'Enter'); key(go, ' ');
  eq(submits, 3, 'Enter and Space activate');
  let heard = 0; go.addEventListener('click', () => heard++);
  go.disabled = true;
  await settled();
  go.click(); key(go, 'Enter');
  eq([submits, heard, go.tabIndex, go.internals.ariaDisabled, part.disabled], [3, 0, -1, 'true', true], 'disabled');
});

await test('ui-button: a public button name set on an ancestor, on the tag or inline reaches its own state only', async () => {
  const gold = color('gold'), accent = color('var(--color-accent)'), tint = color('var(--color-tint)');
  const bg = (el) => getComputedStyle(el).backgroundColor;
  const row = '<ui-button id="d">Plain</ui-button><ui-button id="p" variant="primary">Main</ui-button><ui-button id="q" aria-pressed="true">Held</ui-button>';
  const read = (root) => ['d', 'p', 'q'].map((id) => bg(root.querySelector('#' + id)));
  let root = await mount(`<style>.toolbar { --button-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [gold, accent, tint], 'an ancestor sets the default button, and a primary or pressed one keeps its own colour');
  root = await mount(`<style>.toolbar { --button-primary-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [color('var(--color-bench)'), gold, tint], 'an ancestor sets the primary alone');
  await mount(`<style>ui-button { --button-bg: gold }</style><div>${row}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'a rule on the tag sets the default and leaves the others');
  await mount(`<div>${row.replace(/<ui-button /g, '<ui-button style="--button-bg: gold" ')}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'inline sets the default and leaves the others');
});

await test('ui-slider: the element is the slider; keys step, snap and clamp; the form submits, resets and is disabled by a fieldset', async () => {
  const f = await form('<fieldset><ui-slider id="a" name="size" min="10" max="22" value="14" aria-label="Font size"></ui-slider><ui-slider id="s" name="snap" min="0" max="10" step="3" value="4" aria-label="Snap"></ui-slider></fieldset>');
  const a = f.querySelector('#a'), s = f.querySelector('#s'), fieldset = f.querySelector('fieldset');
  const track = a.querySelector(':scope > [data-part="track"]'), thumb = a.querySelector(':scope > [data-part="thumb"]');
  const aria = () => [a.internals.ariaValueNow, a.internals.ariaValueMin, a.internals.ariaValueMax];
  eq([data(f), a.internals.role, aria(), a.tabIndex, a.children.length, [track, thumb].map((p) => p.getAttribute('aria-hidden')), a.style.getPropertyValue('--pn'), a.getBoundingClientRect().height], [{ size: '14', snap: '3' }, 'slider', ['14', '10', '22'], 0, 2, ['true', 'true'], String(4 / 12), 30], 'first: the element is the slider, snapped to its step');
  const log = [], keydowns = [];
  for (const type of ['input', 'change']) a.addEventListener(type, (e) => log.push([type, e.target === a, a.value]));
  stage.addEventListener('keydown', (e) => keydowns.push([e.key, e.defaultPrevented]));
  const press = async (...keys) => { log.length = 0; await drive(keys.map((press) => ({ press }))); await settled(); return log.map((l) => l.join(':')); };
  a.focus();
  eq(document.activeElement === a, true, 'the element takes focus');
  eq(await press('ArrowRight', 'ArrowUp'), ['input:true:15', 'change:true:15', 'input:true:16', 'change:true:16'], 'Right and Up one step more, input then change');
  eq(await press('ArrowLeft', 'ArrowDown'), ['input:true:15', 'change:true:15', 'input:true:14', 'change:true:14'], 'Left and Down one step less');
  eq([data(f).size, aria()[0], a.style.getPropertyValue('--pn'), a.getAttribute('value')], ['14', '14', String(4 / 12), '14'], 'the form, aria and the track follow; the value attribute does not');
  eq(await press('PageUp'), ['input:true:22', 'change:true:22'], 'Page Up is ten steps, held at the max');
  eq(await press('PageDown'), ['input:true:12', 'change:true:12'], 'Page Down is ten steps');
  eq(await press('Home'), ['input:true:10', 'change:true:10'], 'Home is the min');
  eq(await press('ArrowLeft', 'PageDown'), [], 'below the min nothing changes and nothing fires');
  eq(await press('End'), ['input:true:22', 'change:true:22'], 'End is the max');
  eq(await press('ArrowRight'), [], 'above the max nothing changes');
  eq(keydowns.filter((k) => !k[1]).length, 0, 'every one of these keys is kept from scrolling the page');
  keydowns.length = 0;
  await drive([{ press: 'a' }]);
  eq(keydowns, [['a', false]], 'a key the slider does not use is left alone');
  // snapping and clamping on a script write
  const write = (v) => { s.value = v; return s.value; };
  eq([write('5'), write('10'), write('99'), write('-5'), write('abc'), write('2')], ['6', '9', '9', '0', '6', '3'], 'snapped to a step from the min, held inside the range, junk is the middle');
  s.step = 0.1; s.min = 0; s.max = 1; s.value = '0.3';
  eq([s.value, data(f).snap], ['0.3', '0.3'], 'a fractional step keeps its digits');
  s.setAttribute('value', '7');
  eq([s.value, s.getAttribute('value')], ['0.3', '7'], 'a written value outranks the value attribute');
  // reset and fieldset disabled: the opposite state first
  s.step = 3; s.min = 0; s.max = 10; s.value = '9';
  a.value = '20';
  await soon();
  eq([data(f), a.matches(':state(disabled)'), a.tabIndex], [{ size: '20', snap: '9' }, false, 0], 'written, enabled, submitted');
  f.reset();
  await soon();
  eq([data(f), a.value, s.value], [{ size: '14', snap: '6' }, '14', '6'], 'reset returns each to its value attribute');
  fieldset.disabled = true;
  await soon();
  eq([data(f), a.matches(':state(disabled)'), a.tabIndex, a.internals.ariaDisabled], [{}, true, -1, 'true'], 'a disabled fieldset');
  log.length = 0;
  a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  eq([a.value, log.length], ['14', 0], 'a disabled slider ignores a key');
  fieldset.disabled = false;
  await soon();
  eq([data(f), a.tabIndex], [{ size: '14', snap: '6' }, 0], 'enabled again');
});

await test('ui-slider: a drag moves the thumb to the pointer and fires input while moving, change once on release', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Drag"></ui-slider></div>');
  const a = row.querySelector('#a'), thumb = a.querySelector('[data-part="thumb"]');
  a.scrollIntoView();
  await settled();
  const log = [];
  for (const type of ['input', 'change']) a.addEventListener(type, () => log.push(type + ':' + a.value));
  const box = a.getBoundingClientRect(), tw = thumb.getBoundingClientRect().width, y = Math.round(box.top + box.height / 2);
  const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left - tw / 2) / (box.width - tw))) * 100);
  const centre = () => { const t = thumb.getBoundingClientRect(); return t.left + t.width / 2; };
  const x1 = Math.round(box.left + 30), x2 = Math.round(box.left + 100), x3 = Math.round(box.left + 140);
  eq([a.value, tw, log], ['50', 10, []], 'first: the middle, a thumb 10 wide, nothing fired');
  await drive([{ move: [x1, y] }]);
  eq([a.value, log], ['50', []], 'a move with no press does nothing');
  await drive([{ down: [x1, y] }]);
  eq([a.value, log, document.activeElement === a, Math.abs(centre() - x1) <= box.width / 200 * 1], [String(at(x1)), ['input:' + at(x1)], true, true], 'a press jumps the thumb under the pointer, fires input, takes focus; change waits for release');
  await drive([{ move: [x2, y] }]);
  eq([a.value, log, Math.abs(centre() - x2) <= 1], [String(at(x2)), ['input:' + at(x1), 'input:' + at(x2)], true], 'a move while pressed drags it, input again');
  await drive([{ up: [x3, y] }]);
  eq([a.value, log], [String(at(x3)), ['input:' + at(x1), 'input:' + at(x2), 'input:' + at(x3), 'change:' + at(x3)]], 'drive moves to the release point first, so the last input is there; then change fires once');
  await drive([{ move: [x1, y] }]);
  eq(a.value, String(at(x3)), 'a move after release does nothing');
  log.length = 0;
  await drive([{ down: [x3, y] }, { up: [x3, y] }]);
  eq([a.value, log], [String(at(x3)), []], 'a press on the thumb where it is changes nothing and fires nothing');
  await drive([{ down: [x2, y] }, { move: [Math.round(box.right + 40), y] }, { up: [Math.round(box.right + 40), y] }]);
  eq([a.value, log.at(-1)], ['100', 'change:100'], 'dragged past the end it is held at the max');
  await drive([{ down: [Math.round(box.left), y] }, { up: [Math.round(box.left), y] }]);
  eq(a.value, '0', 'a press on the very start is the min');
  a.disabled = true;
  await settled();
  log.length = 0;
  await drive([{ down: [x1, y] }, { move: [x2, y] }, { up: [x2, y] }]);
  eq([a.value, log], ['0', []], 'disabled: a press does nothing');
});

await test('geometry: ui-slider at 14px and 22px: the element, thumb and track sizes, the break around the thumb, and the thumb\'s centre on the value', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-slider id="a" aria-label="a"></ui-slider></div><div class="scope" style="font-size:22px;width:400px"><ui-slider id="b" aria-label="b"></ui-slider></div>');
  await settled();
  const r2 = (v) => Math.round(v * 100) / 100;
  const q = (sel) => stage.querySelector(sel);
  const dims = (el) => { const r = el.getBoundingClientRect(); return [r2(r.width), r2(r.height)]; };
  const part = (s, n) => s.querySelector(`:scope > [data-part="${n}"]`);
  const centreOf = (s) => { const t = part(s, 'thumb').getBoundingClientRect(), b = s.getBoundingClientRect(); return r2(t.left + t.width / 2 - b.left); };
  // the edge of the ink and the start of the rail, as the stylesheet resolves them against the track
  const breaks = (s) => {
    const probe = s.appendChild(document.createElement('i'));
    probe.style.cssText = 'position:absolute;left:0;top:0;height:1px';
    const read = (expr) => { probe.style.width = `calc(${expr})`; return r2(probe.getBoundingClientRect().width); };
    const out = [read('var(--at) - var(--tw)'), read('var(--at) + var(--tw)')];
    probe.remove();
    return out;
  };
  const a = q('#a'), b = q('#b');
  eq([dims(a)[1], dims(part(a, 'thumb')), dims(part(a, 'track'))[1]], [30, [10, 20], 6], '14px: 30 tall, thumb 10 by 20, track 6 thick');
  eq([dims(b)[1], dims(part(b, 'thumb')), dims(part(b, 'track'))[1]], [62, [26, 36], 14], '22px: 62 tall, thumb 26 by 36, track 14 thick');
  const place = (s, p) => { const t = part(s, 'thumb').getBoundingClientRect(), k = part(s, 'track').getBoundingClientRect(), e = s.getBoundingClientRect(); return [r2(t.top - e.top), r2(e.bottom - t.bottom), r2(k.top - e.top), r2(e.bottom - k.bottom)]; };
  eq([place(a), place(b)], [[5, 5, 12, 12], [13, 13, 24, 24]], 'thumb and track sit in the middle of the height');
  const wa = dims(a)[0], wb = dims(b)[0];
  eq([wa, wb], [168, 264], 'a slider is 12em wide');
  eq([centreOf(a), centreOf(b)], [wa / 2, wb / 2], 'unset, the thumb centre sits on the middle');
  eq([breaks(a), breaks(b)], [[wa / 2 - 10, wa / 2 + 10], [wb / 2 - 26, wb / 2 + 26]], 'the track breaks one thumb-width each side of the thumb centre');
  const paint = (s) => getComputedStyle(part(s, 'track')).backgroundImage;
  eq([paint(a), paint(b)].map((t, i) => [`calc(50% - ${[10, 26][i]}px)`, `calc(50% + ${[10, 26][i]}px)`].map((n) => t.split(n).length - 1)), [[2, 2], [2, 2]], 'the track is painted with the ink ending, and the rail starting, one thumb-width from the thumb centre (here the middle): ' + paint(a));
  a.value = '0'; b.value = '0';
  await settled();
  eq([centreOf(a), centreOf(b)], [5, 13], 'at the min the thumb is flush with the start');
  a.value = '100'; b.value = '100';
  await settled();
  eq([centreOf(a), centreOf(b)], [wa - 5, wb - 13], 'at the max it is flush with the end');
  a.value = '25'; b.min = 10; b.max = 22; b.value = '16';
  await settled();
  eq([centreOf(a), centreOf(b)], [r2(5 + 0.25 * (wa - 10)), r2(13 + 0.5 * (wb - 26))], 'the centre follows the value as a share of the range');
});

// A slider in a scope, with a log of its input and change events and the pixel for each share of its range.
const sliderRig = async (attrs = '') => {
  const row = await mount(`<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig" ${attrs}></ui-slider></div>`);
  const a = row.querySelector('#a'), thumb = a.querySelector('[data-part="thumb"]');
  a.scrollIntoView();
  await settled();
  const log = [];
  for (const type of ['input', 'change']) a.addEventListener(type, () => log.push(type + ':' + a.value));
  const box = a.getBoundingClientRect(), tw = thumb.getBoundingClientRect().width, y = Math.round(box.top + box.height / 2);
  const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left - tw / 2) / (box.width - tw))) * 100);
  return { a, log, box, y, at, x: (n) => Math.round(box.left + n) };
};

await test('ui-slider: a mouse press focuses the slider and draws no focus ring; a Tab onto it draws the ring', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><button id="b">before</button><ui-slider id="a" aria-label="Ring"></ui-slider></div>');
  const a = row.querySelector('#a'), b = row.querySelector('#b');
  a.scrollIntoView();
  await settled();
  const r = a.getBoundingClientRect();
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [false, false, 'none'], 'first: not focused, no ring');
  await drive([{ click: [Math.round(r.left + 40), Math.round(r.top + r.height / 2)] }]);
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [true, false, 'none'], 'a mouse press focuses it and draws no ring (a script focus() in the press handler would draw one)');
  b.focus();
  await drive([{ press: 'Tab' }]);
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [true, true, 'solid'], 'a Tab onto it draws the ring');
});

await test('ui-slider: text that is not a plain decimal number reads as the middle; a value between two steps rounds up, without float noise', async () => {
  const { a } = await sliderRig();
  const write = (v) => { a.value = v; return a.value; };
  eq([write('12'), write('.5'), write('-5')], ['12', '1', '0'], 'first: plain decimal numbers are read');
  eq([write(' '), write('   '), write('0x10'), write('abc'), write(' 5'), write('5 '), write('1e999')], ['50', '50', '50', '50', '50', '50', '50'], 'spaces, hex, words and padded numbers are not numbers: the middle');
  a.value = '';
  a.setAttribute('value', ' ');
  eq(a.value, '50', 'a value attribute of spaces is the middle');
  a.setAttribute('value', '0x10');
  eq(a.value, '50', 'a hex value attribute is the middle');
  a.setAttribute('value', '30');
  eq(a.value, '30', 'a plain value attribute is read');
  eq(write('7'), '7', 'first: a written number wins over the attribute');
  eq([write('abc'), write(' 7 '), write('0x10')], ['50', '50', '50'], 'written text that is not a number is the middle, not the attribute (30)');
  eq(write(''), '30', 'and writing nothing returns to the attribute');
  a.removeAttribute('value');
  eq([a.value, write('abc')], ['50', '50'], 'no attribute: the middle');
  a.setAttribute('value', '30');
  a.min = 1; a.max = 2; a.step = 0.1;
  eq([write('1.15'), write('1.14'), write('1.25')], ['1.2', '1.1', '1.3'], 'a value exactly between two steps rounds up, as a native range does');
  a.min = 0; a.max = 10; a.step = 1;
  eq([write('2.5'), write('2.4')], ['3', '2'], 'and a plain one');
});

await test('ui-slider: stepping 0 to 1 by a tenth with keys reads 0.1 to 1, with no float noise', async () => {
  const { a } = await sliderRig('min="0" max="1" step="0.1" value="0"');
  const seen = [];
  for (let i = 0; i < 10; i++) { key(a, 'ArrowRight'); seen.push(a.value); }
  eq(seen, ['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1'], 'each step');
});

await test('ui-slider: a slider disabled during a drag stops following and fires nothing more', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq(log, ['input:' + at(x(30))], 'first: enabled, the press fired input');
  await drive([{ move: [x(60), y] }]);
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'enabled, a move follows');
  a.disabled = true;
  await settled();
  await drive([{ move: [x(100), y] }, { move: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'disabled mid-drag: moves are not followed');
  await drive([{ up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'and the release fires no change');
});

await test('ui-slider: a drag ends the moment the slider is disabled, even if it is enabled again before the next pointer event', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'first: the press and a move fired input');
  a.disabled = true;
  a.disabled = false;
  await settled();
  await drive([{ move: [x(100), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'the drag ended at the disable: the move and the release fire nothing and change nothing');
  // A new press works, and its `heard` starts false: a cancel of a press that moved nothing fires no input.
  await drive([{ down: [x(60), y] }]);
  a.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, isPrimary: true, bubbles: true }));
  eq([a.value, log.length], [String(at(x(60))), 2], 'a press on the thumb where it is, then a cancel: nothing fires');
  await drive([{ up: [x(60), y] }]);
  await drive([{ down: [x(30), y] }, { up: [x(30), y] }]);
  eq([a.value, log.slice(2)], [String(at(x(30))), ['input:' + at(x(30)), 'change:' + at(x(30))]], 'a fresh press after re-enabling moves it and commits');
});

await test('ui-slider: a release after the slider was disabled mid-drag fires no change, even with no move between', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq(log, ['input:' + at(x(30))], 'first: the press fired input');
  a.disabled = true;
  await settled();
  // A synthetic pointerup, so that no pointermove comes first (a real release always moves to its point first).
  a.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
  eq(log, ['input:' + at(x(30))], 'no change');
});

await test('ui-slider: disabled mid-drag, a cancel, a move then a cancel, or a lost capture fires nothing and the dragged value stays', async () => {
  const synth = (a, type, init = {}) => a.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch', ...init }));
  {
    const { a, log, y, x, at } = await sliderRig();
    synth(a, 'pointerdown', { button: 0, buttons: 1, clientX: x(30), clientY: y });
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'cancel: first, the press fired input');
    a.disabled = true;
    await settled();
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled then cancel: nothing fires, the dragged value stays');
  }
  {
    const { a, log, y, x, at } = await sliderRig();
    await drive([{ down: [x(30), y] }]);
    a.disabled = true;
    await settled();
    await drive([{ move: [x(60), y] }]);
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled, a move, then a cancel: nothing fires, the same dragged value stays');
  }
  {
    const { a, log, y, x, at } = await sliderRig();
    synth(a, 'pointerdown', { button: 0, buttons: 1, clientX: x(30), clientY: y });
    a.disabled = true;
    await settled();
    synth(a, 'pointerup');
    synth(a, 'lostpointercapture');
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled, then a release, a lost capture and a cancel: nothing fires');
  }
});

await test('ui-slider: a cancel after a script wrote the value during a press that fired no input restores it and fires no input', async () => {
  const { a, log, y, x, at } = await sliderRig();
  a.value = String(at(x(30)));
  a.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch', button: 0, buttons: 1, clientX: x(30), clientY: y }));
  eq(log, [], 'first: the press fired no input');
  a.value = '5';
  a.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch' }));
  eq([log, a.value], [[], String(at(x(30)))], 'the value is back and no input fired, since the press told no listener');
});

await test('ui-slider: a key during a drag fires one change for it, and the release fires none for the same value', async () => {
  const { a, log, box, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq([log, document.activeElement === a], [['input:' + at(x(30))], true], 'first: pressed and focused');
  await drive([{ press: 'End' }]);
  eq(log, ['input:' + at(x(30)), 'input:100', 'change:100'], 'the key: input and change');
  await drive([{ up: [Math.round(box.right + 40), y] }]);
  eq([a.value, log], ['100', ['input:' + at(x(30)), 'input:100', 'change:100']], 'the release is at the end too: the value is the one committed, so no second change');
});

await test('ui-slider: the drag ends when the primary button is released, whatever other button is down', async () => {
  const { a, log, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(30), y] }]);
  // A real right button cannot be driven: these moves are synthetic, with the pointer id of the real press, which holds the capture.
  const fake = (at_, buttons) => a.dispatchEvent(new PointerEvent('pointermove', { pointerId: id, isPrimary: true, pointerType: 'mouse', buttons, clientX: at_, clientY: y, bubbles: true }));
  fake(x(60), 1);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'first: a move with the primary button down follows');
  fake(x(100), 2);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60)), 'change:' + at(x(60))]], 'a move with only the right button down ends the drag: change, and no following');
  await drive([{ move: [x(120), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 3], 'the real button is still down for those moves, and no further input or change fires');
});

await test('ui-slider: a cancelled pointer (a touch taken for a scroll) puts the value back, tells input listeners, and fires no change, for every pointer type', async () => {
  const { a, log, y, x, at } = await sliderRig();
  const send = (type, init) => a.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, clientY: y, ...init }));
  send('pointerdown', { pointerType: 'touch', button: 0, buttons: 1, clientX: x(30) });
  send('pointerup', { pointerType: 'touch', button: 0, clientX: x(30) });
  const moved = a.value, changes = log.filter((l) => l.startsWith('change')).length;
  eq([moved !== '50', changes], [true, 1], 'first: a normal press moves the value and a release fires change');
  for (const pointerType of ['touch', 'mouse', 'pen']) {
    log.length = 0;
    a.value = '50';
    send('pointerdown', { pointerType, button: 0, buttons: 1, clientX: x(30) });
    eq([a.value !== '50', log.some((l) => l.startsWith('change'))], [true, false], pointerType + ': the press moved it and change waits');
    send('pointercancel', { pointerType });
    const lastInput = () => log.filter((l) => l.startsWith('input')).pop();
    eq([a.value, log.some((l) => l.startsWith('change')), lastInput()], ['50', false, 'input:50'], pointerType + ': cancelled, the value is back, the last input heard carries it, and no change fired');
    const seen = log.length;
    send('pointerup', { pointerType });
    eq([log.length, log.some((l) => l.startsWith('change'))], [seen, false], pointerType + ': nothing more fires');
  }
  // A press that fired no input (the value was already there) and is cancelled fires nothing.
  log.length = 0;
  a.value = String(at(x(30)));
  send('pointerdown', { pointerType: 'touch', button: 0, buttons: 1, clientX: x(30) });
  send('pointercancel', { pointerType: 'touch' });
  eq([log, a.value], [[], String(at(x(30)))], 'a press that moved nothing, cancelled: no event');
});

await test('ui-slider: a drag whose capture is released by script commits change once; a release after it adds none', async () => {
  const { a, log, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(30), y] }]);
  await drive([{ move: [x(60), y] }]);
  await soon();
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'first: mid-drag, no change yet');
  a.releasePointerCapture(id);
  // The browser delivers a lost capture with the next pointer event, so a move follows.
  await drive([{ move: [x(100), y] }]);
  await soon();
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60)), 'change:' + at(x(60))], 'the lost capture ends the drag and commits');
  await drive([{ move: [x(120), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 3], 'later moves and the release do nothing');
  // A lost capture with nothing changed since the press commits nothing.
  log.length = 0;
  await drive([{ down: [x(60), y] }]);
  a.releasePointerCapture(id);
  await drive([{ move: [x(60), y] }]);
  await soon();
  await drive([{ up: [x(60), y] }]);
  eq(log, [], 'a press where the thumb is, then a lost capture: no event');
});

await test('ui-slider: a press, a hide and a release commit one change for the value that moved before', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(60), y] }]);
  a.hidden = true;
  await settled();
  await drive([{ up: [x(60), y] }]);
  a.hidden = false;
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(60)), 'change:' + at(x(60))]], 'hidden before the release: the release still commits the change');
});

await test('ui-slider: a slider hidden mid-drag keeps its value on the next move', async () => {
  const { a, log, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(60), y] }]);
  eq([a.value, a.getBoundingClientRect().width > 0], [String(at(x(60))), true], 'first: pressed, with a box');
  a.hidden = true;
  await settled();
  a.dispatchEvent(new PointerEvent('pointermove', { pointerId: id, isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: x(5), clientY: y, bubbles: true }));
  eq(a.value, String(at(x(60))), 'hidden: a move does not send it to the min');
  a.hidden = false;
});

await test('ui-slider: the value keeps every digit min and step carry: a big min with a small step, and a range to 1e13', async () => {
  const { a } = await sliderRig('min="1000000" max="2000000" step="0.000001" value="1234567.123456"');
  eq(a.value, '1234567.123456', 'a native range keeps six places here');
  a.value = '1234567.5';
  eq(a.value, '1234567.5', 'and a plain one');
  const big = await sliderRig('min="0" max="10000000000000" step="1" value="1234567890123"');
  eq(big.a.value, '1234567890123', '13 digits');
  const small = await sliderRig('min="0" max="1" step="0.1" value="0.3"');
  eq(small.a.value, '0.3', 'and no float noise by a tenth');
});

await test('ui-slider: aria-valuemin and aria-valuemax follow a later change of min and max; min above max holds at min', async () => {
  const { a } = await sliderRig('min="0" max="10" value="5"');
  const aria = () => [a.internals.ariaValueNow, a.internals.ariaValueMin, a.internals.ariaValueMax, a.style.getPropertyValue('--pn')];
  eq(aria(), ['5', '0', '10', '0.5'], 'first');
  a.min = 2; a.max = 20;
  await settled();
  eq(aria(), ['5', '2', '20', String(3 / 18)], 'min and max written later');
  a.min = 8; a.max = 3;
  await settled();
  eq([a.value, aria()], ['8', ['8', '8', '8', '0']], 'min above max: the max is held at the min');
  a.value = '1';
  eq(a.value, '8', 'a write is held at the min');
});

await test('ui-slider: snapping counts from a non-zero min, a step of 0 or less reads as 1, and a max off a step is not reached', async () => {
  const { a } = await sliderRig('min="1" max="10" step="3"');
  const write = (v) => { a.value = v; return a.value; };
  eq([write('4'), write('5'), write('6'), write('0'), write('2.5')], ['4', '4', '7', '1', '4'], 'steps from min 1 by 3 are 1, 4, 7, 10');
  a.min = 0; a.max = 100;
  a.step = 0;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a step of 0 reads as 1');
  a.step = -3;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a negative step reads as 1');
  a.step = NaN;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a step that is not a number reads as 1');
  a.step = 3; a.max = 10; a.value = '6';
  eq([write('10'), a.internals.ariaValueMax], ['9', '10'], 'a max off a step: the last step below it; aria says the max');
  a.max = 11;
  eq([write('11'), write('10.6')], ['9', '9'], 'a value that rounds up past the max goes back one step (11 is nearer 12 than 9)');
  a.max = 10;
  a.value = '6';
  key(a, 'End');
  eq(a.value, '9', 'End goes to the last step');
  const heard = [];
  a.addEventListener('change', () => heard.push(a.value));
  key(a, 'End'); key(a, 'ArrowRight');
  eq(heard, [], 'there is no further step above it');
});

await test('ui-slider: restore() takes the written value back, snapped; a null state does nothing', async () => {
  const { a } = await sliderRig('min="10" max="22" value="14"');
  eq(a.value, '14', 'first: the value attribute');
  a.restore('18');
  eq([a.value, a.formValue()], ['18', '18'], 'restored');
  a.restore(null);
  eq(a.value, '18', 'a null state does nothing');
  a.restore('99');
  eq(a.value, '22', 'a restored value is held in the range');
});

await test('geometry: ui-slider radii at 14px and 22px, and touch-action', async () => {
  const row = await mount('<div class="scope" style="font-size:14px"><ui-slider id="a" aria-label="a"></ui-slider></div><div class="scope" style="font-size:22px"><ui-slider id="b" aria-label="b"></ui-slider></div>');
  await settled();
  const part = (s, n) => s.querySelector(`:scope > [data-part="${n}"]`);
  const a = stage.querySelector('#a'), b = stage.querySelector('#b');
  eq([px(part(a, 'thumb'), 'borderTopLeftRadius'), px(part(b, 'thumb'), 'borderTopLeftRadius')], [5, 13], 'the thumb corner is one margin');
  eq([px(part(a, 'track'), 'borderTopLeftRadius'), px(part(b, 'track'), 'borderTopLeftRadius')], [3, 7], 'the track corner is half its thickness');
  eq([getComputedStyle(a).touchAction, getComputedStyle(b).touchAction], ['pan-y', 'pan-y'], 'a vertical swipe scrolls, a horizontal drag is the slider\'s');
});

await test('ui-number: the element is the form control and the text part its spinbutton; arrows step and clamp, a host can take a step over, and it validates', async () => {
  const f = await form('<ui-number id="n" min="0" max="4" step="0.5" unit="×F" name="slope" value="2" aria-label="Slope (×F)"></ui-number><ui-button type="submit">Go</ui-button>');
  await settled();
  const box = f.querySelector('ui-number'), part = box.querySelector(':scope > [data-part="text"]'), unit = box.querySelector('[data-part="unit"]');
  const aria = () => ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map((n) => part.getAttribute(n));
  eq([data(f), part.getAttribute('role'), aria(), part.getAttribute('inputmode'), part.textContent, box.getBoundingClientRect().height, box.internals.role], [{ slope: '2' }, 'spinbutton', ['2', '0', '4'], 'decimal', '2', 30, null], 'first: the spinbutton is the text part, with its range');
  eq([unit.textContent, unit.getAttribute('aria-hidden'), box.firstElementChild === unit, box.children[1] === part, box.children.length, box.querySelector('input, textarea, select'), box.shadowRoot], ['×F', 'true', true, true, 2, null, null], 'the unit is created at the start, the text part after it, and no native control');
  // Steps, from trusted keys. The keydown must be cancelled, or the browser would move the caret or scroll the page.
  const cancelled = [], inputs = [], changes = [];
  const onKey = (e) => { if (e.key.startsWith('Arrow')) cancelled.push(e.defaultPrevented); };
  document.addEventListener('keydown', onKey);
  const log = [];
  box.addEventListener('input', (e) => { inputs.push(e.target.value); log.push('input'); }); box.addEventListener('change', () => { changes.push(box.value); log.push('change'); });
  box.focus();
  eq([log, changes, inputs], [[], [], []], 'first: nothing fired before any key');
  await drive([{ press: 'ArrowUp' }, { press: 'Shift+ArrowUp' }, { press: 'Alt+ArrowDown' }]);
  await settled();
  eq([box.value, part.textContent, data(f), aria()[0], inputs], ['3.9', '3.9', { slope: '3.9' }, '3.9', ['2.5', '4', '3.9']], 'up 0.5, up ten steps to the max, down a fifth of a step');
  eq([cancelled, log, changes], [[true, true, true], ['input', 'change', 'input', 'change', 'input', 'change'], ['2.5', '4', '3.9']], 'each arrow key is cancelled; each step fires input then change, as a native number input does');
  document.removeEventListener('keydown', onKey);
  part.blur();
  await settled();
  eq(log.length, 6, 'blur after steps fires no change of its own');
  box.focus();
  let seen = null;
  box.addEventListener('step', (e) => { seen = e.detail; e.preventDefault(); }, { once: true });
  await drive([{ press: 'ArrowDown' }]);
  await settled();
  eq([seen, box.value, part.textContent, inputs.length, log.length], [{ direction: -1, value: 3.4 }, '3.9', '3.9', 3, 6], 'a cancelled step is not applied, and fires neither input nor change');
  // Not a number: the opposite state first (a valid empty box), then typed text.
  box.value = '';
  await settled();
  eq([box.validity.valid, f.checkValidity(), aria()[0]], [true, true, null], 'empty is valid and has no value now');
  box.select();
  await drive([{ type: 'abc' }]);
  await settled();
  eq([box.value, box.validity.badInput, box.validationMessage, f.checkValidity(), aria()[0]], ['abc', true, 'Please enter a number.', false, null], 'text that is not a number is badInput, and says no value now');
  box.value = '9';
  await settled();
  eq([box.validity.rangeOverflow, box.validity.badInput, box.validationMessage, aria()[0]], [true, false, 'Please enter 4 or less.', '9'], 'above the max');
  box.value = '-1';
  await settled();
  eq([box.validity.rangeUnderflow, box.validity.rangeOverflow, box.validationMessage], [true, false, 'Please enter 0 or more.'], 'below the min');
  box.value = '3';
  await settled();
  eq([box.validity.valid, f.checkValidity(), box.matches(':state(invalid)')], [true, true, false], 'back in range');
  // A reset returns to the value attribute, and the part, the aria value and the validity follow.
  box.value = '9'; f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), part.getAttribute('aria-invalid')], [true, 'true'], 'before the reset: invalid and shown');
  f.reset();
  await settled();
  eq([box.value, part.textContent, aria()[0], data(f), box.matches(':state(user-invalid)'), box.validity.valid], ['2', '2', '2', { slope: '2' }, false, true], 'reset');
  // Enter: change, then the form's default button submits; an invalid value does not submit.
  let submitted = 0;
  f.addEventListener('submit', (e) => { e.preventDefault(); submitted++; });
  changes.length = 0;
  box.value = '1'; box.focus();
  await drive([{ type: '.5' }, { press: 'Enter' }]);
  await settled();
  eq([box.value, changes, submitted], ['1.5', ['1.5'], 1], 'Enter commits and submits');
  box.select();
  await drive([{ type: 'x' }, { press: 'Enter' }]);
  await settled();
  eq([box.value, submitted, box.matches(':state(user-invalid)')], ['x', 1, true], 'an invalid value is not submitted');
});

await test('ui-number: a step is a commit (input then change, nothing more at blur), and Shift and Alt scale the step, both ways', async () => {
  const f = await form('<ui-number id="n" min="-100" max="100" step="1" aria-label="n"></ui-number><ui-number id="u" aria-label="u" value="5"></ui-number><ui-input aria-label="x"></ui-input>');
  await settled();
  const box = f.querySelector('#n'), part = box.querySelector(':scope > [data-part="text"]');
  const log = [];
  box.addEventListener('input', () => log.push('input:' + box.value)); box.addEventListener('change', () => log.push('change:' + box.value));
  box.focus();
  eq([log, box.value], [[], ''], 'first: quiet, empty');
  await drive([{ press: 'ArrowUp' }, { press: 'ArrowUp' }]);
  part.blur();
  await settled();
  eq(log, ['input:1', 'change:1', 'input:2', 'change:2'], 'two ArrowUp then blur: input, change, input, change, and nothing at blur');
  // Typed edit, then a step, then blur: the step's change commits the typed edit; blur adds none.
  log.length = 0;
  box.value = ''; log.length = 0;
  box.focus();
  await drive([{ type: '1' }]);
  eq(log, ['input:1'], 'a typed digit fires input only');
  await drive([{ press: 'ArrowUp' }]);
  part.blur();
  await settled();
  eq([log, box.value], [['input:1', 'input:2', 'change:2'], '2'], 'type 1, ArrowUp, blur: the typed edit is committed with the step, once');
  // A typed edit alone commits at blur.
  log.length = 0; box.value = '0'; box.focus();
  await drive([{ type: '7' }]);
  part.blur();
  await settled();
  eq(log, ['input:07', 'change:07'], 'a typed edit alone commits at blur');
  // stepBy on a box nobody focused.
  const quiet = f.querySelector('#u'), qlog = [];
  quiet.addEventListener('input', () => qlog.push('input')); quiet.addEventListener('change', () => qlog.push('change'));
  eq([document.activeElement === quiet.querySelector('[data-part="text"]'), qlog], [false, []], 'first: unfocused and quiet');
  quiet.stepBy(1);
  await settled();
  eq([qlog, quiet.value], [['input', 'change'], '6'], 'stepBy() on an unfocused box: one input, one change');
  quiet.addEventListener('step', (e) => e.preventDefault(), { once: true });
  quiet.stepBy(1);
  eq([qlog, quiet.value], [['input', 'change'], '6'], 'a cancelled step fires neither');
  // Shift ×10 and Alt ×0.2, from 0, both directions: no nearby factor gives these.
  box.value = '0'; box.focus(); log.length = 0;
  await drive([{ press: 'Shift+ArrowUp' }]);
  eq(box.value, '10', 'Shift up is ten steps');
  await drive([{ press: 'Shift+ArrowDown' }, { press: 'Shift+ArrowDown' }]);
  eq(box.value, '-10', 'Shift down is ten steps');
  box.value = '0';
  await drive([{ press: 'Alt+ArrowUp' }]);
  eq(box.value, '0.2', 'Alt up is a fifth of a step');
  await drive([{ press: 'Alt+ArrowDown' }, { press: 'Alt+ArrowDown' }]);
  eq(box.value, '-0.2', 'Alt down is a fifth of a step');
});

await test('ui-number: a step that changes nothing fires no input and no change, and a typed edit before it still commits once, at blur, as a native number input does', async () => {
  const f = await form('<ui-number id="a" max="10" value="10" aria-label="a"></ui-number><ui-number id="b" max="5" aria-label="b"></ui-number>');
  await settled();
  const a = f.querySelector('#a'), b = f.querySelector('#b'), log = [], steps = [];
  for (const el of [a, b]) { el.addEventListener('input', () => log.push(`${el.id}:input:${el.value}`)); el.addEventListener('change', () => log.push(`${el.id}:change:${el.value}`)); el.addEventListener('step', (e) => steps.push(`${el.id}:${e.detail.value}`)); }
  // The opposite first: a step that does change the value fires both.
  a.focus();
  await drive([{ press: 'ArrowDown' }]);
  eq(log, ['a:input:9', 'a:change:9'], 'first: a step that changes the value fires input then change');
  await drive([{ press: 'ArrowUp' }]);
  log.length = 0; steps.length = 0;
  // A typed edit, then a step at the limit, then blur: the native sequence, once.
  log.length = 0; steps.length = 0;
  b.focus();
  await drive([{ type: '5' }]);
  eq(log, ['b:input:5'], 'a typed 5 fires input');
  await drive([{ press: 'ArrowUp' }]);
  textOf(b).blur();
  await settled();
  eq([log, b.value], [['b:input:5', 'b:change:5'], '5'], 'type 5 (max 5), ArrowUp, blur: input:5 change:5, as a native number input');
  log.length = 0; steps.length = 0;
  // At the limit: nothing, at the step or at blur. The step event is still offered, so a host can take it over.
  a.focus();
  await drive([{ press: 'ArrowUp' }]);
  textOf(a).blur();
  await settled();
  eq([log, steps, a.value], [[], ['a:10'], '10'], 'value 10, max 10: ArrowUp then blur fires no input and no change (the step event is still proposed)');
  // stepBy() at the limit is as quiet.
  log.length = 0;
  b.stepBy(1);
  eq(log, [], 'stepBy() at the limit fires nothing');
});

await test('ui-number: readonly does not step, text that is not a number steps from 0, a press on the unit or an icon focuses the text, aria-valuemin and aria-valuemax follow min and max', async () => {
  const root = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-number id="r" readonly value="5" aria-label="r"></ui-number><ui-number id="t" unit="x" aria-label="t" value="abc"></ui-number><ui-number id="i" aria-label="i"><ui-icon name="x"></ui-icon></ui-number><ui-number id="a" min="1" max="9" aria-label="a"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (id) => root.querySelector(id), textOf = (b) => b.querySelector(':scope > [data-part="text"]');
  const fired = []; root.addEventListener('input', () => fired.push('input')); root.addEventListener('change', () => fired.push('change'));
  q('#r').stepBy(1);
  q('#r').focus();
  await drive([{ press: 'ArrowUp' }]);
  eq([q('#r').value, fired], ['5', []], 'readonly: no step, no event');
  q('#t').stepBy(1);
  eq(q('#t').value, '1', 'text that is not a number steps from 0');
  q('#t').value = 'abc'; q('#t').stepBy(-1);
  eq(q('#t').value, '-1', 'and down from 0');
  // A press on the unit and on a leading icon.
  for (const [id, sel] of [['#t', '[data-part="unit"]'], ['#i', 'ui-icon']]) {
    document.activeElement?.blur();
    eq(q(id).contains(document.activeElement), false, `first: ${id} holds no focus`);
    const r = q(id).querySelector(sel).getBoundingClientRect();
    await drive([{ click: [r.left + r.width / 2, r.top + r.height / 2] }]);
    eq(document.activeElement === textOf(q(id)), true, `a press on ${sel} focuses the text`);
  }
  // aria range follows later changes.
  const a = q('#a'), part = textOf(a);
  eq([part.getAttribute('aria-valuemin'), part.getAttribute('aria-valuemax')], ['1', '9'], 'first: the range at load');
  a.min = 3; a.max = 7;
  await settled();
  eq([part.getAttribute('aria-valuemin'), part.getAttribute('aria-valuemax')], ['3', '7'], 'aria-valuemin and aria-valuemax follow a later change');
});

await test('ui-number: white space only is empty for required, the form gets the text trimmed, and the text part keeps the rules of the text base', async () => {
  const f = await form('<ui-number id="n" name="n" required aria-label="n"></ui-number><ui-number id="p" placeholder="Solve" aria-label="p"></ui-number>');
  await settled();
  const box = f.querySelector('#n'), part = box.querySelector(':scope > [data-part="text"]');
  eq([box.validity.valueMissing, data(f)], [true, { n: '' }], 'first: empty and required is valueMissing');
  box.value = '3';
  await settled();
  eq([box.validity.valid, data(f)], [true, { n: '3' }], 'a number is valid');
  box.value = '  ';
  await settled();
  eq([box.validity.valueMissing, box.validity.badInput, f.checkValidity(), data(f), part.textContent], [true, false, false, { n: '' }, '  '], 'white space only is missing, and submits nothing; the text is left as typed');
  box.value = ' 3 ';
  await settled();
  eq([box.validity.valid, data(f), box.value, part.textContent], [true, { n: '3' }, ' 3 ', ' 3 '], 'a padded number submits trimmed and the box is not rewritten');
  // The text base's rules reach the number's part, and the placeholder is drawn.
  const p = f.querySelector('#p'), pp = p.querySelector(':scope > [data-part="text"]');
  p.focus();
  const css = getComputedStyle(pp), before = getComputedStyle(pp, '::before');
  eq([css.whiteSpace, css.outlineStyle, css.flexGrow, css.overflow], ['pre', 'none', '1', 'hidden'], 'the part: white-space, no outline of its own, grows, clips');
  eq([p.matches(':state(empty)'), before.content !== 'none' && before.content !== 'normal', before.color === color('var(--color-muted)')], [true, true, true], 'an empty box draws its placeholder, muted');
  p.value = '4';
  await settled();
  eq(getComputedStyle(pp, '::before').content === 'none' || getComputedStyle(pp, '::before').content === 'normal', true, 'and not when there is a value');
});

await test('geometry: ui-number puts the unit 10 from the edge and an icon box 5, in a box 30 tall', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:200px"><ui-number id="u" unit="x" aria-label="a"></ui-number><ui-number id="i" aria-label="b"><ui-icon name="x"></ui-icon></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const left = (id, sel) => Math.round((row.querySelector(`#${id} ${sel}`).getBoundingClientRect().left - row.querySelector(`#${id}`).getBoundingClientRect().left) * 100) / 100;
  const icon = row.querySelector('#i ui-icon').getBoundingClientRect();
  eq([left('u', '[data-part="unit"]'), left('i', 'ui-icon'), icon.width, row.querySelector('#i').getBoundingClientRect().height, row.querySelector('#u').getBoundingClientRect().height], [10, 5, 20, 30, 30], 'a unit sits two margins from the edge; an icon box sits one');
});

await test('ui-join, nested controls and a toggle button', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-button id="b" aria-pressed="true">Invite</ui-button></ui-join><ui-textarea id="t" value="hi" aria-label="t"></ui-textarea><ui-button id="plain">Plain</ui-button></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const a = el.querySelector('#a'), b = el.querySelector('#b'), n = el.querySelector('#n'), t = el.querySelector('#t');
  const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect();
  eq([px(a, 'borderTopLeftRadius'), px(a, 'borderTopRightRadius'), px(b, 'borderTopLeftRadius'), px(b, 'borderTopRightRadius'), Math.round((ar.right - br.left) * 100) / 100], [8, 0, 0, 8, 1], 'joined: outer corners only, overlapping by the border');
  eq([nr.height, nr.top - ar.top, ar.bottom - nr.bottom, ar.right - nr.right].map((v) => Math.round(v * 100) / 100), [20, 5, 5, 5], 'a nested button is the slot, one margin from top, bottom and side');
  eq([getComputedStyle(b).backgroundColor === color('var(--color-tint)'), getComputedStyle(el.querySelector('#plain')).backgroundColor === color('var(--color-bench)')], [true, true], 'aria-pressed on the element paints it');
  eq([t.value, t.getBoundingClientRect().height, px(t, 'borderTopLeftRadius')], ['hi', 60, 8], 'a textarea is two controls tall, with a control\'s corner');
});

// ---- geometry: the components land on the system's numbers ----
await test('geometry: at 14px a control is 30 tall with an 8px corner; text sits 10 from the edge, an icon box 5', async () => {
  const row = await mount('<div class="scope" style="font-size:14px"><ui-button id="t">Save</ui-button><ui-button id="i"><ui-icon name="plus"></ui-icon>New</ui-button><ui-button id="e">Next<ui-icon name="plus"></ui-icon></ui-button><ui-button id="o" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button><ui-input id="n" placeholder="x"><ui-icon name="user"></ui-icon></ui-input><ui-input id="p" placeholder="x"></ui-input><ui-checkbox id="c">c</ui-checkbox><ui-card id="k" heading="h">body</ui-card></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const edge = (host, inner) => Math.round((inner.getBoundingClientRect().left - host.getBoundingClientRect().left) * 100) / 100;
  const endEdge = (host, inner) => Math.round((host.getBoundingClientRect().right - inner.getBoundingClientRect().right) * 100) / 100;
  const textEdge = (host) => { const r = document.createRange(); r.selectNodeContents([...host.childNodes].filter((n) => n.nodeType === 3).at(-1)); return Math.round((r.getBoundingClientRect().left - host.getBoundingClientRect().left) * 100) / 100; };
  const q = (id) => row.querySelector(id);
  const t = q('#t'), i = q('#i'), e = q('#e'), o = q('#o'), n = q('#n'), p = q('#p'), c = q('#c'), k = q('#k');
  eq([t.getBoundingClientRect().height, px(t, 'borderTopLeftRadius'), textEdge(t)], [30, 8, 10], 'text button');
  eq([edge(i, i.querySelector('ui-icon')), i.querySelector('ui-icon').getBoundingClientRect().width, textEdge(i)], [5, 20, 30], 'icon button: M, S, then M + S + G');
  eq([textEdge(e), endEdge(e, e.querySelector('ui-icon'))], [10, 5], 'a trailing icon: text two margins from the start, the icon box one from the end');
  eq([o.getBoundingClientRect().width, edge(o, o.querySelector('ui-icon'))], [30, 5], 'an icon alone makes a square');
  eq([n.getBoundingClientRect().height, edge(n, n.querySelector('ui-icon')), edge(n, n.querySelector('[data-part="text"]'))], [30, 5, 30], 'input with a leading icon');
  const pt = p.querySelector('[data-part="text"]');
  eq([edge(p, pt) + px(pt, 'paddingLeft'), endEdge(p, pt) + px(pt, 'paddingRight')], [10, 10], 'input text sits two margins from each edge');
  const mark = c.querySelector('[data-part="mark"]');
  eq([mark.getBoundingClientRect().width, mark.getBoundingClientRect().width + 2 * px(mark, 'marginLeft'), c.getBoundingClientRect().height], [16, 20, 20], 'mark F + 2 in a slot box');
  eq([px(k, 'paddingTop') + px(k, 'borderTopWidth'), px(k, 'borderTopLeftRadius'), k.firstElementChild.getAttribute('data-part')], [20, 13, 'heading'], 'card: padding S, radius r + M');
  eq([...row.querySelectorAll('*')].filter((el) => el.shadowRoot).length, 0, 'nothing has a shadow root');
  k.insertAdjacentHTML('beforeend', '<div data-part="actions" hidden><ui-button>x</ui-button></div>');
  k.heading = ''; t.hidden = true; t.style.display = ''; n.hidden = true;
  await settled();
  const page = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'ui-input { display: flex; }' }));
  eq([getComputedStyle(k.querySelector('[data-part="heading"]')).display, getComputedStyle(k.querySelector('[data-part="actions"]')).display, getComputedStyle(t).display, getComputedStyle(n).display], ['none', 'none', 'none', 'none'], 'hidden always hides: a cleared heading, an author\'s part, a component, and one a page rule gives a display');
  page.remove();
});

await test('geometry: ui-select at 14px and 22px: a control\'s box, text two margins in, a chevron one margin from the end, and the whole box opens the list', async () => {
  const opts = '<div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div>';
  const row = await mount(`<div class="scope" style="font-size:14px;width:400px"><ui-input id="n"></ui-input><ui-select id="s" aria-label="s">${opts}</ui-select><ui-select id="w" aria-label="w"><ui-icon name="house"></ui-icon>${opts}</ui-select><ui-field-group layout="inline"><ui-field label="One" id="a"><ui-select name="a">${opts}</ui-select></ui-field><ui-field label="Two" id="b"><ui-input name="b"></ui-input></ui-field></ui-field-group></div><div class="scope" style="font-size:22px;width:400px"><ui-select id="big" aria-label="big">${opts}</ui-select></div>`);
  stage.scrollIntoView();
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const r2 = (v) => Math.round(v * 100) / 100;
  const rect = (el) => el.getBoundingClientRect();
  const val = (box) => box.querySelector(':scope > [data-part="value"]');
  const startOf = (box) => r2(rect(val(box)).left - rect(box).left + px(val(box), 'paddingLeft'));
  const endOf = (box) => r2(rect(box).right - rect(val(box)).right + px(val(box), 'paddingRight'));
  const fromEnd = (box, el) => r2(rect(box).right - rect(el).right);
  const q = (sel) => stage.querySelector(sel);
  const n = q('#n'), s = q('#s'), w = q('#w'), big = q('#big');
  eq([rect(s).height, px(s, 'borderTopLeftRadius') === px(n, 'borderTopLeftRadius'), px(s, 'borderTopLeftRadius')], [30, true, 8], '14px: a control tall, with a control\'s corner');
  eq([startOf(s), endOf(s)], [10, 30], 'text two margins from the start; it stops M + S + G from the end');
  eq([r2(rect(val(s)).left - rect(s).left), r2(rect(s).right - rect(val(s)).right)], [1, 1], 'the value part is the box inset by the border');
  const chevron = s.querySelector('[data-part="chevron"]');
  eq([rect(chevron).width, fromEnd(s, chevron), rect(chevron.querySelector('svg')).width, getComputedStyle(chevron).pointerEvents], [20, 5, 17, 'none'], 'the chevron: a slot box one margin from the end, an md glyph');
  const icon = w.querySelector('ui-icon');
  eq([r2(rect(icon).left - rect(w).left), rect(icon).width, startOf(w)], [5, 20, 30], 'with an icon: the box one margin in, text at M + S + G');
  const a = q('#a ui-select'), b = q('#b ui-input');
  eq([rect(a).left === rect(b).left, rect(a).width === rect(b).width, rect(a).height === rect(b).height], [true, true, true], 'in an inline group a select and an input line up');
  const bigChevron = big.querySelector('[data-part="chevron"]');
  eq([rect(big).height, startOf(big), rect(bigChevron).width, fromEnd(big, bigChevron), rect(bigChevron.querySelector('svg')).width], [62, 26, 36, 13, 29], '22px');
  // A trusted press on the chevron, then on the icon, then on the text opens the list; a press on the open box closes it.
  const list = listOf(s), wlist = listOf(w);
  s.scrollIntoView(); await settled();
  eq([list.matches(':popover-open'), wlist.matches(':popover-open')], [false, false], 'closed first');
  await drive([{ click: mid(chevron) }]);
  await settled();
  eq(list.matches(':popover-open'), true, 'a press on the chevron opens the list');
  await drive([{ click: mid(chevron) }]);
  await settled();
  eq(list.matches(':popover-open'), false, 'and a press on the chevron again closes it');
  w.scrollIntoView(); await settled();
  await drive([{ click: mid(icon) }]);
  await settled();
  eq([wlist.matches(':popover-open'), document.activeElement === w], [true, true], 'a press on the icon opens the list and focuses the box');
  await press('Escape');
  await drive([{ click: mid(val(w)) }]);
  await settled();
  eq(wlist.matches(':popover-open'), true, 'a press on the text opens it');
  await press('Escape');
});

await test('geometry: a scope rescales everything from its font size, and a tier sets text and space', async () => {
  const el = await mount('<div><div class="scope" style="font-size:18px"><ui-button id="b">Save</ui-button></div><ui-tier tier="brand"><ui-button id="t">Save</ui-button><ui-card id="k">x</ui-card><t-tier></t-tier></ui-tier></div>');
  class TTier extends UIElement { connected() { this.tier = this.consume(TierContext); } render() { return html`${this.tier}`; } }
  define('t-tier', TTier);
  await settled();
  eq([el.querySelector('#b').getBoundingClientRect().height, getComputedStyle(el.querySelector('ui-tier')).fontSize, el.querySelector('#t').getBoundingClientRect().height, px(el.querySelector('#k'), 'paddingTop') + 1, el.querySelector('t-tier').textContent],
    [46, '18px', 46, 28, 'brand'], '4F - 26 at 18; brand is F + 4 with half the tier on card padding');
});

await test('ui-icon: an unregistered name is loaded once from the icon source, a registered one asks nothing, and a failed one draws nothing', async () => {
  const asked = [], pending = [], real = window.fetch;
  window.fetch = (url, ...rest) => { asked.push(String(url).split('/').pop()); const p = real(url, ...rest); pending.push(p.then((r) => r.clone().text()).catch(() => {})); return p; };
  // Every response asked for so far has been read in full, and the loader has had its turn after that.
  const landed = async () => { await Promise.all(pending); await soon(); await soon(); };
  const until = async (fn) => { for (let i = 0; i < 200 && !fn(); i++) await new Promise((r) => setTimeout(r, 10)); };
  try {
    setIconSource(new URL('./icons/', import.meta.url).href);
    const el = await mount('<div><ui-icon name="fixture-bell" id="a"></ui-icon><ui-icon name="fixture-bell" id="b"></ui-icon><ui-icon name="plus" id="c"></ui-icon><ui-icon name="no-such-icon" id="d"><svg id="own"></svg></ui-icon><ui-icon name="../icons/fixture-bell" id="e"></ui-icon><ui-icon name="Fixture-Bell" id="f"></ui-icon></div>');
    const d = (id) => el.querySelector(`#${id} > svg[data-part="glyph"] > path`)?.getAttribute('d') ?? null;
    eq([d('a'), d('c') === icons.plus], [null, true], 'first: a registered icon is drawn at once, a loaded one not yet');
    await until(() => d('a') && d('b'));
    await landed();
    eq([d('a') === icons.bell, d('b') === icons.bell], [true, true], 'both icons draw the path of the file');
    eq([...asked].sort(), ['fixture-bell.svg', 'no-such-icon.svg'], 'one request per name, and none for a registered name or for a name that is not an icon name');
    eq([d('d'), !!el.querySelector('#d > #own'), d('e'), d('f')], [null, true, null, null], 'a failed load draws nothing and leaves the children alone');
    setIconSource((name) => new URL(`./icons/fixture-bell.svg?as=${name}`, import.meta.url).href);
    const other = await mount('<ui-icon name="by-function"></ui-icon>');
    await until(() => other.querySelector('path'));
    eq([other.querySelector('path')?.getAttribute('d') === icons.bell, asked.at(-1)], [true, 'fixture-bell.svg?as=by-function'], 'a source can be a function from a name to a URL');
    setIconSource(null);
    asked.length = 0;
    const off = await mount('<ui-icon name="never-asked"></ui-icon>');
    await landed();
    eq([asked.length, off.children.length], [0, 0], 'with no source nothing is asked for');
  } finally { window.fetch = real; setIconSource(null); }
});


// ---- popup: place and anchored (shared.js). A popover with test CSS; the kit's source holds no length. ----
document.head.append(Object.assign(document.createElement('style'), { textContent: `
  .pp-a { position: fixed; top: 50px; left: 40px; width: 120px; height: 30px; margin: 0; padding: 0; border: 0; }
  .pp-p { position: fixed; inset: auto; inset-inline-start: var(--popup-x); top: var(--popup-y); margin: 0; margin-block-start: 7px; padding: 0; border: 0;
    width: max-content; min-width: var(--popup-width); max-height: min(var(--pp-cap, 100px), var(--popup-space)); overflow: auto; }
  .pp-p > div { height: var(--pp-content, 160px); width: var(--pp-wide, 50px); }
  .pp-s { position: fixed; top: 20px; left: 20px; width: 300px; height: 200px; overflow: auto; }
  .pp-s > div { height: 1000px; position: relative; }
  .pp-s .pp-a { position: absolute; top: 50px; left: 40px; }` }));
const popupBox = async (markup = '') => {
  const el = await mount(`<div>${markup}<button class="pp-a">Anchor</button><div class="pp-p" popover="manual"><div></div></div></div>`);
  const a = el.querySelector('.pp-a'), p = el.querySelector('.pp-p');
  p.showPopover();
  return { el, a, p, place: () => place(p, a), view: document.documentElement, rect: () => p.getBoundingClientRect() };
};

await test('popup: under its anchor, above it at the bottom of the viewport, the gap its margin gives, space capped by the viewport', async () => {
  const { el, a, p, place: put, view, rect } = await popupBox();
  eq([p.hasAttribute('data-side'), p.style.getPropertyValue('--popup-x')], [false, ''], 'nothing before place');
  put();
  const ab = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().left, rect().height, rect().width], ['below', ab.bottom + 7, ab.left, 100, ab.width], 'below: the gap is the margin, the cap is max-height, the width is the anchor\'s');
  eq([p.style.getPropertyValue('--popup-width'), p.style.getPropertyValue('--popup-space')], [ab.width + 'px', view.clientHeight - ab.bottom - 7 + 'px'], 'width and space written');
  p.style.setProperty('--pp-wide', '200px'); put();
  eq(rect().width, 200, 'wider than the anchor: the width is the anchor\'s at least');
  // The flip: the same popup, the anchor low in the viewport.
  a.style.top = (view.clientHeight - 40) + 'px'; put();
  const low = a.getBoundingClientRect();
  eq([p.dataset.side, rect().bottom, rect().height, p.style.getPropertyValue('--popup-space')], ['above', low.top - 7, 100, low.top - 7 + 'px'], 'above: its bottom is the anchor\'s top less the margin');
  // Room on both sides, but the popup's own cap is larger than either: the space on the side it opens caps it.
  p.style.setProperty('--pp-cap', '5000px'); p.style.setProperty('--pp-content', '3000px');
  a.style.top = '50px'; put();
  const high = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().bottom, rect().height], ['below', high.bottom + 7, view.clientHeight, view.clientHeight - high.bottom - 7], 'tall popup below: capped by the viewport');
  a.style.top = Math.round(view.clientHeight * 0.75) + 'px'; put();
  const mid = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().bottom], ['above', 0, mid.top - 7], 'tall popup above when there is more room above, capped by that room');
  // x: the start edge, held inside the viewport.
  p.style.setProperty('--pp-cap', '100px'); p.style.setProperty('--pp-content', '160px'); p.style.setProperty('--pp-wide', '200px');
  a.style.top = '50px'; a.style.left = (view.clientWidth - 30) + 'px'; put();
  eq(rect().right, view.clientWidth, 'held inside the viewport at the end');
  a.style.left = '-30px'; put();
  eq(rect().left, 0, 'held inside the viewport at the start');
  a.style.left = '40px'; put();
  eq(rect().left, 40, 'inside: at the anchor\'s start edge');
  // Right-to-left text: the start edge is the right edge.
  el.setAttribute('dir', 'rtl');
  a.style.left = 'auto'; a.style.right = '40px'; put();
  eq([rect().right, rect().width], [a.getBoundingClientRect().right, 200], 'right-to-left: the popup ends where the anchor ends');
});

await test('popup: follows scroll and resize; a trusted press outside closes it, one on the anchor or the popup does not', async () => {
  const { el, p, rect } = await popupBox();
  // A scrolled container holds the anchor; the popup is in the top layer and still follows.
  const box = el.appendChild(document.createElement('div'));
  box.className = 'pp-s';
  box.innerHTML = '<div><button class="pp-a">In a container</button></div>';
  const inner = box.querySelector('.pp-a');
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const gap = () => rect().top - inner.getBoundingClientRect().bottom;
  let closed = 0;
  place(p, inner);
  const stop = anchored(p, { anchor: inner, close: () => closed++ });
  eq([box.scrollTop, gap()], [0, 7], 'placed under the container\'s anchor');
  const before = rect().top;
  box.scrollTop = 30;
  await frames();
  eq([box.scrollTop, before - rect().top, gap()], [30, 30, 7], 'a scroll in the container moves the popup with the anchor');
  // Resize: the anchor moves, the window says so.
  const x = rect().left;
  inner.parentElement.style.marginLeft = '25px';
  await frames();
  eq(rect().left, x, 'the anchor moved, no event yet: the popup stays');
  window.dispatchEvent(new Event('resize'));
  eq(rect().left, x + 25, 'a resize places it again');
  // Trusted presses.
  const centre = (r) => [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
  await drive([{ click: centre(inner.getBoundingClientRect()) }]);
  eq(closed, 0, 'a press on the anchor does not close');
  await drive([{ click: centre(rect()) }]);
  eq(closed, 0, 'a press on the popup does not close');
  await drive([{ click: [3, 3] }]);
  eq(closed, 1, 'a press outside closes');
  // Stopped: nothing listens any more.
  stop();
  const top = rect().top;
  box.scrollTop = 0;
  await frames();
  window.dispatchEvent(new Event('resize'));
  eq(rect().top, top, 'stopped: a scroll and a resize no longer move the popup');
  await drive([{ click: [3, 3] }]);
  eq(closed, 1, 'stopped: an outside press no longer closes');
});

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

// ---- UITextElement: the single-line text base. No component uses it yet, so a test element grows from it. ----
class TText extends UITextElement { static parts = { text: { tag: 'span', at: 'end', attrs: { role: 'textbox' } } }; }
define('t-text', TText);
document.head.append(Object.assign(document.createElement('style'), { textContent: 't-text { display: inline-block; min-width: 100px; } t-text > [data-part="text"] { display: inline-block; min-width: 80px; white-space: pre; } t-text:state(empty) > [data-part="text"]::before { content: attr(data-placeholder); }' }));
const textPart = (el) => el.querySelector(':scope > [data-part="text"]');
const submitsOf = (form) => { const log = []; form.addEventListener('submit', (e) => { e.preventDefault(); log.push([e.submitter?.localName ?? null, new FormData(form).get('n')]); }); return log; };

await test('UITextElement: typing edits the value the form submits; input and change come from the element, and the value attribute does not follow', async () => {
  const form = await mount('<form><t-text id="a" name="n" value="x"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  const seen = [];
  for (const type of ['input', 'change', 'beforeinput']) stage.addEventListener(type, (e) => seen.push([e.type, e.target.localName, e.target.value ?? null, e.isTrusted]));
  eq([part.getAttribute('role'), part.getAttribute('contenteditable'), part.textContent, el.value, el.defaultValue, new FormData(form).get('n'), el.matches(':state(empty)')], ['textbox', 'plaintext-only', 'x', 'x', 'x', 'x', false], 'the attribute is the first value');
  eq(document.activeElement === part, false, 'not focused yet');
  el.focus();
  eq(document.activeElement === part, true, 'focus() focuses the part');
  await drive([{ type: 'yz' }]);
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n'), el.getAttribute('value'), el.defaultValue], ['xyz', 'xyz', 'xyz', 'x', 'x'], 'the caret was at the end; the form submits the typed value; the attribute stayed');
  eq(seen.filter((e) => e[0] === 'input'), [['input', 't-text', 'xy', false], ['input', 't-text', 'xyz', false]], 'input comes from the element (a new event, not the part\'s), with the value already in it; none comes from the part');
  eq(seen.filter((e) => e[0] === 'beforeinput').map((e) => [e[1], e[3]]), [['span', true], ['span', true]], 'beforeinput bubbles from the part');
  eq(seen.filter((e) => e[0] === 'change').length, 0, 'no change while typing');
  part.blur();
  eq(seen.filter((e) => e[0] === 'change'), [['change', 't-text', 'xyz', false]], 'change comes from the element on blur');
  part.focus(); part.blur();
  eq(seen.filter((e) => e[0] === 'change').length, 1, 'no second change: the value is the same');
  const before = seen.length;
  el.value = 'q';
  await settled();
  eq([part.textContent, new FormData(form).get('n'), seen.length, el.getAttribute('value')], ['q', 'q', before, 'x'], 'a script write shows in the part and the form, fires no event, and leaves the attribute');
  el.defaultValue = 'w';
  eq([el.getAttribute('value'), el.value], ['w', 'q'], 'the default is the attribute; a written value no longer follows it');
  el.select();
  await drive([{ type: 'k' }]);
  eq([el.value, part.textContent], ['k', 'k'], 'select() selects all, and typing replaces it');
});

await test('UITextElement: one line: Enter submits through the default button, a line break never enters, paste is plain text on one line, maxlength holds', async () => {
  // Two fields and no button: Enter must not submit. Put this state first, so a later submit is the button's.
  const none = await mount('<form><t-text id="a" name="n"></t-text><t-text id="b" name="m"></t-text></form>');
  const noneLog = submitsOf(none);
  none.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await settled();
  eq([noneLog.length, none.querySelector('#a').value, textPart(none.querySelector('#a')).querySelector('br')], [0, 'ab', null], 'two text fields and no button: Enter does not submit, and no line break enters');
  const one = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const oneLog = submitsOf(one);
  one.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  eq([oneLog, one.querySelector('#a').value], [[[null, 'ab']], 'ab'], 'one text field and no button: Enter submits the form');

  const form = await mount('<form><t-text id="a" name="n" maxlength="5"></t-text><t-text id="b" name="m"></t-text><ui-button type="submit">Go</ui-button></form>');
  const log = submitsOf(form);
  const a = form.querySelector('#a'), b = form.querySelector('#b');
  const events = [];
  for (const type of ['input', 'change', 'click']) form.addEventListener(type, (e) => events.push(e.type + ':' + e.target.localName), true);
  a.focus();
  await drive([{ type: 'abc' }, { press: 'Enter' }]);
  await settled();
  events.splice(0, events.length, ...events.filter((e) => !e.endsWith(':span')));
  eq(events, ['input:t-text', 'input:t-text', 'input:t-text', 'change:t-text', 'click:button'], 'the change comes first, then the click on the default button');
  eq([log, a.value, textPart(a).querySelector('br'), textPart(a).childNodes.length], [[['button', 'abc']], 'abc', null, 1], 'the default button submitted; the value holds no line break');
  events.length = 0;
  await drive([{ press: 'Enter' }]);
  eq([events, log.length], [['click:button'], 2], 'Enter with no new change fires no change, and still submits');

  await drive([{ type: 'zzzz' }]);
  eq([a.value, textPart(a).textContent], ['abczz', 'abczz'], 'typing stops at maxlength');
  const paste = (el, text) => { const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (type) => (type === 'text/plain' ? text : '') } }); const taken = el.dispatchEvent(e); return !taken; };
  await drive([{ press: 'ControlOrMeta+A' }, { press: 'Backspace' }, { type: 'ab' }]);
  eq([paste(textPart(a), 'xyz123'), a.value], [true, 'abxyz'], 'paste is handled, and cut to what maxlength leaves');
  b.focus();
  eq([paste(textPart(b), 'one\r\ntwo\nthree'), b.value, textPart(b).querySelector('br'), textPart(b).textContent], [true, 'one two three', null, 'one two three'], 'paste is plain text on one line');
  await drive([{ press: 'ControlOrMeta+Z' }]);
  await settled();
  eq(b.value, '', 'one undo takes the paste back');
  // A keyboard that sends a line break without a Enter key (some phones): the same as Enter, and the break is refused.
  const logged = log.length, lineBreak = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak' });
  textPart(b).dispatchEvent(lineBreak);
  await settled();
  eq([lineBreak.defaultPrevented, log.length - logged], [true, 1], 'a bare line-break input is refused and submits');
});

await test('UITextElement: validity, reset to the value attribute, restore, fieldset disabled and readonly', async () => {
  const form = await mount('<form><t-text id="a" name="n" required minlength="3" maxlength="5" value="init"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  // Valid and untouched first, so each later state is one this test made.
  eq([el.validity.valid, el.matches(':state(invalid)'), el.matches(':state(user-invalid)'), part.hasAttribute('aria-invalid')], [true, false, false, false], 'valid at the start');
  el.value = '';
  await settled();
  eq([el.validity.valueMissing, el.matches(':state(invalid)'), el.matches(':state(user-invalid)'), form.checkValidity()], [true, true, false, false], 'valueMissing, but the user has not been told');
  form.requestSubmit();
  await settled();
  eq([el.matches(':state(user-invalid)'), part.getAttribute('aria-invalid')], [true, 'true'], 'a failed submit tells the user');
  el.value = 'a';
  eq([el.validity.tooShort, el.validity.valid], [false, true], 'a script write is not "too short": that waits for the user');
  el.focus();
  await drive([{ type: 'b' }]);
  await settled();
  eq([el.value, el.validity.tooShort, el.validationMessage.includes('3 characters or more')], ['ab', true, true], 'after a user edit, tooShort');
  await drive([{ type: 'c' }]);
  await settled();
  eq([el.validity.valid, el.matches(':state(invalid)')], [true, false], 'three characters is valid');
  el.value = 'abcdefg';
  eq([el.validity.tooLong, el.validationMessage.includes('5 characters or less')], [true, true], 'tooLong');
  el.value = 'fine';
  eq(el.validity.valid, true, 'valid again');
  el.setCustomValidity('Not that name.');
  eq([el.validity.customError, el.validationMessage, form.checkValidity()], [true, 'Not that name.', false], 'a custom message');
  el.setCustomValidity('');
  eq([el.validity.customError, form.checkValidity()], [false, true], 'a cleared custom message');

  part.blur();
  form.reset();
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n'), el.matches(':state(user-invalid)'), el.validity.valid], ['init', 'init', 'init', false, true], 'reset returns to the value attribute and forgets what the user was told');
  el.setAttribute('value', 'later');
  eq(el.value, 'later', 'after a reset the value follows the attribute again');
  el.formStateRestoreCallback('kept');
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n')], ['kept', 'kept', 'kept'], 'restore puts a kept value back');
  el.setAttribute('value', 'ignored');
  eq(el.value, 'kept', 'a written value stays put when the attribute changes');

  // Disabled by a fieldset, and readonly: each from the opposite state.
  const box = await mount('<form><fieldset id="fs"><t-text id="d" name="n" value="v"></t-text></fieldset><t-text id="r" name="m" value="w"></t-text></form>');
  const d = box.querySelector('#d'), r = box.querySelector('#r'), dp = textPart(d), rp = textPart(r);
  eq([dp.getAttribute('contenteditable'), dp.tabIndex, dp.hasAttribute('aria-disabled'), d.matches(':state(disabled)'), new FormData(box).get('n'), rp.getAttribute('contenteditable'), rp.hasAttribute('aria-readonly')], ['plaintext-only', 0, false, false, 'v', 'plaintext-only', false], 'enabled and editable first');
  box.querySelector('#fs').disabled = true;
  r.readonly = true;
  await settled();
  eq([dp.getAttribute('contenteditable'), dp.tabIndex, dp.getAttribute('aria-disabled'), d.matches(':state(disabled)'), new FormData(box).get('n')], ['false', -1, 'true', true, null], 'disabled by a fieldset: not editable, no tab stop, not submitted');
  d.focus();
  eq(document.activeElement === dp, false, 'a disabled field takes no focus');
  eq([rp.getAttribute('contenteditable'), rp.tabIndex, rp.getAttribute('aria-readonly'), new FormData(box).get('m'), r.hasAttribute('readonly')], ['false', 0, 'true', 'w', true], 'readonly: not editable, still a tab stop, still submitted');
  r.focus();
  eq(document.activeElement === rp, true, 'a readonly field takes focus');
  await drive([{ type: 'zz' }]);
  await settled();
  eq([r.value, rp.textContent], ['w', 'w'], 'typing changes nothing');
  r.readonly = false;
  box.querySelector('#fs').disabled = false;
  await settled();
  eq([rp.getAttribute('contenteditable'), dp.getAttribute('contenteditable'), dp.tabIndex, new FormData(box).get('n')], ['plaintext-only', 'plaintext-only', 0, 'v'], 'both come back');

  // A disabled field takes no focus from a press and submits nothing on Enter (a native disabled input does neither). Trusted input.
  const press = (part) => { const r = part.getBoundingClientRect(); return drive([{ click: [r.x + r.width / 2, r.y + r.height / 2] }]); };
  const enter = async (part) => { await press(part); const focused = document.activeElement === part; await drive([{ press: 'Enter' }]); await soon(); return focused; };
  const own = await mount('<form><t-text id="a" name="n" value="v"></t-text></form>');
  const ownLog = submitsOf(own), ownPart = textPart(own.querySelector('#a'));
  eq([await enter(ownPart), ownLog.length], [true, 1], 'enabled: a press focuses the part and Enter submits');
  ownPart.blur();
  own.querySelector('#a').disabled = true;
  await settled();
  eq([await enter(ownPart), document.activeElement === ownPart, ownLog.length], [false, false, 1], 'disabled: a press does not focus the part, and Enter does not submit');
  const fs = await mount('<form><fieldset id="fs"><t-text id="a" name="n" value="v"></t-text></fieldset><ui-button type="submit">Go</ui-button></form>');
  const fsLog = submitsOf(fs), fsPart = textPart(fs.querySelector('#a'));
  eq([await enter(fsPart), fsLog.length], [true, 1], 'in a fieldset, enabled: a press focuses the part and Enter submits through the button');
  fsPart.blur();
  fs.querySelector('#fs').disabled = true;
  await settled();
  eq([await enter(fsPart), fsLog.length], [false, 1], 'in a disabled fieldset: no focus, and Enter does not submit');
  fs.querySelector('#fs').disabled = false;
  await settled();
  await press(fsPart);
  await drive([{ type: 'z' }]);
  fs.querySelector('#fs').disabled = true;
  await settled();
  const changes = [];
  fs.addEventListener('change', () => changes.push('change'));
  await drive([{ press: 'Enter' }]);
  await soon();
  eq([fsLog.length, changes.length, fs.querySelector('#a').value], [1, 0, 'vz'], 'typed, then the fieldset disabled: Enter submits nothing and fires no change');
});

await test('UITextElement: names and descriptions on the element reach the text part, and follow later changes; placeholder and :state(empty)', async () => {
  const el = await mount('<div><label id="l" for="e">Email</label><t-text id="e" aria-labelledby="l" aria-describedby="h" inputmode="email" enterkeyhint="send" spellcheck="false" autocapitalize="words" autocorrect="off" placeholder="you@x" value="v" required></t-text><span id="h">help</span></div>');
  const box = el.querySelector('#e'), part = textPart(box);
  const names = () => ['aria-label', 'aria-labelledby', 'aria-describedby', 'inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'].map((n) => part.getAttribute(n));
  eq([names(), part.getAttribute('role')], [[null, 'l', 'h', 'email', 'send', 'false', 'words', 'off'], 'textbox'], 'copied at the start');
  eq(part.getAttribute('aria-required'), 'true', 'required reaches the part as aria-required');
  box.required = false;
  await settled();
  eq(part.hasAttribute('aria-required'), false, 'and goes when it is off');
  box.required = true;
  box.removeAttribute('aria-describedby');
  box.setAttribute('aria-label', 'Mail');
  box.setAttribute('aria-labelledby', 'l h');
  box.setAttribute('inputmode', 'url');
  box.setAttribute('autocapitalize', 'none');
  box.removeAttribute('autocorrect');
  await soon();
  eq(names(), ['Mail', 'l h', null, 'url', 'send', 'false', 'none', null], 'later changes and removals follow');
  // The label sends a click to the control, which focuses the part: leave focus elsewhere first.
  document.activeElement?.blur();
  eq(document.activeElement === part, false, 'not focused before the label is clicked');
  el.querySelector('#l').click();
  eq(document.activeElement === part, true, 'a click on the label focuses the part');
  part.blur();

  // Not empty first: the value is "v", so the placeholder is not drawn.
  const drawn = () => getComputedStyle(part, '::before').content;
  eq([box.matches(':state(empty)'), drawn() === '"you@x"', part.getAttribute('data-placeholder'), part.getAttribute('aria-placeholder')], [false, false, 'you@x', 'you@x'], 'a value: not empty, no placeholder drawn');
  box.value = '';
  await settled();
  eq([box.matches(':state(empty)'), drawn()], [true, '"you@x"'], 'a script write of "" is empty and shows the placeholder');
  box.focus();
  await drive([{ type: 'a' }]);
  await settled();
  eq([box.matches(':state(empty)'), drawn() === '"you@x"'], [false, false], 'typing ends it');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq([box.value, box.matches(':state(empty)'), drawn()], ['', true, '"you@x"'], 'deleting it all is empty again, whatever <br> the browser leaves in the part');
  box.placeholder = 'new';
  await settled();
  eq([part.getAttribute('data-placeholder'), part.getAttribute('aria-placeholder'), drawn()], ['new', 'new', '"new"'], 'the placeholder follows');
  box.placeholder = '';
  await settled();
  eq([part.hasAttribute('data-placeholder'), part.hasAttribute('aria-placeholder')], [false, false], 'and goes');
});

await test('UITextElement: nothing is written to the part while composing', async () => {
  const form = await mount('<form><t-text id="a" name="n" maxlength="3"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  const events = [];
  form.addEventListener('change', () => events.push('change'));
  // Not composing: a script write reaches the part at once.
  el.value = 'ab';
  await settled();
  eq(part.textContent, 'ab', 'outside a composition the part follows the value');
  el.focus();
  const composing = [];
  form.addEventListener('input', (e) => { if (e.target === el) composing.push(e.isComposing); });
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'x', isComposing: false }));
  eq(composing, [false], 'an input that is not composing arrives as not composing');
  composing.length = 0;
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  // The IME edits the text itself and tells the page.
  part.textContent = 'abcde';
  const written = [];
  const mutations = new MutationObserver((records) => written.push(...records));
  mutations.observe(part, { childList: true, characterData: true, subtree: true });
  const before = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertCompositionText', data: 'cde', isComposing: true });
  part.dispatchEvent(before);
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'cde', isComposing: true }));
  eq([before.defaultPrevented, el.value, (written.push(...mutations.takeRecords()), written.length)], [false, 'abcde', 0], 'the composition is not cancelled, the value reads it, and nothing is written back');
  eq(composing, [true], 'the input the element dispatches carries isComposing');
  el.value = 'q';
  await settled();
  eq([part.textContent, (written.push(...mutations.takeRecords()), written.length), el.value], ['abcde', 0, 'q'], 'a script write during the composition waits');
  el.value = 'abcde';
  await settled();
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await settled();
  eq([el.value, part.textContent, el.validity.tooLong, events], ['abc', 'abc', false, []], 'after compositionend maxlength is applied, to the value and the part, and no change fires');
  el.value = 'xy';
  await settled();
  eq(part.textContent, 'xy', 'writes resume');
  mutations.disconnect();
});


await test('UITextElement: the page\'s writes are no user edit, Enter can be cancelled, a selection at maxlength is replaced, a native input counts for implicit submission', async () => {
  const changesOf = (root) => { const log = []; root.addEventListener('change', (e) => { if (e.target.localName === 't-text') log.push('change'); }); return log; };
  // A real edit then blur fires one change (the opposite case first).
  const edit = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const editLog = changesOf(edit), a = edit.querySelector('#a');
  a.focus();
  await drive([{ type: 'ab' }]);
  textPart(a).blur();
  eq(editLog.length, 1, 'a user edit then blur fires one change');
  // Probe A: a form that resets on submit.
  const reset = await mount('<form><t-text id="a" name="n" required></t-text></form>');
  const resetLog = changesOf(reset), r = reset.querySelector('#a');
  reset.addEventListener('submit', (e) => { e.preventDefault(); reset.reset(); });
  r.focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await settled();
  eq([resetLog.length, r.value], [1, ''], 'Enter commits once and the form resets');
  textPart(r).blur();
  await settled();
  eq([resetLog.length, r.matches(':state(user-invalid)')], [1, false], 'the blur after the reset fires no second change and does not mark the field');
  // Probe B: a script write while focused.
  const write = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const writeLog = changesOf(write), w = write.querySelector('#a');
  w.focus();
  w.value = 'q';
  textPart(w).blur();
  eq(writeLog.length, 0, 'a script write then blur fires no change');
  // A write clears "edited", so tooShort waits for the next user edit.
  const short = await mount('<form><t-text id="a" name="n" minlength="3"></t-text></form>');
  const s = short.querySelector('#a');
  s.focus();
  await drive([{ type: 'ab' }]);
  eq(s.validity.tooShort, true, 'after a user edit: tooShort');
  s.value = 'a';
  eq(s.validity.tooShort, false, 'a script write clears it');

  // Enter can be cancelled by the page, on the element or above it, in bubble or capture.
  for (const [where, listen] of [['uncancelled', null], ['a bubble listener on the element', (f, el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); })],
    ['a capture listener on the form', (f) => f.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }, true)]]) {
    const f = await mount('<form><t-text id="a" name="n"></t-text></form>');
    const log = submitsOf(f), el = f.querySelector('#a');
    listen?.(f, el);
    el.focus();
    await drive([{ type: 'ab' }, { press: 'Enter' }]);
    await soon();
    eq([log.length, el.value], [listen ? 0 : 1, 'ab'], `${where}: Enter ${listen ? 'does not submit' : 'submits'}, and no line break enters`);
  }
  // A readonly field answers after the listeners too: a bubble listener on the element runs after the part's own keydown listener, so only a deferred answer sees it cancelled.
  for (const [where, listen] of [['left alone', null], ['cancelled by a capture listener on the form', (f) => f.addEventListener('keydown', (e) => e.preventDefault(), true)],
    ['cancelled by a bubble listener on the element', (f, el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); })]]) {
    const f = await mount('<form><t-text id="a" name="n" value="v" readonly></t-text></form>');
    const log = submitsOf(f), el = f.querySelector('#a');
    listen?.(f, el);
    el.focus();
    await drive([{ press: 'Enter' }]);
    await soon();
    eq(log.length, listen ? 0 : 1, `readonly, Enter ${where}: ${listen ? 'no submit' : 'submits'}`);
  }
  // Ctrl, Alt and Meta with Enter are no Enter, in a readonly field as in an editable one (plain Enter first, so the field does submit).
  for (const readonly of [false, true]) {
    const f = await mount(`<form><t-text id="a" name="n" value="v" ${readonly ? 'readonly' : ''}></t-text></form>`);
    const log = submitsOf(f), el = f.querySelector('#a');
    el.focus();
    await drive([{ press: 'Enter' }]);
    await soon();
    eq(log.length, 1, `${readonly ? 'readonly' : 'editable'}: plain Enter submits`);
    for (const chord of ['Control+Enter', 'Alt+Enter', 'Meta+Enter']) {
      await drive([{ press: chord }]);
      await soon();
      eq(log.length, 1, `${readonly ? 'readonly' : 'editable'}: ${chord} does not submit`);
    }
  }

  // A line break from a composing keyboard (isComposing) is the composition's, not an Enter: no submit.
  const composing = await mount('<form><t-text id="a" name="n" value="v"></t-text></form>');
  const composingLog = submitsOf(composing), c = composing.querySelector('#a');
  c.focus();
  const lb = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak', isComposing: true });
  textPart(c).dispatchEvent(lb);
  await soon();
  eq([composingLog.length, lb.defaultPrevented], [0, false], 'a composing line break does not submit and is left to the composition');
  const lb2 = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak' });
  textPart(c).dispatchEvent(lb2);
  await soon();
  eq([composingLog.length, lb2.defaultPrevented], [1, true], 'the same event, not composing, submits');

  // Implicit submission counts a native text input: two text fields, no button, no submit.
  const mixed = await mount('<form><t-text id="a" name="n"></t-text><input name="m" type="text"></form>');
  const mixedLog = submitsOf(mixed);
  mixed.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await soon();
  eq(mixedLog.length, 0, 'a text element and a native text input, no button: Enter does not submit');

  // At maxlength, a selection is given back: typing or pasting over it works.
  const limit = await mount('<form><t-text id="a" name="n" maxlength="5" value="abcde"></t-text></form>');
  const l = limit.querySelector('#a');
  l.focus();
  await drive([{ type: 'z' }]);
  eq(l.value, 'abcde', 'at maxlength, typing without a selection adds nothing');
  l.select();
  await drive([{ type: 'xy' }]);
  eq(l.value, 'xy', 'typing over a selected text at maxlength replaces it');
  l.value = 'abcde';
  await settled();
  eq(textPart(l).textContent, 'abcde', 'the part holds the written text before the paste arrives');
  l.select();
  const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'clipboardData', { value: { getData: () => 'pqr' } });
  textPart(l).dispatchEvent(e);
  eq(l.value, 'pqr', 'pasting over a selected text at maxlength replaces it');
});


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

await test('ui-textarea: rows set the height (60, 110 at 14px); mono is label size; the corner is the control\'s', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-textarea id="a" aria-label="a"></ui-textarea><ui-textarea id="b" rows="5" aria-label="b"></ui-textarea><ui-textarea id="m" mono rows="5" aria-label="m"></ui-textarea></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (id) => row.querySelector('#' + id), h = (id) => Math.round(q(id).getBoundingClientRect().height * 100) / 100;
  eq([h('a'), h('b'), q('a').style.getPropertyValue('--rows'), q('b').style.getPropertyValue('--rows')], [60, 110, '2', '5'], 'rows 2 is two controls, rows 5 is five lines and the box');
  q('a').rows = 5;
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  eq([h('a'), q('a').style.getPropertyValue('--rows')], [110, '5'], 'rows follows a later write');
  const label = stage.appendChild(document.createElement('i'));
  label.style.fontSize = 'var(--text-label)';
  const small = px(label, 'fontSize'); label.remove();
  const mono = px(q('m').querySelector('[data-part="text"]'), 'fontSize'), plain = px(textPart(q('b')), 'fontSize');
  eq([mono, plain, mono < plain, getComputedStyle(q('m')).fontFamily !== getComputedStyle(q('b')).fontFamily, h('m')], [small, 14, true, true, Math.round((5 * 1.5 * small + 10) * 100) / 100], 'mono sets the label size, in the monospace face, on a line and a half');
  const radius = px(q('i'), 'borderTopLeftRadius');
  eq([px(q('a'), 'borderTopLeftRadius'), radius, px(q('a'), 'borderTopWidth'), getComputedStyle(q('a')).resize, px(textPart(q('a')), 'borderTopWidth'), px(textPart(q('a')), 'paddingLeft')], [8, 8, 1, 'vertical', 0, 9], 'the corner is the control\'s, the border and resize are on the element and the padding on the text part that fills it');
  eq([getComputedStyle(q('a')).outlineStyle, getComputedStyle(textPart(q('a'))).outlineStyle], ['none', 'none'], 'no ring while not focused');
  textPart(q('a')).focus();
  eq([getComputedStyle(q('a')).outlineStyle !== 'none', getComputedStyle(textPart(q('a'))).outlineStyle], [true, 'none'], 'the focus ring is the element\'s, not the part\'s');
});

await test('ui-input, ui-number: a line break that reaches the part, by a drop or execCommand, is in neither the value nor the DOM', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-input id="ri" aria-label="ri"></ui-input><ui-number id="n" aria-label="n"></ui-number><ui-number id="rn" aria-label="rn"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  for (const [id, ref] of [['i', 'ri'], ['n', 'rn']]) {
    const el = row.querySelector('#' + id), part = textPart(el), one = textPart(row.querySelector('#' + ref)).getBoundingClientRect().height;
    eq([el.value, part.textContent, part.getBoundingClientRect().height === one, part.getBoundingClientRect().height > 0], ['', '', true, true], `${id}: first, empty and one line tall`);
    el.focus();
    document.execCommand('insertText', false, 'a\nb');
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    eq([el.value, part.textContent, part.querySelector('br'), part.getBoundingClientRect().height === one], ['ab', 'ab', null, true], `${id}: a line break from execCommand is dropped from the value, the text and the height`);
    el.blur();
  }
});

await test('ui-input, ui-number: an element that reaches a single-line part (a hand-built <br> or <div>) is cleaned: the part holds its value as one text node', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-input id="ri" aria-label="ri"></ui-input><ui-number id="n" aria-label="n"></ui-number><ui-number id="rn" aria-label="rn"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  for (const [id, ref] of [['i', 'ri'], ['n', 'rn']]) {
    const el = row.querySelector('#' + id), part = textPart(el), one = textPart(row.querySelector('#' + ref)).getBoundingClientRect().height;
    const shape = () => [el.value, part.childNodes.length, part.firstChild?.nodeType, part.querySelector('*') === null, part.getBoundingClientRect().height === one];
    el.focus();
    await drive([{ type: 'ab' }]);
    await settled();
    eq(shape(), ['ab', 1, 3, true, true], `${id}: first: typed text is one text node, one line tall`);
    for (const [html, value] of [['a<br>b', 'ab'], ['<div>a</div><div>b</div>', 'ab'], ['x<div>y</div>z', 'xyz']]) {
      part.innerHTML = html;
      part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      await settled(); await new Promise((r) => requestAnimationFrame(r));
      eq([shape(), part.textContent], [[value, 1, 3, true, true], value], `${id}: ${html} is cleaned to one text node`);
    }
    el.blur();
  }
});

await test('ui-input, ui-number, ui-textarea: text composed in Firefox (U+2212 is typed as a composition there) is kept, whichever of compositionend and input comes first', async () => {
  const f = await form('<ui-input id="i" name="i" aria-label="i"></ui-input><ui-number id="n" name="n" aria-label="n"></ui-number><ui-textarea id="t" name="t" aria-label="t"></ui-textarea>');
  await settled();
  for (const id of ['i', 'n', 't']) {
    const el = f.querySelector('#' + id), part = textPart(el);
    eq([el.value, part.textContent], ['', ''], `${id}: first, empty`);
    el.focus();
    await drive([{ type: 'a−b' }]);
    await settled();
    eq([el.value, part.textContent, data(f)[id]], ['a−b', 'a−b', 'a−b'], `${id}: the value, the text and the submitted value hold what was typed`);
    if (id === 'n') eq([el.validity.badInput, f.checkValidity()], [true, false], 'n: the minus sign is kept, and the text is no number');
  }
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
  await drive([{ down: [box.right - 4, box.bottom - 4] }, { move: [box.right - 4, box.bottom + 36] }, { up: [box.right - 4, box.bottom + 36] }]);
  eq(t.getBoundingClientRect().height > size + 20, true, 'the resize corner still drags the box taller');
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

// ---- the text controls, third review: what commits, what a disabled box does to what is nested in it, and who follows the labels ----
const typed = async (el, text) => { el.focus(); await drive([{ type: text }]); await settled(); };
const changesOn = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(el.value); }); return log; };
const userInvalid = (el) => el.matches(':state(user-invalid)');

await test('ui-input: change at a commit depends on whether the user edited, not on who wrote last: a formatter, a script write after typing, a reset, a deleted character', async () => {
  // A page listener rewrites the value during the user's edit: one change, marked invalid, the value as the page wrote it.
  for (const [attrs, format] of [['pattern="[A-Z]{3}"', (v) => v.toUpperCase()], ['type="email"', (v) => v.toUpperCase()]]) {
    const f = await form(`<ui-input id="a" name="n" ${attrs}></ui-input>`);
    const el = f.querySelector('#a'), log = changesOn(el);
    eq([log.length, userInvalid(el), el.value], [0, false, ''], `${attrs}: first: quiet`);
    el.addEventListener('input', () => { el.value = format(el.value); });
    await typed(el, 'ab');
    eq([log.length, userInvalid(el), el.value], [0, false, 'AB'], `${attrs}: typed and reformatted, still quiet before the commit`);
    textPart(el).blur();
    await settled();
    eq([log, userInvalid(el), el.value, textPart(el).textContent, textPart(el).getAttribute('aria-invalid')], [['AB'], true, 'AB', 'AB', 'true'], `${attrs}: blur: one change, marked invalid, the value as the page wrote it`);
  }
  // Type, then a script write, then blur: the user did edit.
  const w = await form('<ui-input id="a" name="n" required></ui-input>');
  const el = w.querySelector('#a'), log = changesOn(el);
  await typed(el, 'x');
  eq(log.length, 0, 'typed: no change yet');
  el.value = 'other';
  await settled();
  eq(log.length, 0, 'a script write after typing: still none before the commit');
  textPart(el).blur();
  eq([log, el.value], [['other'], 'other'], 'blur: one change, with the page\'s value');
  // A script write alone: no change, nothing marked (the earlier finding; it stays fixed).
  const alone = await form('<ui-input id="a" name="n" pattern="[A-Z]{3}"></ui-input>');
  const a = alone.querySelector('#a'), aLog = changesOn(a);
  eq([aLog.length, userInvalid(a)], [0, false], 'a script write alone: first: quiet');
  a.focus();
  a.value = 'q';
  await settled();
  textPart(a).blur();
  await settled();
  eq([aLog.length, userInvalid(a), a.validity.patternMismatch], [0, false, true], 'a script write alone then blur: no change, not marked');
  // A reset forgets the user's edits.
  const reset = await form('<ui-input id="a" name="n" required></ui-input>');
  const r = reset.querySelector('#a'), rLog = changesOn(r);
  await typed(r, 'x');
  reset.reset();
  await settled();
  eq([r.value, rLog.length, userInvalid(r)], ['', 0, false], 'a reset after typing: quiet');
  textPart(r).blur();
  await settled();
  eq([rLog.length, userInvalid(r)], [0, false], 'blur after the reset: no change, not marked');
  // Type a character and delete it: no change (the value is what it was), and the field is marked (it is required and empty), as natively.
  const del = await form('<ui-input id="a" name="n" required></ui-input>');
  const d = del.querySelector('#a'), dLog = changesOn(d);
  await typed(d, 'a');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq([d.value, userInvalid(d)], ['', false], 'typed and deleted: quiet before the commit');
  textPart(d).blur();
  await settled();
  eq([dLog.length, userInvalid(d)], [0, true], 'blur: no change, marked');
  // A page write back to the value at focus, after typing: the value is what it was, so no change (Chromium and Firefox).
  const back = await form('<ui-input id="a" name="n" value="v"></ui-input>');
  const b = back.querySelector('#a'), bLog = changesOn(b);
  await typed(b, 'a');
  b.value = 'v';
  await settled();
  textPart(b).blur();
  eq([bLog.length, b.value], [0, 'v'], 'typed, then written back to the value it had: no change');
  // A write before the first edit is the new baseline: write q, type a, delete it: none (Chromium; Firefox fires one).
  const base = await form('<ui-input id="a" name="n"></ui-input>');
  const q = base.querySelector('#a'), qLog = changesOn(q);
  q.focus();
  q.value = 'q';
  await settled();
  await drive([{ type: 'a' }, { press: 'Backspace' }]);
  await settled();
  textPart(q).blur();
  eq([qLog.length, q.value], [0, 'q'], 'write, type, delete: no change');
  // A second commit with no edit between fires nothing.
  const twice = await form('<ui-input id="a" name="n"></ui-input>');
  const t2 = twice.querySelector('#a'), t2Log = changesOn(t2);
  await typed(t2, 'x');
  textPart(t2).blur();
  t2.focus(); textPart(t2).blur();
  eq(t2Log.length, 1, 'a second blur with no edit fires no second change');
  // ui-number: a step is its own commit, and blur adds none.
  const n = await form('<ui-number id="a" name="n" step="1"></ui-number>');
  const num = n.querySelector('#a'), nLog = changesOn(num);
  await typed(num, '5');
  await drive([{ press: 'ArrowUp' }]);
  await settled();
  eq([num.value, nLog.length], ['6', 1], 'a step fires its own change');
  textPart(num).blur();
  eq(nLog.length, 1, 'blur adds none');
});

await test('UITextElement: a field whose formatter empties the value is marked at the commit; a composition cut at maxlength is still the user\'s edit', async () => {
  const f = await form('<ui-input id="a" name="n" required></ui-input>');
  const el = f.querySelector('#a'), log = changesOn(el);
  el.addEventListener('input', () => { el.value = el.value.replace(/[a-z]/g, ''); });
  eq([userInvalid(el), el.validity.valueMissing], [false, true], 'first: invalid, not shown');
  await typed(el, 'ab');
  eq([el.value, userInvalid(el)], ['', false], 'typed, emptied by the page: not shown before the commit');
  textPart(el).blur();
  await settled();
  eq([log.length, userInvalid(el), textPart(el).getAttribute('aria-invalid')], [0, true, 'true'], 'blur: marked, though the value is what it was');
  // The cut after a composition is part of the user's edit: tooShort (which waits for a user edit) still holds, and blur commits.
  const g = await mount('<form><t-text id="a" name="n" maxlength="2" minlength="3"></t-text></form>');
  const t = g.querySelector('#a'), part = textPart(t), tLog = changesOn(t);
  eq([t.validity.tooShort, tLog.length], [false, 0], 'composition: first: empty, quiet');
  t.focus();
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  part.textContent = 'abcde';
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'abcde', isComposing: true }));
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await settled();
  eq([t.value, part.textContent, t.validity.tooShort, tLog.length], ['ab', 'ab', true, 0], 'cut at compositionend: the user\'s edit, so too short');
  part.blur();
  eq([tLog, t.validity.tooShort], [['ab'], true], 'blur commits it');
});

await test('ui-input, ui-number, ui-textarea: a disabled box, its own or a fieldset\'s, makes what is nested in it inert; enabled again, it works as before', async () => {
  const spot = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const kinds = ['ui-input', 'ui-number'];
  for (const tag of kinds) for (const how of ['own', 'fieldset']) {
    const root = await mount(`<div class="scope" style="font-size:14px;width:420px"><input id="before" aria-label="before"><fieldset id="fs"><${tag} id="x" aria-label="x"><span data-part="text"></span><ui-button id="b" size="sm">Go</ui-button><ui-switch id="s" aria-label="s"></ui-switch></${tag}></fieldset><input id="after" aria-label="after"></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const at = (sel) => root.querySelector(sel), box = at('#x'), button = at('#b'), sw = at('#s'), fs = at('#fs');
    const seen = { clicks: 0, changes: 0 };
    button.addEventListener('click', () => seen.clicks++);
    sw.addEventListener('change', () => seen.changes++);
    const label = `${tag}, ${how}`;
    const press = async () => { for (const el of [button, sw]) { document.activeElement?.blur(); await drive([{ click: spot(el) }]); await soon(); } };
    // Enabled first.
    eq([box.isDisabled, button.hasAttribute('inert'), sw.hasAttribute('inert'), textOf(box).hasAttribute('inert')], [false, false, false, false], `${label}: first: enabled, nothing inert`);
    await press();
    eq([seen.clicks, seen.changes, sw.checked, box.contains(document.activeElement)], [1, 1, true, true], `${label}: enabled: the button clicks, the switch toggles and fires change, focus goes in`);
    // Disabled.
    if (how === 'own') box.disabled = true; else fs.disabled = true;
    await soon();
    eq([box.isDisabled, button.hasAttribute('inert'), sw.hasAttribute('inert'), textOf(box).hasAttribute('inert')], [true, true, true, false], `${label}: disabled: the nested controls are inert, the text part is not`);
    seen.clicks = 0; seen.changes = 0;
    const checked = sw.checked;
    await press();
    eq([seen.clicks, seen.changes, sw.checked === checked, box.contains(document.activeElement), box.matches(':focus-within')], [0, 0, true, false, false], `${label}: a press on each nested control does nothing, focuses nothing, draws no ring`);
    at('#before').focus();
    await drive([{ press: 'Tab' }]);
    eq([document.activeElement === at('#after'), box.matches(':focus-within')], [true, false], `${label}: Tab from before the box lands after it`);
    await drive([{ press: 'Shift+Tab' }]);
    eq([document.activeElement === at('#before'), box.matches(':focus-within')], [true, false], `${label}: and Shift+Tab lands before it`);
    // Enabled again.
    if (how === 'own') box.disabled = false; else fs.disabled = false;
    await soon();
    eq([button.hasAttribute('inert'), sw.hasAttribute('inert')], [false, false], `${label}: enabled again: the kit's inert is gone`);
    await press();
    eq([seen.clicks, seen.changes, sw.checked === checked, box.contains(document.activeElement)], [1, 1, false, true], `${label}: and the same presses work`);
  }
  // Tab and the attribute, for each of the three (a textarea has no geometry to press here).
  for (const [tag] of TEXTS) {
    const root = await mount(`<div><input id="before" aria-label="before"><${tag} id="x" aria-label="x" disabled><span data-part="text"></span><ui-button id="b" size="sm">Go</ui-button></${tag}><input id="after" aria-label="after"></div>`);
    const box = root.querySelector('#x'), button = root.querySelector('#b');
    root.querySelector('#before').focus();
    box.disabled = false;
    await soon();
    eq([button.hasAttribute('inert'), box.isDisabled], [false, false], `${tag}: first: enabled, nothing inert`);
    box.disabled = true;
    await soon();
    eq([button.hasAttribute('inert')], [true], `${tag}: disabled: inert`);
    root.querySelector('#before').focus();
    await drive([{ press: 'Tab' }]);
    eq(document.activeElement === root.querySelector('#after'), true, `${tag}: Tab skips the box`);
  }
  // An author's own inert survives a disable and enable cycle; a child added while disabled is inert, and works after enabling.
  const root = await mount('<div class="scope" style="font-size:14px;width:420px"><ui-input id="x" aria-label="x"><span data-part="text"></span><ui-button id="own" inert size="sm">A</ui-button><ui-button id="plain" size="sm">B</ui-button></ui-input></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = root.querySelector('#x'), own = root.querySelector('#own'), plain = root.querySelector('#plain');
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert')], [true, false], 'first: the author\'s inert, and a child without');
  box.disabled = true;
  await soon();
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert')], [true, true], 'disabled: both inert');
  const late = document.createElement('ui-button');
  late.id = 'late'; late.textContent = 'C'; late.size = 'sm';
  box.append(late);
  await soon();
  eq(late.hasAttribute('inert'), true, 'a child added while disabled is inert');
  box.disabled = false;
  await soon();
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert'), late.hasAttribute('inert')], [true, false, false], 'enabled: only the kit\'s own inert goes; the author\'s stays');
  let clicks = 0;
  late.addEventListener('click', () => clicks++);
  await drive([{ click: spot(late) }]);
  eq(clicks, 1, 'the child added while disabled works after enabling');
  // A child that leaves the box while it is disabled is not left inert.
  box.disabled = true;
  await soon();
  eq(plain.hasAttribute('inert'), true, 'disabled again: inert');
  root.append(plain);
  await soon();
  eq(plain.hasAttribute('inert'), false, 'a child that left the box loses the kit\'s inert');
});

await test('ui-input, ui-number, ui-textarea: labels follow a for that is changed, an id that is renamed, and an aria-labelledby on the element wins', async () => {
  for (const [tag, role] of TEXTS) {
    const root = await mount(`<div><label id="l">Late</label><span id="other">Other</span><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box), l = root.querySelector('#l');
    eq([part.getAttribute('role'), part.hasAttribute('aria-labelledby')], [role, false], `${tag}: first: a label that points nowhere names nothing`);
    l.setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: its for is pointed at the control, later: named`);
    l.setAttribute('for', 'elsewhere');
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: pointed away: unnamed`);
    l.setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: pointed back: named`);
    box.id = 'y';
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: the control is renamed: unnamed`);
    box.id = 'x';
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: and renamed back: named`);
    box.setAttribute('aria-labelledby', 'other');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'other', `${tag}: an aria-labelledby on the element wins over a label`);
    box.removeAttribute('aria-labelledby');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: and the label names it again when that goes`);
  }
});

await test('ui-input, ui-number, ui-textarea: a control moved to a shadow root in one task follows the labels there, and the ones it left no more', async () => {
  for (const [tag] of TEXTS) {
    const root = await mount(`<div><label id="dl" for="x">Doc</label><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box);
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'dl', `${tag}: first: named by the label in the document`);
    const host = root.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<label id="sl" for="x">Shadow</label>';
    shadow.append(box);
    await soon();
    eq([box.getRootNode() === shadow, part.getAttribute('aria-labelledby')], [true, 'sl'], `${tag}: moved: named by the label in the shadow root`);
    shadow.getElementById('sl').remove();
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: that label goes: unnamed, not left with a stale name`);
    root.querySelector('#dl').remove();
    shadow.prepend(Object.assign(document.createElement('label'), { id: 'sl2', textContent: 'Again' }));
    shadow.getElementById('sl2').setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'sl2', `${tag}: a label added there names it`);
  }
});

await test('ui-input: a label for the text control, and a press on its label, put the focus in the part and not on the element, and Tab stops there once', async () => {
  const root = await mount('<div class="scope" style="font-size:14px;width:300px"><input id="before" aria-label="before"><label id="l" for="x">Name</label><ui-input id="x"></ui-input><input id="after" aria-label="after"></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = root.querySelector('#x'), part = textOf(box), lab = root.querySelector('#l').getBoundingClientRect();
  eq([document.activeElement === part, box.matches(':focus-within')], [false, false], 'first: nothing focused');
  await drive([{ click: [lab.left + lab.width / 2, lab.top + lab.height / 2] }]);
  eq([document.activeElement === part, document.activeElement === box, box.matches(':focus'), box.matches(':focus-within')], [true, false, false, true], 'a click on the label focuses the part, not the element, and the ring is on the box');
  part.blur();
  root.querySelector('#before').focus();
  const stops = [];
  for (let i = 0; i < 2; i++) { await drive([{ press: 'Tab' }]); stops.push(document.activeElement === part ? 'part' : document.activeElement === box ? 'box' : document.activeElement.id); }
  eq(stops, ['part', 'after'], 'Tab lands on the part once, then leaves');
});

await test('ui-input: one observer on the document serves every text control in it, and goes with the last', async () => {
  await soon();   // the previous test's controls are torn down a microtask after they leave
  const Real = window.MutationObserver, live = new Set(), made = [];
  window.MutationObserver = class extends Real {
    observe(target, options) { if (target === document && options?.subtree) { made.push(this); live.add(this); } return super.observe(target, options); }
    disconnect() { live.delete(this); return super.disconnect(); }
  };
  try {
    eq([made.length, live.size], [0, 0], 'first: none');
    const root = await mount(`<div>${Array.from({ length: 100 }, (_, i) => `<label for="c${i}" id="l${i}" hidden>L${i}</label><ui-input id="c${i}"></ui-input>`).join('')}</div>`);
    await soon();
    eq([root.querySelectorAll('ui-input').length, made.length, live.size], [100, 1, 1], '100 controls, one observer on the document');
    const noise = document.body.appendChild(document.createElement('div'));
    for (let i = 0; i < 200; i++) { noise.append(document.createElement('p')); await Promise.resolve(); if (i % 2) noise.firstChild.remove(); }
    noise.remove();
    await soon();
    eq([made.length, live.size], [1, 1], 'after 200 unrelated mutations, still one');
    eq([textOf(root.querySelector('#c7')).getAttribute('aria-labelledby'), textOf(root.querySelector('#c99')).getAttribute('aria-labelledby')], ['l7', 'l99'], 'each control is still named by its own label');
    root.querySelector('#l7').remove();
    await soon();
    eq([textOf(root.querySelector('#c7')).hasAttribute('aria-labelledby'), textOf(root.querySelector('#c8')).getAttribute('aria-labelledby')], [false, 'l8'], 'a label that goes unnames only its control');
    root.remove();
    await soon();
    eq(live.size, 0, 'with the last control gone the observer is dropped');
  } finally { window.MutationObserver = Real; }
});

// ---- el.settled: one promise per pending period; effects, observers and holds; never the network or an undefined element ----
const raceTimer = async (promise, ms = 200) => Promise.race([promise.then(() => 'settled'), new Promise((r) => setTimeout(() => r('timer'), ms))]);

await test('el.settled: on every component, the same promise within a period, undefined when it resolves, a new one after', async () => {
  const tags = ['icon', 'button', 'field', 'field-group', 'input', 'select', 'option', 'number', 'textarea', 'slider', 'checkbox', 'switch', 'radio-group', 'radio', 'stack', 'card', 'join', 'tier'].map((id) => 'ui-' + id);
  eq(tags.length, 18, 'first: all 18 components are listed');
  const bad = [];
  for (const tag of tags) {
    const el = stage.appendChild(document.createElement(tag));
    const first = el.settled, again = el.settled;
    if (first !== again) bad.push(`${tag}: two reads in one period gave two promises`);
    if (!(first instanceof Promise)) bad.push(`${tag}: settled is not a promise`);
    const value = await first;
    if (value !== undefined) bad.push(`${tag}: resolved to ${String(value)}`);
    const next = el.settled;
    if (next === first) bad.push(`${tag}: the read after the period gave the old promise`);
    await next;
    el.remove();
  }
  eq(bad, [], 'every component');
  class TPlain extends UIElement {}
  define('t-settled-plain', TPlain);
  const own = stage.appendChild(document.createElement('t-settled-plain'));
  eq([own.settled === own.settled, await own.settled], [true, undefined], 'a page\'s own element has it too');
});

await test('el.settled: with a flush pending a disconnected element resolves before it and a connected one after, and a disconnected element is settled at once', async () => {
  const count = signal(0), seen = [];
  const connected = await mount('<t-counter></t-counter>');
  connected.effect(() => { seen.push(count.value); });
  const loose = document.createElement('t-counter');
  const order = [];
  count.value = 1;   // a flush is queued
  settled().then(() => order.push('flush'));
  const done = Promise.all([loose.settled.then(() => order.push('disconnected')), connected.settled.then(() => order.push('connected'))]);
  await done;
  eq([order, seen], [['disconnected', 'flush', 'connected'], [0, 1]], 'order of resolution');
  count.value = 2;
  const pending = connected.settled;
  connected.remove();
  eq(await raceTimer(connected.settled, 50), 'settled', 'removed: a read resolves at once');
  eq(await raceTimer(pending, 200), 'settled', 'and a period that was pending when it left ends');
  const held = await mount('<t-counter></t-counter>');
  held.hold(new Promise(() => {}));
  const open = held.settled;
  eq(await raceTimer(open, 50), 'timer', 'a hold that never resolves keeps the period open');
  held.remove();
  eq(await raceTimer(open, 200), 'settled', 'and removing the element ends it');
});

const task = () => new Promise((r) => setTimeout(r));

await test('ui-select: the value attribute and a list rebuild in one task, then the chosen option leaving: the shown text is old before the await and new after, whether settled was read before the mutations (0 to 6 microtasks before) or after', async () => {
  for (const at of [null, 0, 1, 2, 3, 4, 5, 6]) {
    const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], 'value="b"'));
    const s = f.querySelector('ui-select'), shown = () => s.querySelector(':scope > [data-part="value"]').textContent;
    eq([s.value, shown()], ['b', 'B'], 'first (' + at + ')');
    const early = at === null ? null : s.settled;
    for (let i = 0; i < at; i++) await null;
    s.setAttribute('value', 'y');
    const list = s.querySelector('[data-part="list"]');
    list.replaceChildren(...['x', 'y', 'z'].map((v) => Object.assign(document.createElement('ui-option'), { value: v, textContent: v.toUpperCase() })));
    const late = s.settled;
    if (at === 0) eq(early === late, true, 'one period: the read before and the read after are the same promise');
    eq(shown(), 'B', 'before the await the part still shows the old text (' + at + ')');
    eq(await late, undefined, 'resolves to undefined');
    eq([s.value, shown(), data(f).s], ['y', 'Y', 'y'], 'after the await: the new option is chosen, shown and submitted (' + at + ')');
    // The chosen option leaves, one task later (so that no hop of the first period is left to cover it): the select's observer makes the new choice, and an effect shows it.
    await task();
    const leaving = at === null ? null : s.settled;
    for (let i = 0; i < at; i++) await null;
    s.querySelector('ui-option[value="y"]').remove();
    const after = s.settled;
    eq(shown(), 'Y', 'before the await the part still shows the option that left (' + at + ')');
    await after;
    eq([s.value, shown(), data(f).s], ['x', 'X', 'x'], 'after the await the first enabled option is chosen, shown and submitted (' + at + ', read ' + (leaving ? 'before' : 'only after') + ')');
  }
});

await test('ui-select: markup parsed after the kit is defined: settled resolves only once parsing has ended', async () => {
  const frame = document.createElement('iframe');
  frame.src = new URL('./parse.html', import.meta.url).href;
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  document.body.append(frame);
  try {
    await loaded; await soon();
    const [state, value] = frame.contentWindow.settledAt ?? [null, null];
    eq([state === 'loading', state === null, value], [false, false, undefined], 'p1.settled, read by a script at the end of the body, resolved after parsing and to undefined (the readyState then is ' + state + ')');
  } finally { frame.remove(); }
});

await test('ui-input: a label added is followed by the time settled resolves, not before', async () => {
  const box = await mount('<div><ui-input id="named"></ui-input></div>');
  const part = box.querySelector('#named > [data-part="text"]');
  eq(part.hasAttribute('aria-labelledby'), false, 'first: no label');
  const early = box.querySelector('#named').settled;
  const label = document.createElement('label'); label.htmlFor = 'named'; label.textContent = 'Name';
  box.prepend(label);
  eq(part.hasAttribute('aria-labelledby'), false, 'before the await the part is not named');
  await early;
  eq(part.getAttribute('aria-labelledby') === label.id && label.id !== '', true, 'after the await it is named by the label');
});

await test('ui-field: settled does not wait for an element that is never defined', async () => {
  const f = await mount('<ui-field label="L"><x-settled-never></x-settled-never></ui-field>');
  eq(customElements.get('x-settled-never'), undefined, 'first: the element is not defined');
  eq(await raceTimer(f.settled), 'settled', 'settled beats a 200 ms timer');
});

await test('ui-icon: settled does not wait for an icon file that never arrives', async () => {
  const real = window.fetch;
  window.fetch = () => new Promise(() => {});
  try {
    setIconSource('https://icons.invalid/');
    const icon = await mount('<ui-icon name="settled-never-arrives"></ui-icon>');
    eq(await raceTimer(icon.settled), 'settled', 'settled beats a 200 ms timer while the fetch is open');
  } finally { window.fetch = real; setIconSource(null); }
});

// A read made right after a mutation, while a period is still pending, hands out the same promise: it must not resolve before the observers have run since that read.
await test('el.settled: a read made after a mutation does not resolve before the observers and effects it started have run, at every microtask 0 to 6 after the first read', async () => {
  const shownOf = (s) => s.querySelector(':scope > [data-part="value"]').textContent;
  const scenarios = [
    { name: 'the chosen option removed', make: () => form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], 'value="b"')),
      see: (f) => { const s = f.querySelector('ui-select'); return [s.value, shownOf(s), data(f).s]; }, mutate: (f) => f.querySelector('ui-option[value="b"]').remove(),
      before: ['a', 'B', 'b'], after: ['a', 'A', 'a'], el: (f) => f.querySelector('ui-select') },
    { name: 'a chosen option relabelled', make: () => form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], 'value="b"')),
      see: (f) => shownOf(f.querySelector('ui-select')), mutate: (f) => { f.querySelector('ui-option[value="b"]').textContent = 'B2'; },
      before: 'B', after: 'B2', el: (f) => f.querySelector('ui-select') },
    { name: 'a radio added to a group', make: () => mount('<ui-radio-group name="g"></ui-radio-group>'),
      see: (g) => g.querySelector('ui-radio')?.tabIndex ?? null, mutate: (g) => g.append(Object.assign(document.createElement('ui-radio'), { value: 'x', textContent: 'X' })),
      before: -1, after: 0, el: (g) => g },
    { name: 'a control added to a field', make: () => mount('<ui-field label="L"></ui-field>'),
      see: (f) => f.querySelector('ui-input')?.getAttribute('aria-labelledby') ?? null, mutate: (f) => f.append(document.createElement('ui-input')),
      before: null, after: 'ui-field-label', el: (f) => f },
  ];
  const bad = [], sameAtZero = [];
  for (const sc of scenarios) {
    for (let k = 0; k <= 6; k++) {
      const root = await sc.make(), el = sc.el(root);
      const first = el.settled;
      for (let i = 0; i < k; i++) await null;
      sc.mutate(root);
      const late = el.settled;
      if (k === 0) sameAtZero.push(late === first);
      const seenBefore = JSON.stringify(sc.see(root));
      if (seenBefore !== JSON.stringify(sc.before)) bad.push(sc.name + ' @' + k + ': before the await ' + seenBefore);
      await late;
      const seen = sc.see(root), want = sc.after === 'ui-field-label' ? seen !== null && /^ui-field-\d+$/.test(seen) : JSON.stringify(seen) === JSON.stringify(sc.after);
      if (!want) bad.push(sc.name + ' @' + k + ': after the await ' + JSON.stringify(seen) + ', not ' + JSON.stringify(sc.after));
    }
  }
  eq(bad, [], 'every mutation is seen once the late read resolves');
  eq(sameAtZero, [true, true, true, true], 'a read made at once is the same promise: the object the contract promises');
});

await test('el.settled: an element read, taken out and put back within a few microtasks, with a hold open, does not keep the microtask queue spinning', async () => {
  class TSpin extends UIElement {}
  define('t-settled-spin', TSpin);
  const realGet = Object.getOwnPropertyDescriptor(Node.prototype, 'isConnected').get;
  const bad = [];
  for (const gap of [0, 1, 2, 3, 4, 5, 6]) {
    try {
      const el = stage.appendChild(document.createElement('t-settled-spin'));
      // A loop that never yields cannot be raced against a timer: count the reads of isConnected, which every turn of the period makes, and throw at a bound.
      let reads = 0;
      Object.defineProperty(el, 'isConnected', { configurable: true, get() { if (++reads > 5000) throw new Error('spin: isConnected read 5000 times'); return realGet.call(this); } });
      const first = el.settled;
      const outcome = first.then(() => 'resolved', (e) => String(e.message));
      el.remove();
      for (let i = 0; i < gap; i++) await null;
      stage.append(el);
      el.hold(new Promise(() => {}));
      const got = await Promise.race([outcome, new Promise((r) => setTimeout(() => r('pending'), 60))]);
      // Gap 0 is a move: the element never left, so its period goes on. A longer gap tore it down: the period ended there.
      if (got !== (gap === 0 ? 'pending' : 'resolved')) bad.push('gap ' + gap + ': the first period is ' + got);
      const next = el.settled;
      if (gap > 0 && next === first) bad.push('gap ' + gap + ': a read after the element came back gave the old promise');
      if (await raceTimer(next, 30) !== 'timer') bad.push('gap ' + gap + ': a period with a hold open resolved');
      el.remove();
      if (await raceTimer(next, 100) !== 'settled') bad.push('gap ' + gap + ': removing the element did not end the period');
      await task();
    } catch (e) { bad.push('gap ' + gap + ': ' + e.message); }
  }
  eq(bad, [], 'no gap hangs');
});

await test('el.settled: a ui-select that a script reads, takes out and puts back while the page is being parsed does not stop the page from loading', async () => {
  const iife = new URL('./kit.iife.js', import.meta.url).href;
  const out = [];
  for (const gap of [1, 2, 3]) {
    const frame = document.createElement('iframe');
    // The page counts the reads of isConnected on the select, which every turn of the period makes: a spin throws at the bound instead of hanging the suite.
    frame.srcdoc = '<!doctype html><script src="' + iife + '"></' + 'script><body><ui-select id="q" name="q" aria-label="Q"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-select><script>'
      + 'window.spun = false; window.outcome = "none"; const q = document.getElementById("q"); const real = Object.getOwnPropertyDescriptor(Node.prototype, "isConnected").get; let n = 0;'
      + 'Object.defineProperty(q, "isConnected", { configurable: true, get() { if (++n > 5000) { window.spun = true; throw new Error("spin"); } return real.call(this); } });'
      + 'const first = q.settled; first.then(() => { window.outcome = "resolved"; }, () => { window.outcome = "rejected"; }); q.remove();'
      + '(async () => { for (let i = 0; i < ' + gap + '; i++) await null; document.body.append(q); })();'
      + '</' + 'script></body>';
    const loaded = new Promise((r) => frame.addEventListener('load', () => r('loaded'), { once: true }));
    document.body.append(frame);
    try {
      const got = await Promise.race([loaded, new Promise((r) => setTimeout(() => r('timer'), 3000))]);
      await task();
      out.push([gap, got, frame.contentWindow.spun, frame.contentWindow.outcome]);
    } finally { frame.remove(); }
  }
  eq(out, [[1, 'loaded', false, 'resolved'], [2, 'loaded', false, 'resolved'], [3, 'loaded', false, 'resolved']], 'the page loads, nothing spins, and the first period ended when the select left');
});

await test('el.settled: a hold added while the period runs is waited for, and holds do not outlive a disconnect', async () => {
  class THold extends UIElement {}
  define('t-settled-hold', THold);
  const el = stage.appendChild(document.createElement('t-settled-hold'));
  await el.settled;
  let done = false;
  const period = el.settled;
  await null;
  el.hold(new Promise((r) => setTimeout(() => { done = true; r(); }, 40)));
  await period;
  eq(done, true, 'a hold added after the period began is waited for');
  el.hold(new Promise(() => {}));
  el.remove();
  await task();
  stage.append(el);
  eq(await raceTimer(el.settled, 100), 'settled', 'after the element is put back, a hold from before it left is gone');
});

await test('el.settled: work that effects and observers hand to each other is waited for as far as the period reaches: the effect flush, one more microtask for the observers, and a flush that is scheduled', async () => {
  // Each case is measured at the edge of what the period covers (microtask counts are the same in every engine), so that a period cut short fails.
  // Observer cases: an effect (run by the flush) writes the DOM after "delay" microtasks, an observer on it writes a signal, now or one microtask later, an effect shows it.
  for (const [delay, deferred] of [[0, false], [0, true], [1, true], [2, false]]) {
    const tag = 't-settled-observer-' + delay + (deferred ? 'late' : 'now');
    define(tag, class extends UIElement {
      connected() {
        const a = signal(0), b = signal(0), span = this.appendChild(document.createElement('span')), out = this.appendChild(document.createElement('b'));
        this.a = a;
        this.effect(() => { const v = a.value; if (!v) return; let left = delay; const step = () => { if (left-- > 0) queueMicrotask(step); else span.textContent = 'a' + v; }; step(); });
        const watch = new MutationObserver(() => { if (deferred) queueMicrotask(() => { b.value = a.peek(); }); else b.value = a.peek(); });
        watch.observe(span, { childList: true });
        this.effect(() => { out.textContent = 'b' + b.value; });
        this.effect(() => () => watch.disconnect());
      }
    });
    const el = stage.appendChild(document.createElement(tag));
    await el.settled;
    el.a.value = 7;
    await el.settled;
    eq(el.querySelector('b').textContent, 'b7', 'observer after ' + delay + ' microtasks' + (deferred ? ', writing a microtask later' : ''));
  }
  // Flush cases: a signal written 3 microtasks after the read, an effect that passes it on one microtask later, an effect that shows it: the second flush is only known once the first has run.
  define('t-settled-flush', class extends UIElement {
    connected() {
      const b = signal(0), c = signal(0), o = this.appendChild(document.createElement('b'));
      this.b = b;
      this.effect(() => { const v = b.value; queueMicrotask(() => { c.value = v; }); });
      this.effect(() => { o.textContent = 'b' + c.value; });
    }
  });
  for (const how of ['await', 'queue']) {
    const el = stage.appendChild(document.createElement('t-settled-flush'));
    await el.settled;
    const period = el.settled;
    if (how === 'await') (async () => { for (let i = 0; i < 3; i++) await null; el.b.value = 7; })();
    else { let left = 3; const step = () => { if (left-- > 0) queueMicrotask(step); else el.b.value = 7; }; step(); }
    await period;
    eq(el.querySelector('b').textContent, 'b7', 'a write at the third microtask, passed on a microtask later (' + how + ')');
    el.remove();
  }
});

await test('hold: not a promise is refused before anything is added, a hold before the element is connected throws as effect does, and a rejection is reported', async () => {
  class TBad extends UIElement {}
  define('t-settled-bad', TBad);
  const loose = document.createElement('t-settled-bad');
  let message = '';
  try { loose.hold(new Promise(() => {})); } catch (e) { message = e.message; }
  eq(message, 't-settled-bad: hold() needs a connected element; call it from connected() or later', 'before it is connected');
  const el = stage.appendChild(document.createElement('t-settled-bad'));
  const refused = [];
  for (const v of [undefined, null, 5, {}]) { try { el.hold(v); refused.push(false); } catch (e) { refused.push(e instanceof TypeError); } }
  eq(refused, [true, true, true, true], 'a non-thenable throws a TypeError');
  eq(await raceTimer(el.settled, 100), 'settled', 'and the next read does not hang');
  const heard = [], on = (e) => { heard.push(e.reason); e.preventDefault(); };
  window.addEventListener('unhandledrejection', on);
  try {
    const reason = new Error('mine');
    el.hold(Promise.reject(reason));
    eq(await raceTimer(el.settled, 100), 'settled', 'a hold that rejects is released');
    await task(); await task();
    eq(heard, [reason], 'and the rejection is still reported to the page');
  } finally { window.removeEventListener('unhandledrejection', on); }

  // A thenable is adopted once. A spin is bounded by counting reads of isConnected (every turn makes one); it would end as a rejected read, a FAIL line, not a hang.
  const realGet = Object.getOwnPropertyDescriptor(Node.prototype, 'isConnected').get;
  const bounded = (node) => { let reads = 0; Object.defineProperty(node, 'isConnected', { configurable: true, get() { if (++reads > 5000) throw new Error('spin: isConnected read 5000 times'); return realGet.call(this); } }); return node; };
  const heard2 = [], on2 = (e) => { heard2.push(e.reason); e.preventDefault(); };
  window.addEventListener('unhandledrejection', on2);
  try {
    const boom = new Error('thenable');
    const bad = bounded(stage.appendChild(document.createElement('t-settled-bad')));
    try { bad.hold({ then() { throw boom; } }); } catch { /* adopted as a rejection, or refused: either way nothing stays */ }
    eq(await raceTimer(bad.settled, 100), 'settled', 'a thenable whose then throws is released: the next read resolves');
    await task(); await task();
    eq(heard2, [boom], 'and its error is reported to the page once');
    const once = bounded(stage.appendChild(document.createElement('t-settled-bad')));
    let calls = 0;
    once.hold({ then(ok) { if (!calls++) setTimeout(ok, 20); } });
    eq(await raceTimer(once.settled, 100), 'settled', 'a thenable that calls back on its first then only: settled resolves once it has');
    eq(calls, 1, 'and then is called once');
  } finally { window.removeEventListener('unhandledrejection', on2); }

  // A cleanup that throws still ends the period.
  define('t-settled-cleanup', class extends UIElement { connected() { this.effect(() => () => { throw new Error('cleanup'); }); } });
  const errors = [], onError = (e) => { errors.push(e.message); e.preventDefault(); };
  window.addEventListener('error', onError);
  try {
    const c = bounded(stage.appendChild(document.createElement('t-settled-cleanup')));
    c.hold(new Promise(() => {}));
    const first = c.settled;
    c.remove();
    eq(await raceTimer(first, 100), 'settled', 'after removal with a throwing cleanup, a period parked on a hold resolves');
    stage.append(c);
    eq(await raceTimer(c.settled, 100), 'settled', 'and after it is put back a new read resolves when nothing holds it');
    c.remove();
    await task();
    eq(errors.some((m) => m.includes('cleanup')), true, 'the cleanup\'s error still reaches the page');
  } finally { window.removeEventListener('error', onError); }
});

window.results = results;
document.body.append(Object.assign(document.createElement('pre'), { textContent: results.map((r) => `${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`).join('\n') }));
