import { signal, settled } from '../core/signals.js';
import { html } from '../core/html.js';
import { UIElement, define } from '../core/element.js';
import { stage, eq, test, mount, form, data, selectKit, raceTimer, task } from './harness.js';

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

await test('hold: an element\'s own settled and a cycle of settled are refused, a one-way wait is not', async () => {
  define('t-settled-cycle', class extends UIElement {});
  const make = () => stage.appendChild(document.createElement('t-settled-cycle'));
  const refuses = (el, p) => { try { el.hold(p); return false; } catch (e) { return e instanceof TypeError; } };
  const a = make(), b = make(), c = make();
  eq(refuses(a, a.settled), true, 'its own settled throws a TypeError');
  eq(await raceTimer(a.settled, 100), 'settled', 'and nothing was added: the next read resolves');
  // One way: b holds for 50 ms, a holds b's settled and resolves after it.
  let done = false;
  b.hold(new Promise((r) => setTimeout(() => { done = true; r(); }, 50)));
  const behind = b.settled;
  eq(refuses(a, behind), false, 'a holds b.settled: accepted');
  await a.settled;
  eq(done, true, 'a resolved after b');
  // Back the other way: b holds its own long wait, a holds b's settled, then b holding a's settled would close the loop.
  let release;
  b.hold(new Promise((r) => { release = r; }));
  a.hold(b.settled);
  eq(refuses(b, a.settled), true, 'b holding a.settled while a holds b.settled throws');
  // Three: a holds b, b holds c, c holding a closes the cycle two steps back.
  const x = make(), y = make(), z = make();
  x.hold(y.settled);
  y.hold(z.settled);
  eq(refuses(z, x.settled), true, 'a three-element cycle throws on its closing hold');
  eq(refuses(z, y.settled), true, 'and so does the nearer one');
  release();
  for (const el of [a, b, c, x, y, z]) eq(await raceTimer(el.settled, 200), 'settled', 'every element resolves, none was left waiting on itself');
  for (const el of [a, b, c, x, y, z]) el.remove();
});
