import { settled, signal } from '../core/signals.js';
import { createContext } from '../core/context.js';
import { html, render } from '../core/html.js';
import { UIElement, define } from '../core/element.js';
import { stage, eq, test, mount, data, soon } from './harness.js';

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

await test('UIElement: an effect cleanup that throws still stops everything', async () => {
  const heard = [];
  const saved = window.reportError;
  window.reportError = (e) => heard.push(e);
  try {
    const log = [];
    const s = signal(0);
    class TThrow extends UIElement {
      connected() {
        this.effect(() => { s.value; return () => { throw new Error('cleanup'); }; });
        this.effect(() => { log.push('two ' + s.value); });
        this.listen(this, 'click', () => log.push('click'));
        this.use(() => () => log.push('behaviour cleanup'));
      }
      disconnected() { log.push('disconnected'); }
    }
    define('t-throw', TThrow);
    const el = await mount('<t-throw></t-throw>');
    el.remove();
    await Promise.resolve(); await settled(); await soon();
    eq(log.includes('disconnected'), true, 'disconnected() ran');
    eq(log.includes('behaviour cleanup'), true, 'the behaviour was cleaned up');
    log.length = 0;
    el.click();
    s.value = 1;
    await soon();
    eq(log, [], 'no click, and the second effect does not run again');
    eq(heard.map((e) => e.message), ['cleanup'], 'the error was reported once');
  } finally { window.reportError = saved; }
});

await test('UIElement: consume() called after connect stops on disconnect', async () => {
  const Ctx = createContext('k1', 0);
  const s = signal(1);
  class TProv extends UIElement { connected() { this.provide(Ctx, s); } }
  let seen;
  class TCons extends UIElement { connected() { this.listen(this, 'click', () => { seen = this.consume(Ctx); seen.value; }); } }
  define('t-prov', TProv); define('t-cons', TCons);
  const prov = await mount('<t-prov><t-cons></t-cons></t-prov>');
  const cons = prov.firstElementChild;
  await soon();
  const before = s._n.o.size;
  cons.click();
  eq([seen.value, s._n.o.size], [1, before + 1], 'the consumed computed reads the provider\'s signal');
  prov.remove();
  await Promise.resolve(); await settled(); await soon();
  eq(s._n.o.size, before, 'it stopped when the consumer was removed');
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

// L-253: hold() refuses only a pending period; a period that ended is a plain promise.
await test('UIElement: hold() takes an earlier, finished settled of its own element', async () => {
  const el = await mount('<t-counter></t-counter>');
  const old = el.settled;
  await old;
  await settled();
  const fresh = el.settled; // a new period
  let thrown = null;
  try { el.hold(old); } catch (e) { thrown = e; }
  eq(thrown, null, 'the ended period is not the pending one');
  let own = null;
  try { el.hold(fresh); } catch (e) { own = e; }
  eq(own instanceof TypeError, true, 'the pending one is still refused');
  await fresh;
});
