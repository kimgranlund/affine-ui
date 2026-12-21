// The page-level starters (D180) share one shape: `(options, { root })` returns `{ stop, settled }`. startLens, startLoader, fitSpecimens and announce, one table.
import { eq, test, mount, wait } from './harness.js';
import { startLens, lensSupported } from '../core/lens.js';
import { startLoader } from '../core/loader.js';
import { fitSpecimens } from '../core/specimens.js';
import { announce } from '../core/live.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/specimens/specimens.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('specimens.css did not load')), { once: true });
  document.head.append(link);
});

const frames = (n = 3) => new Promise((resolve) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : resolve()); step(n); });
const within = (p, ms = 3000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`did not settle in ${ms} ms`)), ms))]);

/** Counts what a starter leaves live: listeners added and not removed, observers observing and not disconnected, while `run` runs. */
async function leftOver(run) {
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
  const listeners = [], observers = new Set(), made = [];
  EventTarget.prototype.addEventListener = function (type, fn, opts) { if (!opts?.once) listeners.push([this, type, fn]); return add.call(this, type, fn, opts); };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) { const i = listeners.findIndex(([t, ty, f]) => t === this && ty === type && f === fn); if (i >= 0) listeners.splice(i, 1); return remove.call(this, type, fn, opts); };
  for (const name of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) {
    const Native = window[name];
    made.push([name, Native]);
    window[name] = class extends Native {
      observe(...a) { observers.add(this); return super.observe(...a); }
      disconnect() { observers.delete(this); return super.disconnect(); }
    };
  }
  try { await run(); } finally {
    EventTarget.prototype.addEventListener = add; EventTarget.prototype.removeEventListener = remove;
    for (const [name, Native] of made) window[name] = Native;
  }
  return { listeners: listeners.length, observers: observers.size };
}

const SPEC = (id) => `<div class="specimens" id="${id}"><figure data-part="specimen"><figcaption>a</figcaption><div class="scope"><span>One</span></div></figure><figure data-part="specimen"><figcaption>b</figcaption><div class="scope"><span>Two</span></div></figure></div>`;
const TABLE = { 'x-start-in': { css: [] }, 'x-start-out': { css: [] } };

/** Each row: how to start the starter on a scope `{ root }` it is given, what it should have done in root and not outside it. */
const rows = [
  {
    name: 'startLens',
    html: `<div id="in" data-material="liquid-glass" style="font-size:14px"><ui-card level="dialog" style="width:200px;height:100px"><p>A</p></ui-card></div><div id="out" data-material="liquid-glass" style="font-size:14px"><ui-card level="dialog" style="width:200px;height:100px"><p>B</p></ui-card></div>`,
    start: (scope) => startLens({ attribute: 'data-material', value: 'liquid-glass' }, scope),
    reached: (id) => document.querySelector(`#${id} ui-card`).style.backdropFilter.includes('url('),
    expectInside: () => lensSupported(),
  },
  {
    name: 'startLoader',
    html: `<div id="in"><x-start-in></x-start-in></div><div id="out"><x-start-out></x-start-out></div>`,
    start: (scope) => startLoader(TABLE, scope),
    reached: (id, handle) => handle.loaded.has(id === 'in' ? 'x-start-in' : 'x-start-out'),
    expectInside: () => true,
  },
  {
    name: 'fitSpecimens',
    html: `<div id="in">${SPEC('gi')}</div><div id="out">${SPEC('go')}</div>`,
    start: (scope) => fitSpecimens({}, scope),
    reached: (id) => document.querySelector(`#${id} figure`).hasAttribute('data-first-row'),
    expectInside: () => true,
  },
  {
    name: 'announce',
    html: `<iframe id="in" srcdoc="<!doctype html><body></body>"></iframe><p id="out">Page</p>`,
    ready: async () => { const f = document.getElementById('in'); while (f.contentDocument.URL !== 'about:srcdoc' || f.contentDocument.readyState !== 'complete') await wait(10); },
    start: (scope) => announce('Started', scope?.root ? { root: scope.root.contentDocument.body } : undefined),
    reached: (id) => (id === 'in' ? document.getElementById('in').contentDocument : document).querySelector('[data-kit-live]')?.textContent === 'Started',
    expectInside: () => true,
  },
];

const begin = async (row, withRoot) => {
  await mount(`<div>${row.html}</div>`);
  await row.ready?.();
  return row.start(withRoot ? { root: document.getElementById('in') } : undefined);
};

for (const row of rows) {
  await test(`starters: ${row.name} returns { stop, settled }, a function and a promise, and nothing else a page must call`, async () => {
    const h = await begin(row, true);
    try { eq([typeof h.stop, h.settled instanceof Promise], ['function', true], 'the shape'); } finally { h.stop(); }
  });

  await test(`starters: ${row.name}: settled resolves, also when stop() comes first, and stop() twice is safe`, async () => {
    const h = await begin(row, true);
    await within(h.settled);
    h.stop(); h.stop();
    const early = await begin(row, true);
    early.stop();
    await within(early.settled);
    early.stop();
  });

  await test(`starters: ${row.name}: stop() leaves no listener and no observer live`, async () => {
    await mount(`<div>${row.html}</div>`);
    await row.ready?.();
    let h;
    const left = await leftOver(async () => { h = row.start({ root: document.getElementById('in') }); await within(h.settled); await frames(); h.stop(); await frames(); });
    eq(left, { listeners: 0, observers: 0 }, 'nothing left after stop');
  });

  await test(`starters: ${row.name}: a root other than the document is honoured, and with no scope it takes the document`, async () => {
    await mount(`<div>${row.html}</div>`);
    await row.ready?.();
    const h = row.start({ root: document.getElementById('in') });
    try {
      await within(h.settled); await frames();
      eq([row.reached('in', h), row.reached('out', h)], [row.expectInside(), false], 'what is in root is reached, what is outside is not');
    } finally { h.stop(); }
    const whole = row.start();
    try { await within(whole.settled); eq(typeof whole.stop, 'function', 'a call with no scope'); } finally { whole.stop(); }
  });
}
