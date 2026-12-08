// Tests of kit/core/fit.js (L-222, step M1 of docs/loops/fit/plan.md; D129): a state decided from a box.
// The fixture element's `read` is deliberately naive: it reads a length and says what it saw, so each guard is the behaviour's.
import { UIElement, define } from '../core/element.js';
import { signal } from '../core/signals.js';
import { fit, lengths } from '../core/fit.js';
import { eq, test, mount } from './harness.js';

const raf = requestAnimationFrame.bind(window);
/** One frame's delivery of the observers and then the next frame's callbacks, as the plan's "one frame plus settled". */
const frame = () => new Promise((r) => raf(() => raf(r)));
const frames = async (n = 3) => { for (let i = 0; i < n; i++) await frame(); };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

/** Each fixture's options by the element's id: set before the markup is mounted. */
const configs = new Map();
class TFit extends UIElement {
  connected() {
    const c = configs.get(this.id) ?? {};
    this.use(fit, {
      box: c.box, observe: c.observe, when: c.when, neutral: c.neutral, mutations: c.mutations, inline: c.inline,
      read: (drawn) => { c.calls++; return (c.read ?? ((el) => { const l = lengths(el); return l ? l.width > 100 : undefined; }))(this, drawn, c); },
      write: (v) => { c.writes++; (c.write ?? ((el, w) => { el.state('wide', w); }))(this, v, c); },
    });
  }
}
define('t-fit', TFit);
const config = (id, c = {}) => { const o = { calls: 0, writes: 0, ...c }; configs.set(id, o); return o; };
const wide = (el) => el.matches(':state(wide)');

await test('fit: no read and no verdict while the host has no box (six late-show routes, a closed dialog, a hidden parent); one read on show, two when the verdict changed', async () => {
  const host = (w = 200) => `<t-fit id="h" style="display:block;width:${w}px">Text</t-fit>`;
  const routes = {
    popover: { html: () => `<div id="c" popover style="padding:0;border:0">${host()}</div>`, show: (c) => c.showPopover(), hide: (c) => c.hidePopover() },
    details: { html: () => `<details id="c"><summary>More</summary>${host()}</details>`, show: (c) => { c.open = true; }, hide: (c) => { c.open = false; } },
    'content-visibility': { html: () => `<div id="c" style="content-visibility:hidden">${host()}</div>`, show: (c) => { c.style.contentVisibility = ''; }, hide: (c) => { c.style.contentVisibility = 'hidden'; } },
    'scale-in': { html: () => `<div id="c" style="display:none;transform:scale(.6);transform-origin:0 0">${host()}</div>`, show: (c) => { c.style.display = ''; }, hide: (c) => { c.style.display = 'none'; } },
    dialog: { html: () => `<dialog id="c" style="padding:0;border:0">${host()}</dialog>`, show: (c) => c.showModal(), hide: (c) => c.close() },
    'hidden parent': { html: () => `<div id="c" hidden>${host()}</div>`, show: (c) => { c.hidden = false; }, hide: (c) => { c.hidden = true; } },
  };
  for (const [name, r] of Object.entries(routes)) {
    const c = config('h');
    const root = await mount(`<div class="scope" style="font-size:14px">${r.html()}</div>`);
    const el = root.querySelector('t-fit'), box = root.querySelector('#c');
    await frames();
    eq([c.calls, c.writes, wide(el)], [0, 0, false], `${name}: hidden at mount, read is never called`);
    r.show(box);
    await frames(); await el.settled;
    eq([c.calls, c.writes, wide(el)], [1, 1, true], `${name}: shown, one read and the right state`);
    r.hide(box);
    await frames();
    el.style.width = '50px';
    el.firstChild.data = 'Other';
    await frames(); await el.settled;
    eq([c.calls, wide(el)], [1, true], `${name}: changed while hidden: read is not called, the state stays`);
    r.show(box);
    await frames(); await el.settled;
    eq([c.calls, wide(el)], [3, false], `${name}: shown again: a read, a second one because the verdict changed, and what it holds now`);
  }
  // reparent: built outside the document, read when it enters one
  const c = config('h');
  const root = await mount(`<div class="scope" style="font-size:14px"><div id="c"></div></div>`);
  const tpl = document.createElement('template');
  tpl.innerHTML = host();
  await frames();
  eq(c.calls, 0, 'reparent: outside the document, nothing is read');
  root.querySelector('#c').append(tpl.content.cloneNode(true));
  const el = root.querySelector('t-fit');
  await frames(); await el.settled;
  eq([c.calls, wide(el)], [1, true], 'reparent: entered a document: one read, the right state');
  // visibility: hidden keeps a box, so it gets verdicts, a zero-size one included
  const v = config('h');
  const vr = await mount(`<div class="scope" style="font-size:14px"><div id="c" style="visibility:hidden;position:absolute;width:0;overflow:hidden"><t-fit id="h" style="display:block;width:100%">Text</t-fit></div></div>`);
  const ve = vr.querySelector('t-fit');
  await frames(); await ve.settled;
  eq([v.calls > 0, wide(ve)], [true, false], 'visibility: hidden and zero wide: a box, so a verdict');
  vr.querySelector('#c').style.cssText = '';
  await frames(); await ve.settled;
  eq(wide(ve), true, 'visibility: shown, the verdict follows the width');
});

await test('fit: lengths() is one space: a quarter-pixel sweep is exact and monotone', async () => {
  const c = config('s', { read: (el) => lengths(el).inside.width >= lengths(el.firstElementChild).width, write: (el, v) => { el.state('wide', v); } });
  const root = await mount(`<div class="scope" style="font-size:10px"><t-fit id="s" style="display:block"><i style="display:block;width:130.3px;height:4px"></i></t-fit></div>`);
  const el = root.querySelector('t-fit');
  const seen = [], want = [];
  for (let w = 129.5; w <= 131.5; w += 0.25) {
    el.style.width = `${w}px`;
    await frames(2); await el.settled;
    seen.push(wide(el)); want.push(w >= 130.3);
  }
  eq(seen, want, 'the verdict flips between 130.25 and 130.5px, where a 130.3px child stops overflowing, and never back');
  eq(c.calls > 0, true, 'it was read');
});

const flat = (l) => [l.width, l.height, l.inside.width, l.inside.height, ...Object.values(l.padding), ...Object.values(l.border)];
const probe = (style) => `<div style="${style}"><i style="display:block;width:123.4px;height:56.7px;padding:3.1px;border:0;box-sizing:content-box"></i></div>`;
const twinned = async (name, styles) => {
  for (const style of styles) {
    const pair = await mount(`<div class="scope" style="font-size:14px">${probe('')}${probe(style)}</div>`);
    const [a, b] = [...pair.querySelectorAll('i')].map((i) => lengths(i));
    const [x, y] = [flat(a), flat(b)];
    x.forEach((v, i) => near(y[i], v, `${style}: length ${i} equals its unscaled twin`));
  }
};
await test('fit: lengths() under a scale equals an unscaled twin', async () => { await twinned('scale', ['transform:scale(.8);transform-origin:0 0']); });
await test('fit: lengths() under a zoom of .75 and 1.5 equals an unzoomed twin', async () => { await twinned('zoom', ['zoom:.75', 'zoom:1.5']); });

await test('fit: a state that would flip keeps the earlier verdict: at most two writes a trigger, and no change over six frames', async () => {
  // read depends on the state write sets: the child is 190px wide, and 150px once the verdict says it is too wide
  const c = config('b', { observe: () => [document.querySelector('#bk')], read: () => lengths(document.querySelector('#bk')).width > 180, write: (el, v) => { document.querySelector('#bk').style.width = v ? '150px' : '190px'; } });
  const root = await mount(`<div class="scope" style="font-size:14px;width:400px"><t-fit id="b" style="display:block"><b id="bk" style="display:block;width:190px">Text</b></t-fit></div>`);
  const el = root.querySelector('t-fit'), bk = root.querySelector('#bk');
  await frames(); await el.settled;
  const widths = () => `${bk.style.width}:${bk.getBoundingClientRect().width}`;
  const rest = widths();
  const shapes = {
    'a text write in place': () => { bk.firstChild.data = 'Text!'; },
    'append(" ") on the host': () => { el.append(' '); },
    'a class toggle on the child': () => { bk.classList.toggle('x'); },
  };
  for (const [name, go] of Object.entries(shapes)) {
    const before = c.writes;
    go();
    await el.settled;
    const made = c.writes - before;
    eq([made <= 2, widths()], [true, rest], `${name}: at most two writes, and the earlier verdict kept (${made} writes)`);
    const log = new Set();
    for (let i = 0; i < 6; i++) { await frame(); log.add(`${widths()}:${c.writes}`); }
    eq([log.size, c.writes - before], [1, made], `${name}: no change over six frames`);
  }
});

await test('fit: each trigger refits, and the at-once ones before any frame has passed', async () => {
  const sig = signal(0);
  const c = config('t', { observe: () => [document.querySelector('#o')], when: () => sig.value });
  const root = await mount(`<div class="scope" style="font-size:14px"><div id="hc" style="width:300px"><t-fit id="t" style="display:block"><p>para <span id="s">text</span></p><i id="k" style="display:block;height:10px">k</i></t-fit></div><div id="oc" style="width:200px"><div id="o" style="height:10px"></div></div></div>`);
  const el = root.querySelector('t-fit'), $ = (q) => root.querySelector(q);
  await frames(); await el.settled;
  const refit = async (what, go, { atOnce = false } = {}) => {
    const before = c.calls;
    go();
    if (atOnce) await el.settled; else { await frames(); await el.settled; }
    eq(c.calls > before, true, `${what}${atOnce ? ' (at once)' : ''}: the host is read again`);
    await frames(); await el.settled;
  };
  await refit('the host is resized', () => { $('#hc').style.width = '250px'; });
  await refit('another observed element is resized', () => { $('#oc').style.width = '120px'; });
  await refit('a child is added', () => { el.append(document.createElement('u')); }, { atOnce: true });
  await refit('text is written in place in a nested inline element', () => { $('#s').firstChild.data = 'longer text'; }, { atOnce: true });
  await refit('a class changes on a child', () => { $('#k').classList.toggle('on'); }, { atOnce: true });
  await refit('a style changes on a child', () => { $('#k').style.color = 'red'; }, { atOnce: true });
  await refit('hidden changes on a child', () => { $('#k').hidden = !$('#k').hidden; }, { atOnce: true });
  await refit('a signal read in when() changes', () => { sig.value++; }, { atOnce: true });
  await refit('the document fonts report loadingdone', () => { document.fonts.dispatchEvent(new Event('loadingdone')); });
});

await test('fit: settled covers the mount and a pending fit; a host removed with a fit pending raises no page error', async () => {
  const c = config('m', { read: (el) => lengths(el).width > 100 });
  const root = await mount(`<div class="scope" style="font-size:14px"><div id="hc" style="width:300px"><t-fit id="m" style="display:block">Text</t-fit></div></div>`);
  const el = root.querySelector('t-fit');
  eq([c.calls, wide(el)], [1, true], 'after mount, the verdict is written');
  root.querySelector('#hc').style.width = '60px';
  await frame();
  await el.settled;
  eq(wide(el), false, 'one frame after a container resize, `await settled` has the new verdict');
  // a host removed while its frame is pending
  const errors = [];
  const hear = (e) => { errors.push(e.message); e.preventDefault(); };
  window.addEventListener('error', hear);
  try {
    let k = 0;
    const g = config('g', { box: false, read: () => ++k, write: (el) => { if (!el.isConnected) throw new Error('written after disconnect'); } });
    const gone = await mount(`<div class="scope" style="font-size:14px"><div id="hc" style="width:300px"><t-fit id="g" style="display:block">Text</t-fit></div></div>`);
    await frames();
    const ge = gone.querySelector('t-fit');
    document.fonts.dispatchEvent(new Event('loadingdone'));
    ge.remove();
    const writes = g.writes;
    await frames(); await new Promise((r) => setTimeout(r, 50));
    eq([errors, g.writes], [[], writes], 'nothing is read or written after the host left');
  } finally { window.removeEventListener('error', hear); }
});

await test('fit: a write that changes the host\'s own subtree is read at most twice, and is no trigger; a page write during an async neutral refits', async () => {
  let reads = 0;
  const c = config('w', { read: (el) => { if (++reads > 40) throw new Error('a loop'); return el.textContent.length; }, write: (el) => { el.append('x'); } });
  const root = await mount(`<div class="scope" style="font-size:14px"><t-fit id="w" style="display:block">Text</t-fit></div>`);
  const el = root.querySelector('t-fit');
  await frames(); await el.settled;
  reads = 0;
  el.firstChild.data = 'Longer';
  await el.settled;
  eq(reads <= 2, true, `a trigger reads at most twice (${reads})`);
  const after = reads;
  await frames();
  eq(reads, after, 'and its own writes cause no more reads');
  // an async neutral
  let neutral = 0;
  const n = config('n', { neutral: () => { neutral++; return new Promise((r) => setTimeout(r, 40)); }, read: (el) => el.firstChild.data });
  const nr = await mount(`<div class="scope" style="font-size:14px"><t-fit id="n" style="display:block">Text</t-fit></div>`);
  const ne = nr.querySelector('t-fit');
  await frames(); await ne.settled;
  neutral = 0; n.calls = 0;
  ne.firstChild.data = 'one';
  setTimeout(() => { ne.firstChild.data = 'two'; }, 10);
  await new Promise((r) => setTimeout(r, 5));
  await ne.settled;
  eq([neutral, ne.firstChild.data], [2, 'two'], 'the page wrote while the neutral was pending: it ran again');
  eq(n.calls, 2, 'and read after each');
});

await test('fit: with neutral, write follows every read, a verdict equal to the last one included', async () => {
  // neutral clears the state the read must not see; the verdict (always true) never changes, so only a write after each read sets it again
  const c = config('nw', {
    neutral: () => { document.querySelector('#nw').state('wide', false); },
    read: (el) => el.textContent.length > 0,
    write: (el, v) => { el.state('wide', v); },
  });
  const root = await mount(`<div class="scope" style="font-size:14px"><t-fit id="nw" style="display:block">Text</t-fit></div>`);
  const el = root.querySelector('t-fit');
  await frames(); await el.settled;
  eq([wide(el), c.writes], [true, 1], 'the first verdict is written');
  for (const go of [() => { el.firstChild.data = 'More'; }, () => { el.style.width = '120px'; }]) {
    const before = c.writes;
    go();
    await frames(); await el.settled;
    eq([wide(el), c.writes > before], [true, true], 'the same verdict after a neutral that cleared the state: the state is set again');
  }
});

await test('fit: inline: true refits when an observed child crosses the host (a scroll: no size, no mutation)', async () => {
  const c = config('in', {
    inline: true,
    mutations: null,
    observe: () => [document.querySelector('#ik')],
    // the verdict reads the child against the host's box: it changes only when the host scrolls
    read: (el) => { const k = document.querySelector('#ik').getBoundingClientRect(), h = el.getBoundingClientRect(); return k.left < h.right; },
  });
  const root = await mount(`<div class="scope" style="font-size:14px"><t-fit id="in" style="display:block;width:100px;height:30px;overflow:auto"><div style="width:600px;height:10px;position:relative"><i id="ik" style="position:absolute;top:0;left:300px;width:10px;height:10px"></i></div></t-fit></div>`);
  const el = root.querySelector('t-fit');
  await frames(); await el.settled;
  eq(wide(el), false, 'the child starts outside');
  const before = c.calls;
  el.scrollLeft = 250;
  await frames(); await el.settled;
  eq([c.calls > before, wide(el)], [true, true], 'the child crossed into the host: refit');
});
