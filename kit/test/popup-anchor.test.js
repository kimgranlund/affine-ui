import { anchorPopup, showPopup, hidePopup, onToggle } from '../core/popup.js';
import { eq, test, mount, drive, press, until, raceTimer } from './harness.js';

// ---- popup-anchor: kit/core/popup.js. A popover placed by CSS anchor positioning only; this fixture is the CSS its header asks for. ----
// The gap is the token --control-margin, read from a probe in the same scope; the caps are this fixture's own.
document.head.append(Object.assign(document.createElement('style'), { textContent: `
  .pa-a { position: fixed; top: 60px; left: 40px; width: 120px; height: 30px; margin: 0; padding: 0; border: 0; }
  .pa-p { position-area: bottom span-right; position-try-fallbacks: flip-block; inset: 0; margin: 0; margin-top: var(--control-margin);
    padding: 0; border: 0; width: max-content; max-height: var(--pa-cap, 100px); overflow: auto; }
  .pa-p > div { width: 50px; height: var(--pa-content, 80px); }
  .pa-g { display: block; width: var(--control-margin); height: 0; }
  .pa-s { position: fixed; top: 20px; left: 300px; width: 300px; height: 200px; overflow: auto; }
  .pa-s > div { height: 1000px; position: relative; }
  .pa-s .pa-a { position: absolute; top: 50px; left: 40px; }` }));

const raf = requestAnimationFrame.bind(window);
const frames = () => new Promise((r) => raf(() => raf(r)));
const stage_append = (el) => document.body.append(el);
const near = (a, b) => Math.abs(a - b) < 0.02;
const r = (el) => el.getBoundingClientRect();

const fixture = async (size = 14, attr = 'manual') => {
  const el = await mount(`<div class="scope" style="font-size:${size}px"><i class="pa-g"></i><button class="pa-a">Anchor</button><div class="pa-p" popover="${attr}"><div></div></div></div>`);
  return { el, a: el.querySelector('.pa-a'), p: el.querySelector('.pa-p'), gap: r(el.querySelector('.pa-g')).width };
};

await test('popup-anchor: under its button at 10, 14 and 22px, one --control-margin below, at the start edge', async () => {
  const seen = [];
  for (const size of [10, 14, 22]) {
    const { a, p, gap } = await fixture(size);
    const release = anchorPopup(p, a);
    await showPopup(p);
    await frames();
    const ab = r(a), pb = r(p);
    seen.push([size, gap, near(pb.top, ab.bottom + gap), near(pb.left, ab.left)]);
    release();
  }
  // M = S - F - 1 with S = 2F - 8: 1, 5 and 13.
  eq(seen, [[10, 1, true, true], [14, 5, true, true], [22, 13, true, true]], 'gap is the probe of --control-margin, left edge is the anchor\'s, at each size');
});

await test('popup-anchor: near the bottom of the viewport it flips above, the gap mirrored', async () => {
  const { a, p, gap } = await fixture(14);
  const view = document.documentElement;
  a.style.top = (view.clientHeight - 40) + 'px';
  anchorPopup(p, a);
  await showPopup(p);
  await frames();
  eq([near(r(p).bottom, r(a).top - gap), r(p).height], [true, 80], 'above: its bottom is the anchor\'s top less the gap');
  a.style.top = '60px';
  await frames();
  eq(near(r(p).top, r(a).bottom + gap), true, 'room below again: back under it, with no script');
  // A cap of the area's height less the gap never overflows it, so it never flips: the header's reason for a length cap.
  p.style.setProperty('--pa-cap', 'calc(100% - var(--control-margin))');
  p.style.setProperty('--pa-content', '400px');
  a.style.top = (view.clientHeight - 40) + 'px';
  await frames();
  eq([near(r(p).top, r(a).bottom + gap), near(r(p).bottom, view.clientHeight)], [true, true], 'capped by the area: stays below, squeezed to the edge');
});

await test('popup-anchor: follows its anchor through a scroll with no listener added', async () => {
  const el = await mount('<div class="scope" style="font-size:14px"><i class="pa-g"></i><div class="pa-s"><div><button class="pa-a">In a box</button></div></div><div class="pa-p" popover="manual"><div></div></div></div>');
  const a = el.querySelector('.pa-a'), p = el.querySelector('.pa-p'), box = el.querySelector('.pa-s'), gap = r(el.querySelector('.pa-g')).width;
  // Everything the popup does, from anchoring to a second show, adds no scroll or resize listener, frame or observer.
  const added = [];
  const saved = { add: EventTarget.prototype.addEventListener, raf: window.requestAnimationFrame };
  const kinds = ['ResizeObserver', 'MutationObserver', 'IntersectionObserver', 'PerformanceObserver'];
  const Real = Object.fromEntries(kinds.map((k) => [k, window[k]]));
  const watched = new Set(['scroll', 'scrollend', 'resize']);
  EventTarget.prototype.addEventListener = function (type, ...rest) { if (watched.has(type)) added.push('listener ' + type); return saved.add.call(this, type, ...rest); };
  window.requestAnimationFrame = (...args) => { added.push('frame'); return saved.raf.apply(window, args); };
  for (const k of kinds) if (Real[k]) window[k] = class extends Real[k] { constructor(...args) { super(...args); added.push(k); } };
  let release;
  try {
    release = anchorPopup(p, a);
    await showPopup(p);
    await hidePopup(p);
    await showPopup(p);
    const off = onToggle(p, () => {});
    await frames();
    off();
  } finally {
    EventTarget.prototype.addEventListener = saved.add;
    window.requestAnimationFrame = saved.raf;
    for (const k of kinds) if (Real[k]) window[k] = Real[k];
  }
  eq(added, [], 'anchor, show, hide, show and onToggle add no scroll or resize listener, frame or observer');
  const top = r(p).top;
  box.scrollTop = 30;
  await frames();
  eq([near(top - r(p).top, 30), near(r(p).top, r(a).bottom + gap), near(r(p).left, r(a).left)], [true, true, true], 'a scroll in the box moves the popup with the anchor');
  release();
});

await test('popup-anchor: two popups, each under its own anchor', async () => {
  const el = await mount('<div class="scope" style="font-size:14px"><i class="pa-g"></i><button class="pa-a" id="a1">One</button><button class="pa-a" id="a2" style="left:400px;top:200px">Two</button><div class="pa-p" id="p1" popover="manual"><div></div></div><div class="pa-p" id="p2" popover="manual"><div></div></div></div>');
  const [a1, a2, p1, p2] = ['a1', 'a2', 'p1', 'p2'].map((id) => el.querySelector('#' + id));
  const gap = r(el.querySelector('.pa-g')).width;
  anchorPopup(p1, a1); anchorPopup(p2, a2);
  await Promise.all([showPopup(p1), showPopup(p2)]);
  await frames();
  const under = (p, a) => near(r(p).top, r(a).bottom + gap) && near(r(p).left, r(a).left);
  eq([under(p1, a1), under(p2, a2), p1.style.getPropertyValue('position-anchor') !== p2.style.getPropertyValue('position-anchor')], [true, true, true], 'each under its own, by distinct names');
});

await test('popup-anchor: release restores both elements, the author\'s anchor-name kept, a shared anchor released in either order', async () => {
  const el = await mount('<div class="scope"><style>#ac { anchor-name: --sheet; }</style><button class="pa-a" id="ai" style="anchor-name: --mine">I</button><button class="pa-a" id="ac">C</button><div class="pa-p" id="p1" popover="manual" style="position-anchor: --before"></div><div class="pa-p" id="p2" popover="manual"></div></div>');
  const [ai, ac, p1, p2] = ['ai', 'ac', 'p1', 'p2'].map((id) => el.querySelector('#' + id));
  const name = (x) => x.style.getPropertyValue('anchor-name');
  const pos = (x) => x.style.getPropertyValue('position-anchor');
  const r1 = anchorPopup(p1, ai);
  const kit = pos(p1);
  eq([/^--ui-anchor-\d+$/.test(kit), name(ai)], [true, `--mine, ${kit}`], 'inline author name kept, the kit\'s appended');
  r1();
  eq([name(ai), pos(p1)], ['--mine', '--before'], 'released: both inline values back');
  r1();
  eq([name(ai), pos(p1)], ['--mine', '--before'], 'a second release does nothing');
  // The guard's job: a second call must not count a second user off, or the anchor loses its name under another popup.
  const d1 = anchorPopup(p1, ai), d2 = anchorPopup(p2, ai);
  d1(); d1();
  eq([name(ai) === `--mine, ${pos(p2)}`, pos(p2) !== ''], [true, true], 'a release called twice leaves the anchor named for the popup still on it');
  d2();
  eq([name(ai), pos(p2)], ['--mine', ''], 'the other release then restores');
  // A name from a stylesheet, two popups on one anchor.
  const s1 = anchorPopup(p1, ac), s2 = anchorPopup(p2, ac);
  eq([pos(p1) === pos(p2), name(ac)], [true, `--sheet, ${pos(p2)}`], 'one name per anchor, after the sheet\'s');
  s1();
  eq([name(ac), pos(p1), pos(p2) !== ''], [`--sheet, ${pos(p2)}`, '--before', true], 'first released: the anchor keeps its name for the other');
  s2();
  eq([name(ac), pos(p2), getComputedStyle(ac).getPropertyValue('anchor-name').trim()], ['', '', '--sheet'], 'both released: no inline value, the sheet\'s name alone');
  const t1 = anchorPopup(p2, ai), t2 = anchorPopup(p2, ac);
  t1();
  eq(pos(p2) === name(ac).split(', ').pop(), true, 'anchored again: the earlier release leaves the popup\'s new anchor');
  t2();
  eq([pos(p2), name(ai)], ['', '--mine'], 'all released');
});

await test('popup-anchor: showPopup and hidePopup resolve at toggle, and never hang', async () => {
  const { p } = await fixture(14);
  const log = [];
  p.addEventListener('toggle', (e) => log.push('toggle ' + e.newState));
  const shown = showPopup(p).then(() => log.push('shown'));
  eq([p.matches(':popover-open'), log], [true, []], 'open at once, not yet resolved');
  await shown;
  eq(log, ['toggle open', 'shown'], 'show resolves after its toggle');
  eq(await raceTimer(showPopup(p), 1000), 'settled', 'already open: resolves at once');
  eq(log.length, 2, 'already open: no toggle');
  await hidePopup(p).then(() => log.push('hidden'));
  eq(log.slice(2), ['toggle closed', 'hidden'], 'hide resolves after its toggle');
  eq(await raceTimer(hidePopup(p), 1000), 'settled', 'already closed: resolves at once');
  const veto = (e) => e.preventDefault();
  p.addEventListener('beforetoggle', veto);
  eq(await raceTimer(showPopup(p), 1000), 'settled', 'a cancelled show resolves');
  p.removeEventListener('beforetoggle', veto);
  eq([p.matches(':popover-open'), log.length], [false, 4], 'a cancelled show resolves at once');
  eq(await raceTimer(Promise.all([showPopup(p), hidePopup(p)]), 1000), 'settled', 'show and hide in one task: both settle');
  eq(p.matches(':popover-open'), false, 'show and hide in one task: both settle');
  // The popover attribute removed in the task of the call: Firefox fires no toggle, so both settle without one.
  const q = (await fixture(14)).p;
  eq(await raceTimer((async () => { const w = showPopup(q); q.removeAttribute('popover'); await w; })(), 1000), 'settled', 'show, then the attribute removed: settles');
  q.setAttribute('popover', 'manual');
  await showPopup(q);
  eq(await raceTimer((async () => { const w = hidePopup(q); q.removeAttribute('popover'); await w; })(), 1000), 'settled', 'hide, then the attribute removed: settles');
  const plain = document.createElement('div');
  stage_append(plain);
  let name = '';
  await showPopup(plain).catch((e) => { name = e.name; });
  eq([name, await raceTimer(hidePopup(plain), 1000)], ['NotSupportedError', 'settled'], 'no popover attribute: show rejects, hide resolves at once');
  plain.remove();
  const loose = document.createElement('div');
  loose.popover = 'manual';
  let error = '';
  await showPopup(loose).catch((e) => { error = e.name; });
  eq([error, await raceTimer(hidePopup(loose), 1000)], ['InvalidStateError', 'settled'], 'not in a document: show rejects with the browser\'s error, hide resolves at once');
});

await test('popup-anchor: onToggle hears the browser\'s own light dismiss, by a press outside and by Escape', async () => {
  const { a, p } = await fixture(14, 'auto');
  anchorPopup(p, a);
  const heard = [];
  const off = onToggle(p, (open, event) => heard.push([open, event.newState]));
  await showPopup(p);
  await drive([{ click: [5, window.innerHeight - 5] }]);
  await frames();
  await until(() => heard.length === 2, 1000);
  eq([p.matches(':popover-open'), heard], [false, [[true, 'open'], [false, 'closed']]], 'a trusted press outside closes it, and it is heard');
  await showPopup(p);
  await press('Escape');
  await until(() => heard.length === 4, 1000);
  eq([p.matches(':popover-open'), heard.length, heard[3]], [false, 4, [false, 'closed']], 'Escape closes it, and it is heard');
  off();
  await showPopup(p);
  await hidePopup(p);
  eq(heard.length, 4, 'off: no more calls');
});
