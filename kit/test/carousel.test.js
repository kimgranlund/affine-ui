// Tests of ui-carousel (kit/components/carousel), the APG tabbed carousel with no rotation (docs/loops/parity/plan.md, F3).
// Three slides, so a key or a scroll that goes the wrong way, or wraps when it should stop, lands on a slide the right one does not. Trusted input, through drive.
// A hand scroll is a script's scrollBy on the slides part: a scroll event carries no trusted mark, so it is the same thing to the element.
import '../components/carousel/carousel.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press, stage, wait, until, raceTimer } from './harness.js';
import { nameOf } from './conformance.js';
import { signal } from '../core/signals.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';

const S = [['a', 'First'], ['b', 'Second'], ['c', 'Third']];
const slides = (items = S, extra = {}) => items.map(([v, t]) => `<figure value="${v}"${extra[v] ?? ''}><p>${t}</p></figure>`).join('');
const carousel = (attrs = ' value="a"', { items = S, extra = {}, width = '30em' } = {}) => `<div style="width:${width}"><ui-carousel aria-label="Photos"${attrs}><div data-part="slides">${slides(items, extra)}</div></ui-carousel></div>`;
const root = (wrap) => wrap.firstElementChild;
const part = (el, n) => el.querySelector(`:scope > [data-part="${n}"]`);
const picks = (el) => [...part(el, 'picker').querySelectorAll(':scope > [role="tab"]')];
const slideOf = (el, v) => el.querySelector(`:scope > [data-part="slides"] > [value="${v}"]`);
const offset = (el, slide) => { const s = part(el, 'slides'), b = s.getBoundingClientRect(), r = slide.getBoundingClientRect(); return getComputedStyle(s).direction === 'rtl' ? r.right - (b.left + s.clientLeft + s.clientWidth) : r.left - (b.left + s.clientLeft); };
/** The value of the slide at the start of the slides part: what a person sees. */
const seen = (el) => { let best = null, d = Infinity; for (const s of part(el, 'slides').children) { if (s.hidden) continue; const o = Math.abs(offset(el, s)); if (o < d) { d = o; best = s; } } return best?.getAttribute('value'); };
const shape = (el) => ({
  value: el.value,
  picked: picks(el).filter((p) => p.getAttribute('aria-selected') === 'true').map((p) => document.getElementById(p.getAttribute('aria-controls')).getAttribute('value')),
  live: [...part(el, 'slides').children].filter((s) => !s.inert).map((s) => s.getAttribute('value')),
  seen: seen(el),
  stop: [...el.querySelectorAll(':scope > [data-part="prev"], :scope > [data-part="next"], :scope > [data-part="picker"] > [role="tab"]')].filter((p) => p.tabIndex === 0).map((p) => p.getAttribute('role') === 'tab' ? `pick:${picks(el).indexOf(p)}` : p.getAttribute('data-part')),
});
const at = (v, i) => ({ value: v, picked: [v], live: [v], seen: v, stop: ['prev', 'next', `pick:${i}`].sort((a, b) => ['prev', 'pick:0', 'pick:1', 'pick:2', 'next'].indexOf(a) - ['prev', 'pick:0', 'pick:1', 'pick:2', 'next'].indexOf(b)) });
const log = (el) => { const l = []; for (const t of [BEFORECHANGE, 'input', 'change']) el.addEventListener(t, (e) => { if (e.target === el) l.push(t === BEFORECHANGE ? [t, e.detail.value, e.detail.reason] : [t]); }); return l; };
const token = (at_, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at_.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** A hand scroll to a slide: the slides part moves by script, at once, and the settle is awaited (the scrollend event, or the quiet after it in an engine without one). */
const hand = async (el, v) => {
  await wait(60);
  const s = part(el, 'slides'), end = new Promise((r) => s.addEventListener('scrollend', r, { once: true }));
  s.scrollBy({ left: offset(el, slideOf(el, v)), behavior: 'instant' });
  await Promise.race([end, wait(1500)]);
  await el.settled;
};
// A smooth scroll takes 300 to 500 ms to end in every engine and most tests wait for one; they ask for reduced motion (the element then scrolls at once), and the tests that
// prove the smooth path run inside smoothly(), which gives the real matchMedia back. The window's own function is restored when the file is done.
const realMatchMedia = window.matchMedia;
const calm = (q) => { const m = realMatchMedia.call(window, q); return /prefers-reduced-motion/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m; };
window.matchMedia = calm;
const smoothly = async (fn) => { window.matchMedia = realMatchMedia; try { await fn(); } finally { window.matchMedia = calm; } };
const settle = async (el) => { await el.settled; await wait(0); await el.settled; };

const LET = 'abcdefghijkl'.split('');
const many = (n) => LET.slice(0, n).map((v) => [v, `Slide ${v}`]);
/** n slides, each w wide (so the last ones cannot reach the inline-start edge). */
const wide = (n, w, attrs = ' value="a"', width = '30em') => carousel(attrs, { items: many(n), width, extra: Object.fromEntries(many(n).map(([v]) => [v, ` style="width:${w}"`])) });
/** Past the settle, and past the scrollend a frame or more behind it. */
// Not a fixed wait: the slides part must be idle for min(ms, IDLE) ms, so a scroll or scrollend that arrives late (a smooth glide, a frame behind) puts it off again.
// IDLE is the element's own quiet (120 ms, `QUIET` in carousel.js) and a margin; `ms` stays the bound a call may ask for less than.
const IDLE = 150;
const quiet = async (el, ms = 200) => {
  await settle(el);
  const slides = part(el, 'slides'), idle = Math.min(ms, IDLE);
  let last = performance.now();
  const bump = () => { last = performance.now(); };
  slides.addEventListener('scroll', bump); slides.addEventListener('scrollend', bump);
  try { while (performance.now() - last < idle) await wait(10); } finally { slides.removeEventListener('scroll', bump); slides.removeEventListener('scrollend', bump); }
  await settle(el);
};
/** The beforechange events as [value, reason]. */
const bc = (l) => l.filter((x) => x[0] === BEFORECHANGE).map((x) => x.slice(1));
const changes = (l) => l.filter((x) => x[0] === 'change').length;
const NARROW = [['60%', 4], ['33.3333%', 6]];

await test('ui-carousel geometry at 10, 14 and 22px: the controls H square, a pick a slot, the row one margin under the slides, the dot half an icon', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:40em">${carousel()}</div>`);
    const el = wrap.querySelector('ui-carousel');
    const H = token(wrap, '--control-height'), M = token(wrap, '--control-margin'), Z = token(wrap, '--control-slot'), I = token(wrap, '--control-icon-md'), B = token(wrap, '--control-border');
    const prev = part(el, 'prev').getBoundingClientRect(), next = part(el, 'next').getBoundingClientRect(), s = part(el, 'slides').getBoundingClientRect(), e = el.getBoundingClientRect();
    const pk = picks(el)[0].getBoundingClientRect(), dot = getComputedStyle(picks(el)[0], '::before');
    near(prev.width, H, `${f}px: prev is H wide`); near(prev.height, H, `${f}px: prev is H tall`);
    near(next.width, H, `${f}px: next is H wide`);
    near(prev.top - s.bottom, M, `${f}px: the controls one margin under the slides`);
    near(pk.width, Z, `${f}px: a pick is a slot wide`); near(pk.height, Z, `${f}px: a pick is a slot tall`);
    near(parseFloat(dot.width), I / 2, `${f}px: the dot is half an icon`);
    near(parseFloat(getComputedStyle(part(el, 'prev')).borderTopWidth), B, `${f}px: the control's edge is one border`);
    near(s.width, e.width, `${f}px: the slides span the element`);
    near(slideOf(el, 'b').getBoundingClientRect().width, s.width, `${f}px: a slide is the width of the slides part`);
    near(prev.left, e.left, `${f}px: prev at the start`); near(e.right, next.right, `${f}px: next at the end`);
    near(part(el, "prev").querySelector("svg").getBoundingClientRect().width, token(wrap, "--control-icon-sm"), `${f}px: the caret is a small icon`);
  }
});

await test('ui-carousel: roles, names, ids; the live region; the slides not shown are inert', async () => {
  const el = root(await mount(carousel(' value="b"')));
  eq([el.internals.role, el.internals.ariaRoleDescription, el.getAttribute('aria-label')], ['group', 'carousel', 'Photos'], 'a named group, a carousel');
  const sl = part(el, 'slides');
  eq([sl.getAttribute('aria-live'), sl.getAttribute('tabindex')], ['polite', '-1'], 'live, and not its own tab stop');
  eq([part(el, 'prev').getAttribute('role'), part(el, 'prev').getAttribute('aria-label'), part(el, 'next').getAttribute('aria-label'), part(el, 'picker').getAttribute('role')], ['button', 'Previous slide', 'Next slide', 'tablist'], 'the created parts');
  eq([...el.children].map((c) => c.getAttribute('data-part')), ['slides', 'prev', 'picker', 'next'], 'created after the slides, in tab order');
  for (const [i, [v]] of S.entries()) {
    const sd = slideOf(el, v), p = picks(el)[i];
    eq([sd.getAttribute('role'), sd.getAttribute('aria-roledescription'), p.getAttribute('role'), p.getAttribute('aria-controls') === sd.id && !!sd.id, sd.getAttribute('aria-label'), p.getAttribute('aria-label')], ['tabpanel', 'slide', 'tab', true, `Slide ${i + 1}`, `Slide ${i + 1}`], `${v}: slide, pick and wiring`);
  }
  eq(shape(el), at('b', 1), 'b selected, the others inert, one stop in the picker');
  await settle(el);
  eq(seen(el), 'b', 'the slides part is scrolled to b on connect');
});

await test('ui-carousel: the author\'s own words stay: a slide\'s role and label, the live region, the controls\' names', async () => {
  const el = root(await mount(`<div style="width:30em"><ui-carousel aria-label="P" value="a"><div data-part="slides" aria-live="off" tabindex="0"><figure value="a" role="group" aria-label="Alpha">A</figure><figure value="b" inert>B</figure></div><span data-part="prev" aria-label="Back"></span></ui-carousel></div>`));
  await el.settled;
  const a = slideOf(el, 'a'), b = slideOf(el, 'b');
  eq([part(el, 'slides').getAttribute('aria-live'), part(el, 'slides').getAttribute('tabindex'), a.getAttribute('role'), a.hasAttribute('aria-labelledby'), picks(el)[0].getAttribute('aria-label'), part(el, 'prev').getAttribute('aria-label')], ['off', '0', 'group', false, 'Alpha', 'Back'], 'none overwritten');
  eq([a.inert, b.inert], [false, true], 'a selected, b inert');
  el.value = 'b'; await settle(el);
  eq([a.inert, b.inert], [true, true], 'b selected: its own inert (the author\'s) is left alone, a is the kit\'s');
  el.value = 'a'; await settle(el);
  eq([b.inert, a.inert], [true, false], 'back to a: the author\'s inert on b stays, the kit takes its own off a');
});

await test('ui-carousel: Next and Previous go one slide, reason item-press, and stop at the ends, keeping focus', async () => {
  const el = root(await mount(carousel()));
  const l = log(el), errors = [];
  window.addEventListener('error', (e) => { errors.push(e.message); e.preventDefault(); });
  eq([part(el, 'prev').getAttribute('aria-disabled'), part(el, 'next').getAttribute('aria-disabled')], ['true', null], 'the first slide: prev is dead');
  await drive([{ click: mid(part(el, 'next')) }]); await settle(el);
  eq(shape(el), at('b', 1), 'a click on next: b');
  part(el, 'next').focus();
  await press('Enter'); await settle(el);
  eq([shape(el), part(el, 'next').getAttribute('aria-disabled'), l.filter((x) => x[0] === BEFORECHANGE)], [{ ...at('c', 2) }, 'true', [[BEFORECHANGE, 'b', 'item-press'], [BEFORECHANGE, 'c', 'item-press']]], 'Enter on next: c, the last');
  eq(document.activeElement === part(el, 'next'), true, 'focus stays on the control that went dead');
  const n = l.length;
  await press('Enter'); await press('Space'); await drive([{ click: mid(part(el, 'next')) }]); await settle(el);
  eq([l.length, el.value, errors], [n, 'c', []], 'at the end next does nothing, proposes nothing and throws nothing');
  part(el, 'prev').focus();
  await press('Space'); await settle(el);
  eq([shape(el), l.at(-1)], [at('b', 1), ['change']], 'Space on prev: b');
});

await test('ui-carousel: Right, Left, Home and End on the picker select and stop at the ends, one change each, reason list-navigation', async () => {
  const el = root(await mount(carousel()));
  const l = log(el);
  picks(el)[0].focus();
  await press('ArrowLeft'); await settle(el);
  eq([shape(el), l.length], [at('a', 0), 0], 'Left on the first pick: nothing, no wrap');
  await press('ArrowRight'); await settle(el);
  eq(shape(el), at('b', 1), 'Right: b');
  await press('ArrowRight'); await press('ArrowRight'); await settle(el);
  eq([shape(el), l.filter((x) => x[0] === BEFORECHANGE).map((x) => x.slice(1))], [at('c', 2), [['b', 'list-navigation'], ['c', 'list-navigation']]], 'Right twice: c once more is no wrap');
  await press('Home'); await settle(el);
  eq(shape(el), at('a', 0), 'Home');
  await press('End'); await settle(el);
  eq([shape(el), document.activeElement === picks(el)[2]], [at('c', 2), true], 'End, and focus is on the pick');
});

await test('ui-carousel: under rtl, Left selects the next slide and Right the previous; the slides scroll the other way', async () => {
  const el = root(await mount(`<div dir="rtl">${carousel()}</div>`).then((w) => w.firstElementChild));
  picks(el)[0].focus();
  await press('ArrowLeft'); await settle(el);
  eq(shape(el), at('b', 1), 'Left: the next');
  eq(seen(el), 'b', 'and b is at the inline start of the rtl scroller');
  await press('ArrowRight'); await settle(el);
  eq(shape(el), at('a', 0), 'Right: the previous');
  await drive([{ click: mid(part(el, 'next')) }]); await settle(el);
  eq(shape(el), at('b', 1), 'next goes to b under rtl as well');
});

await test('ui-carousel: three quick Nexts give three changes, and the settle adds none', async () => {
  await smoothly(async () => {
  const el = root(await mount(carousel(' value="a"', { items: [...S, ['d', 'Fourth'], ['e', 'Fifth']] })));
  const l = log(el);
  part(el, 'next').focus();
  await drive([{ press: 'Enter' }, { press: 'Enter' }, { press: 'Enter' }]);
  await settle(el); await wait(120); await settle(el);
  eq([l.filter((x) => x[0] === BEFORECHANGE).map((x) => x[1]), el.value, seen(el)], [['b', 'c', 'd'], 'd', 'd'], 'b, c, d and nothing after the scroll came to rest');
  eq(l.filter((x) => x[0] === 'change').length, 3, 'three change events');
  });
});

await test('ui-carousel: a hand scroll that settles on another slide proposes it once, reason drag; a second settle there is no change', async () => {
  const el = root(await mount(carousel()));
  const l = log(el);
  await hand(el, 'c');
  eq([shape(el), l], [at('c', 2), [[BEFORECHANGE, 'c', 'drag'], ['input'], ['change']]], 'one proposal, input and change');
  part(el, 'slides').scrollBy({ left: 1, behavior: 'instant' }); await wait(200); await el.settled;
  eq([el.value, l.length], ['c', 3], 'a settle on the selected slide proposes nothing');
  await hand(el, 'a');
  eq([el.value, l.filter((x) => x[0] === 'change').length], ['a', 2], 'and back');
});

await test('ui-carousel: a refused hand scroll puts the scroll back and proposes nothing more; disabled, the same', async () => {
  const el = root(await mount(carousel()));
  const l = log(el); let refuse = true;
  el.addEventListener(BEFORECHANGE, (e) => { if (refuse) e.preventDefault(); });
  await hand(el, 'b'); await settle(el);
  await until(() => seen(el) === 'a');
  eq([shape(el), l], [at('a', 0), [[BEFORECHANGE, 'b', 'drag']]], 'refused: still a, scrolled back, one beforechange');
  refuse = false; el.disabled = true; await el.settled;
  await hand(el, 'c'); await settle(el); await until(() => seen(el) === 'a');
  eq([el.value, seen(el), l.length], ['a', 'a', 1], 'disabled: no proposal, scrolled back');
});

await test('ui-carousel: a property write fires nothing and scrolls; the actions, and a value no slide has', async () => {
  const el = root(await mount(carousel()));
  const l = log(el);
  el.value = 'c'; await settle(el);
  await until(() => seen(el) === 'c');
  eq([shape(el).picked, seen(el), l.length], [['c'], 'c', 0], 'a property write scrolls and fires nothing');
  eq([el.select('b'), el.value, el.select('b'), el.setValue('Slide 2'), el.setValue('Slide 3'), el.value, el.select('zz')], [true, 'b', false, false, true, 'c', false], 'select, setValue by value or label');
  el.value = 'zz'; await settle(el);
  eq([el.value, shape(el).picked], ['a', ['a']], 'a value no slide has: the first');
  el.disabled = true; await el.settled;
  eq([el.select('b'), el.setValue('Slide 3')], [false, false], 'disabled: the actions refuse');
});

await test('ui-carousel: a hidden slide is never selected, picked, reached or a pick; by hidden, a class, a style, visibility or a hidden wrapper', async () => {
  document.head.append(Object.assign(document.createElement('style'), { id: 'gone', textContent: '.gone { display: none }' }));
  try {
    for (const [how, extra] of [['hidden', ' hidden'], ['class', ' class="gone"'], ['style', ' style="display:none"'], ['visibility', ' style="visibility:hidden"']]) {
      const el = root(await mount(carousel(' value="b"', { extra: { b: extra } })));
      await settle(el);
      eq([shape(el).value, picks(el).length, el.items().map((i) => i.value)], ['a', 2, ['a', 'c']], `${how}: value names a hidden slide: the first drawn is selected; two picks`);
      part(el, 'next').focus(); await press('Enter'); await settle(el);
      eq([el.value, el.select('b'), el.setValue('Second')], ['c', false, false], `${how}: next passes it; the actions refuse it`);
      picks(el)[1].focus(); await press('ArrowLeft'); await settle(el);
      eq([el.value, picks(el).length], ['a', 2], `${how}: Left on the picker passes it`);
    }
    const wrapped = root(await mount(`<div style="width:30em"><ui-carousel aria-label="W" value="b"><div data-part="slides"><figure value="a">a</figure><div hidden><figure value="b">b</figure></div><figure value="c">c</figure></div></ui-carousel></div>`));
    await settle(wrapped);
    eq([wrapped.value, picks(wrapped).length], ['a', 2], 'a slide the part holds inside a hidden element is not a slide of its own: its wrapper is the hidden slide');
    const el = root(await mount(carousel(' value="a"')));
    slideOf(el, 'a').hidden = true; await settle(el);
    eq([el.value, shape(el).picked, shape(el).stop.includes('pick:0'), picks(el).length], ['b', ['b'], true, 2], 'the selected slide hidden: the first drawn is selected');
    slideOf(el, 'b').className = 'gone'; await settle(el);
    eq([el.value, picks(el).length], ['c', 1], 'a class hides another');
  } finally { document.getElementById('gone')?.remove(); }
});

await test('ui-carousel: slides added and removed after connect; the picker, the selection and the scroll follow', async () => {
  const el = root(await mount(carousel(' value="d"')));
  eq([el.value, picks(el).length], ['a', 3], 'value d has no slide yet: the first');
  part(el, 'slides').insertAdjacentHTML('beforeend', '<figure value="d"><p>Fourth</p></figure>'); await settle(el);
  await until(() => seen(el) === 'd');
  eq([shape(el).picked, picks(el).length, slideOf(el, 'd').id !== '', seen(el)], [['d'], 4, true, 'd'], 'the new slide matches the kept value: selected, picked, scrolled to');
  slideOf(el, 'd').remove(); await settle(el);
  await until(() => seen(el) === 'a');
  eq([el.value, picks(el).length, shape(el).live], ['a', 3, ['a']], 'the selected slide removed: the first left');
  const late = root(await mount('<div style="width:30em"><ui-carousel aria-label="Late" value="b"></ui-carousel></div>'));
  late.insertAdjacentHTML('beforeend', `<div data-part="slides">${slides()}</div>`); await settle(late);
  eq([shape(late).picked, part(late, 'slides').getAttribute('aria-live'), picks(late).length], [['b'], 'polite', 3], 'the slides part arriving after connect');
});

await test('ui-carousel: a control inside a slide that is not shown cannot be reached by Tab; the shown slide\'s can', async () => {
  const wrap = await mount(`<div style="width:30em"><span tabindex="0" id="before">B</span><ui-carousel aria-label="C" value="a"><div data-part="slides"><figure value="a"><span tabindex="0" id="x">x</span></figure><figure value="b"><span tabindex="0" id="y">y</span></figure></div></ui-carousel></div>`);
  const el = wrap.querySelector('ui-carousel'); await settle(el);
  eq([document.getElementById('y').matches(':focus-visible'), (document.getElementById('y').focus(), document.activeElement.id)], [false, ''], 'a script cannot focus into an inert slide');
  wrap.querySelector('#before').focus();
  const order = [];
  for (let i = 0; i < 4; i++) { await press('Tab'); order.push(document.activeElement.getAttribute('data-part') ?? (document.activeElement.getAttribute('role') === 'tab' ? 'pick' : document.activeElement.id)); }
  eq(order, ['x', 'prev', 'pick', 'next'], 'Tab: x, prev, the pick, next');
  eq(order.includes('y'), false, 'never y');
  el.value = 'b'; await settle(el);
  eq([document.getElementById('y').closest('[inert]'), document.getElementById('x').closest('[inert]') !== null], [null, true], 'the other way once b is selected');
});

await test('ui-carousel: disabled, no tab stop among its controls; keys, clicks and actions do nothing', async () => {
  const wrap = await mount(carousel(' value="a" disabled'));
  const el = root(wrap), l = log(el);
  eq([shape(el).stop, part(el, 'next').getAttribute('aria-disabled'), el.matches(':state(disabled)'), getComputedStyle(part(el, 'slides')).overflowX], [[], 'true', true, 'hidden'], 'no stop; dead controls; no hand scroll');
  await drive([{ click: mid(part(el, 'next')) }, { click: mid(picks(el)[2]) }]);
  picks(el)[0].focus(); await press('ArrowRight', 'End');
  await settle(el);
  eq([el.value, l], ['a', []], 'nothing moved, nothing heard');
  el.disabled = false; await settle(el);
  eq(shape(el).stop, at('a', 0).stop, 'enabled again: the stops are back');
});

await test('ui-carousel: reduced motion scrolls at once; otherwise smoothly, and `settled` waits for it', async () => {
  await smoothly(async () => {
  const el = root(await mount(carousel()));
  const sl = part(el, 'slides'), real = sl.scrollBy.bind(sl), used = [];
  sl.scrollBy = (o) => { used.push(o.behavior); return real(o); };
  const media = window.matchMedia;
  try {
    el.select('b'); await el.settled;
    eq([used, seen(el)], [['smooth'], 'b'], 'by default smooth, and settled waits until b is at the start');
    window.matchMedia = (q) => ({ ...media.call(window, q), matches: /reduce/.test(q) });
    used.length = 0;
    el.select('c'); await el.settled;
    eq([used, seen(el)], [['instant'], 'c'], 'reduced motion: at once');
  } finally { window.matchMedia = media; delete sl.scrollBy; }
  });
});

await test('ui-carousel: a resize keeps the selected slide at the start', async () => {
  const wrap = await mount(carousel(' value="c"'));
  const el = root(wrap); await settle(el);
  eq(seen(el), 'c', 'c first');
  wrap.style.width = '20em'; await wait(100); await settle(el);
  eq([seen(el), Math.abs(offset(el, slideOf(el, 'c'))) < 1], ['c', true], 'narrower: still c, at the start');
  const late = await mount(`<div style="display:none">${carousel(' value="c"')}</div>`);
  const lel = late.querySelector('ui-carousel'); await settle(lel);
  late.style.display = ''; await wait(150); await settle(lel);
  eq([seen(lel), Math.abs(offset(lel, slideOf(lel, 'c'))) < 1], ['c', true], 'connected with no layout, then shown: c is at the start');
});

await test('ui-carousel: slides that are custom elements, defined before or after the carousel: their properties are never read, only their attributes', async () => {
  const markup = '<div style="width:30em"><ui-carousel aria-label="U" value="b"><div data-part="slides"><x-slide-late value="a">a</x-slide-late><x-slide-late value="b">b</x-slide-late><x-slide-late value="c">c</x-slide-late></div></ui-carousel></div>';
  const el = root(await mount(markup)); await settle(el);
  eq([el.value, picks(el).length], ['b', 3], 'before the slides are defined: b');
  customElements.define('x-slide-late', class extends HTMLElement { get value() { return 'wrong'; } set value(v) {} get hidden() { return true; } set hidden(v) {} });
  await settle(el);
  slideOf(el, 'a').setAttribute('class', 'k'); await settle(el);
  eq([el.value, picks(el).length, shape(el).picked], ['b', 3, ['b']], 'after they are defined, and the carousel looks again: the same, read from the attributes');
  const later = root(await mount(markup)); await settle(later);
  eq([later.value, picks(later).length, shape(later).picked], ['b', 3, ['b']], 'defined before the carousel connects: the same');
});

await test('ui-carousel: defined before or after the page\'s own parts, reconnected: one set of parts', async () => {
  const el = root(await mount(carousel()));
  const wrap = el.parentElement; el.remove(); wrap.append(el); await settle(el);
  eq([el.querySelectorAll(':scope > [data-part="prev"]').length, el.querySelectorAll(':scope > [data-part="picker"]').length, picks(el).length], [1, 1, 3], 'one prev, one picker, three picks after a reconnect');
  await drive([{ click: mid(part(el, 'next')) }]); await settle(el);
  eq(el.value, 'b', 'and one click is one step (no second listener)');
});

await test('ui-carousel: hidden, the element draws nothing; an agent finds it by its name and selects a slide', async () => {
  const { createAgent } = await import('../core/agent.js');
  const el = root(await mount(carousel()));
  const agent = createAgent();
  const seenBy = agent.snapshot().find((c) => c.component === 'carousel');
  eq([seenBy?.label, seenBy?.value], ['Photos', 'a'], 'snapshot: its name and value');
  const r = await agent.act({ steps: [{ ref: 'Photos', action: 'setValue', args: ['Slide 3'] }] });
  await el.settled;
  eq([r.ok, el.value], [true, 'c'], 'acted on by name');
  el.hidden = true;
  eq([getComputedStyle(el).display, el.getBoundingClientRect().height], ['none', 0], 'hidden');
});

await test('ui-carousel: a held Enter or Space on next gives one step, not one per repeat', async () => {
  const el = root(await mount(carousel(' value="a"', { items: [...S, ['d', 'Fourth']] })));
  const l = log(el), next = part(el, 'next'), fire = (type, k, repeat) => next.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true, repeat }));
  fire('keydown', 'Enter', false); fire('keydown', 'Enter', true); fire('keydown', 'Enter', true); fire('keyup', 'Enter', false);
  await settle(el);
  eq([el.value, l.filter((x) => x[0] === BEFORECHANGE).length], ['b', 1], 'Enter held: one step');
  fire('keydown', ' ', false); fire('keydown', ' ', true); fire('keydown', ' ', true); await settle(el);
  eq(el.value, 'b', 'Space held: nothing until it is released');
  fire('keyup', ' ', false); await settle(el);
  eq([el.value, l.filter((x) => x[0] === BEFORECHANGE).length], ['c', 2], 'released: one step');
});

await test('ui-carousel: a scroll nobody can make does not hold `settled`: hidden, no layout, or already as far as the part scrolls', async () => {
  await smoothly(async () => {
    const el = root(await mount(carousel())); await settle(el);
    el.hidden = true;
    const t0 = performance.now();
    el.select('b'); await el.settled;
    eq([el.value, performance.now() - t0 < 500], ['b', true], 'select() on a hidden carousel settles at once');
    const far = root(await mount(wide(6, '33.3333%', ' value="d"'))); await quiet(far);
    const t1 = performance.now();
    far.select('e'); await far.settled;
    eq([far.value, performance.now() - t1 < 500], ['e', true], 'e cannot reach the start: the part is already as far as it goes, and settled does not wait out the cap');
  });
});

await test('ui-carousel: a smooth scroll cut short elsewhere ends, and the slide it stopped at is proposed once, reason drag', async () => {
  await smoothly(async () => {
  const el = root(await mount(carousel(' value="a"', { items: [...S, ['d', 'Fourth'], ['e', 'Fifth']] }))); await settle(el);
  const l = log(el), sl = part(el, 'slides');
  // The element's cap on a scroll of its own is 1.5 s (CAP): the one wait that ends this scroll. Shortened here to 250 ms for the page's timers, so the test proves the cap and does not sit through it.
  const realSet = window.setTimeout;
  window.setTimeout = (f, ms, ...a) => realSet(f, ms === 1500 ? 250 : ms, ...a);
  try {
    el.select('e');
    await wait(30);
    sl.scrollTo({ left: sl.clientWidth, behavior: 'instant' });
    eq(await raceTimer(el.settled, 4000), 'settled', 'settled resolves though the target was never reached');
  } finally { window.setTimeout = realSet; }
  await wait(100);
  eq([el.value, seen(el), l.filter((x) => x[0] === BEFORECHANGE).map((x) => x.slice(1))], ['b', 'b', [['e', 'imperative'], ['b', 'drag']]], 'the stop at b is the person\'s: one drag proposal');
  });
});

await test('ui-carousel: under rtl a slide narrower than the part is brought to the inline-start (right) edge, not the left one', async () => {
  await smoothly(async () => {
  const wrap = await mount(`<div dir="rtl">${carousel(' value="a"', { items: [...S, ['d', 'Fourth']], extra: { a: ' style="width:60%"', b: ' style="width:60%"', c: ' style="width:60%"', d: ' style="width:60%"' } })}</div>`);
  const el = wrap.querySelector('ui-carousel'), sl = part(el, 'slides'); await settle(el);
  el.select('b'); await el.settled; await wait(100);
  const b = slideOf(el, 'b').getBoundingClientRect(), p = sl.getBoundingClientRect();
  near(b.right, p.right, 'b\'s right edge meets the part\'s right edge');
  eq(seen(el), 'b', 'b is at the start');
  });
});

await test('ui-carousel: a settle that is not at the target of our own scroll is ignored: no proposal, and `settled` keeps waiting', async () => {
  await smoothly(async () => {
  const el = root(await mount(carousel(' value="a"'))); await settle(el);
  const l = log(el), sl = part(el, 'slides');
  el.select('c');
  await wait(0);
  const mid_ = Math.abs(offset(el, slideOf(el, 'c')));
  eq(mid_ > 1, true, 'the smooth scroll to c is under way');
  sl.dispatchEvent(new Event('scrollend'));
  eq([l.filter((x) => x[0] === BEFORECHANGE).length, await raceTimer(el.settled, 20)], [1, 'timer'], 'the stray settle proposed nothing, and settled is still pending');
  await el.settled; await wait(100);
  eq([el.value, seen(el), l.filter((x) => x[0] === BEFORECHANGE).length], ['c', 'c', 1], 'the scroll ends at c with the one proposal');
  });
});

await test('ui-carousel: slides narrower than the part, reduced motion: next, keys, a pick and select reach the last slide with one change each, and nothing is proposed after', async () => {
  for (const [w, n] of NARROW) {
    const el = root(await mount(wide(n, w))); await quiet(el);
    const l = log(el), last = LET[n - 1], want = [];
    part(el, 'next').focus();
    for (let i = 1; i < n; i++) { await press('Enter'); await quiet(el); want.push([LET[i], 'item-press']); }
    eq([el.value, bc(l), changes(l), part(el, 'next').getAttribute('aria-disabled')], [last, want, n - 1, 'true'], `${w}: next, to the last, which reads dead`);
    el.select('a'); await quiet(el); el.select(last); await quiet(el);
    want.push(['a', 'imperative'], [last, 'imperative']);
    eq([el.value, bc(l), shape(el).picked], [last, want, [last]], `${w}: select('a') then select('${last}')`);
    picks(el)[n - 1].focus(); await press('Home'); await quiet(el); await press('End'); await quiet(el);
    want.push(['a', 'list-navigation'], [last, 'list-navigation']);
    eq([el.value, bc(l)], [last, want], `${w}: Home and End`);
    await drive([{ click: mid(picks(el)[0]) }]); await quiet(el); await drive([{ click: mid(picks(el)[n - 1]) }]); await quiet(el);
    want.push(['a', 'item-press'], [last, 'item-press']);
    eq([el.value, bc(l), changes(l)], [last, want, want.length], `${w}: a pick on the first and on the last`);
  }
});

await test('ui-carousel: slides narrower than the part, smooth: select the last, back, then next, one change each and the value stays; the end reads dead', async () => {
  await smoothly(async () => {
    for (const [w, n] of NARROW) {
      const el = root(await mount(wide(n, w))); await quiet(el);
      const l = log(el), last = LET[n - 1], prior = LET[n - 2];
      el.select(last); await quiet(el, 300);
      eq([el.value, bc(l), part(el, 'next').getAttribute('aria-disabled')], [last, [[last, 'imperative']], 'true'], `${w}: select('${last}') is one change, and the value stays`);
      el.select('a'); await quiet(el, 300);
      el.select(prior); await quiet(el, 300);
      part(el, 'next').focus(); await press('Enter'); await quiet(el, 300);
      eq([el.value, bc(l), changes(l), part(el, 'next').getAttribute('aria-disabled')], [last, [[last, 'imperative'], ['a', 'imperative'], [prior, 'imperative'], [last, 'item-press']], 4, 'true'], `${w}: next from the one before the last`);
    }
  });
});

await test('ui-carousel: a hand scroll over slides narrower than the part: the slide nearest the start, and at the end of the scroll the last slide when it is fully in view', async () => {
  const el = root(await mount(wide(4, '60%'))); await quiet(el);
  const l = log(el), sl = part(el, 'slides');
  await hand(el, 'c'); await quiet(el);
  eq([el.value, bc(l)], ['c', [['c', 'drag']]], 'to c: c');
  sl.scrollBy({ left: 10000, behavior: 'instant' }); await quiet(el, 300);
  eq([el.value, bc(l)], ['d', [['c', 'drag'], ['d', 'drag']]], 'to the end: d, the last, which is fully in view though c is nearer the start');
  sl.dispatchEvent(new Event('scrollend')); await quiet(el, 100);
  eq([el.value, bc(l).length], ['d', 2], 'a settle where we left the part is nobody\'s scroll');
  const six = root(await mount(wide(6, '33.3333%', ' value="e"'))); await quiet(six);
  const l6 = log(six);
  eq([six.value, seen(six)], ['e', 'd'], 'e is selected though the part cannot put it at the start (d is)');
  part(six, 'slides').dispatchEvent(new Event('scrollend')); await quiet(six, 100);
  eq([six.value, bc(l6)], ['e', []], 'a settle where we left the part at its end: still e, nothing proposed');
  part(six, 'slides').scrollBy({ left: -part(six, 'slides').clientWidth, behavior: 'instant' }); await quiet(six, 300);
  eq([six.value, bc(l6)], ['a', [['a', 'drag']]], 'a hand scroll to the start: a');
});

await test('ui-carousel: hiding or removing slides before the selected one, so the old scroll is past the new end, changes nothing and fires nothing', async () => {
  const four = [...many(4)];
  for (const how of ['hidden', 'removed']) {
    const el = root(await mount(carousel(' value="c"', { items: four }))); await quiet(el);
    const l = log(el);
    eq(seen(el), 'c', `${how}: c at the start`);
    if (how === 'hidden') { slideOf(el, 'a').hidden = true; slideOf(el, 'b').hidden = true; } else { slideOf(el, 'a').remove(); slideOf(el, 'b').remove(); }
    await quiet(el, 300);
    eq([el.value, l, seen(el), shape(el).picked], ['c', [], 'c', ['c']], `${how}: c still selected and shown, no event`);
  }
  const el = root(await mount(carousel(' value="d"', { items: four }))); await quiet(el);
  const l = log(el);
  slideOf(el, 'a').hidden = true; await quiet(el, 300);
  eq([el.value, l, seen(el)], ['d', [], 'd'], 'one hidden before the last: the same');
});

await test('ui-carousel: an author\'s own prev and next keep their content and are named by it; only a created part gets the caret and the default name', async () => {
  const wrap = await mount(`<div style="width:30em"><ui-carousel aria-label="P" value="a"><div data-part="slides"><figure value="a">A</figure><figure value="b">B</figure></div><span data-part="next"><b id="nx">Onward</b></span><span data-part="prev">Back</span></ui-carousel></div>`);
  const el = wrap.firstElementChild; await settle(el);
  const prev = part(el, 'prev'), next = part(el, 'next'), nx = document.getElementById('nx');
  eq([prev.textContent, prev.querySelector('svg'), prev.hasAttribute('aria-label'), prev.hasAttribute('data-created'), nameOf(prev)], ['Back', null, false, false, 'Back'], 'prev keeps its text and is named by it');
  eq([next.firstElementChild === nx, next.textContent, next.querySelector('svg'), nameOf(next)], [true, 'Onward', null, 'Onward'], 'next keeps its element');
  eq([...el.children].map((c) => c.getAttribute('data-part')), ['slides', 'next', 'prev', 'picker'], 'the author\'s order is theirs; the created picker follows');
  wrap.insertAdjacentHTML('afterbegin', '<span id="head" tabindex="0">h</span>');
  document.getElementById('head').focus();
  await press('Tab');
  eq(document.activeElement === next, true, 'Tab follows the author\'s order: next before prev');
  await press('Tab');
  eq(document.activeElement === prev, true, 'then prev');
  const made = root(await mount(carousel())); await settle(made);
  eq([part(made, 'prev').querySelector('svg') !== null, part(made, 'next').querySelector('svg') !== null, part(made, 'prev').getAttribute('aria-label')], [true, true, 'Previous slide'], 'a created part has the caret and its name');

});

await test('ui-carousel: an author\'s aria-label on a slide, written before or after the kit named it, stays; taken off, the kit names it again', async () => {
  const el = root(await mount(carousel())); await settle(el);
  const a = slideOf(el, 'a'), b = slideOf(el, 'b');
  eq([a.getAttribute('aria-label'), picks(el)[0].getAttribute('aria-label')], ['Slide 1', 'Slide 1'], 'the kit\'s own');
  a.setAttribute('aria-label', 'Alpha'); await settle(el);
  eq([a.getAttribute('aria-label'), picks(el)[0].getAttribute('aria-label'), el.items()[0].label], ['Alpha', 'Alpha', 'Alpha'], 'an author\'s later label stays, and names the pick');
  el.select('b'); await settle(el);
  eq(a.getAttribute('aria-label'), 'Alpha', 'a change leaves it');
  b.setAttribute('aria-label', 'Slide 1'); await settle(el);
  eq(b.getAttribute('aria-label'), 'Slide 1', 'a label that is another slide\'s Slide N text is the author\'s too');
  a.removeAttribute('aria-label'); await settle(el);
  eq([a.getAttribute('aria-label'), picks(el)[0].getAttribute('aria-label')], ['Slide 1', 'Slide 1'], 'taken off, the kit names it again');
});

await test('ui-carousel: select() while focus is inside the shown slide keeps focus (on the new slide\'s pick); removing the selected last slide keeps focus on the pick that becomes selected', async () => {
  const el = root(await mount(`<div style="width:30em"><ui-carousel aria-label="F" value="a"><div data-part="slides"><figure value="a"><button id="fa">x</button></figure><figure value="b"><button id="fb">y</button></figure><figure value="c">c</figure></div></ui-carousel></div>`)); await settle(el);
  document.getElementById('fa').focus();
  eq(document.activeElement.id, 'fa', 'focus is in the shown slide');
  el.select('b'); await quiet(el, 100);
  eq(document.activeElement === picks(el)[1], true, 'select(b): focus moved to b\'s pick, not dropped to the body');
  picks(el)[1].focus(); el.select('c'); await quiet(el, 100);
  picks(el)[2].focus();
  slideOf(el, 'c').remove(); await quiet(el, 100);
  eq([el.value, document.activeElement === picks(el)[0], picks(el).length], ['a', true, 2], 'the last slide removed while its pick had focus: focus is on the pick of the slide now selected');
});

await test('ui-carousel: at 380px and 22px text the picker wraps in the room between the controls: no pick touches a control, with 8 and 12 slides', async () => {
  for (const n of [8, 12]) {
    const wrap = await mount(`<div class="scope" style="font-size:22px;width:380px">${carousel(' value="a"', { items: many(n), width: '100%' })}</div>`);
    const el = wrap.querySelector('ui-carousel'); await settle(el);
    const ctl = [part(el, 'prev'), part(el, 'next')].map((c) => c.getBoundingClientRect()), box = el.getBoundingClientRect();
    const hit = (a, b) => a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
    const bad = picks(el).map((p) => p.getBoundingClientRect()).filter((r) => ctl.some((c) => hit(r, c)) || r.left < box.left - 0.01 || r.right > box.right + 0.01);
    eq([picks(el).length, bad.length], [n, 0], `${n} slides: every pick inside the element and clear of the controls`);
  }
});

await test('ui-carousel: a press on a control or a pick is taken by the element (no browser default, focus without scrolling); a press on a slide is not; disabled, it still takes no focus', async () => {
  const el = root(await mount(carousel())); await settle(el);
  const down = (t, button = 0) => { const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button }); t.dispatchEvent(e); return e.defaultPrevented; };
  eq([down(part(el, 'next')), document.activeElement === part(el, 'next')], [true, true], 'next: prevented, and focused');
  eq([down(picks(el)[0]), document.activeElement === picks(el)[0]], [true, true], 'a pick: the same');
  eq([down(part(el, 'prev'), 2), down(slideOf(el, 'a'))], [false, false], 'a right button, or a slide, is left to the browser');
  el.disabled = true; await el.settled; part(el, 'prev').blur();
  eq([down(part(el, 'prev')), document.activeElement === part(el, 'prev')], [true, false], 'disabled: prevented, no focus');
});

await test('ui-carousel: the first placement on connect is at once, not smooth', async () => {
  await smoothly(async () => {
    const used = [], real = Element.prototype.scrollBy;
    Element.prototype.scrollBy = function (o) { used.push(o.behavior); return real.call(this, o); };
    try { const el = root(await mount(carousel(' value="c"'))); await settle(el); eq([used.length > 0, used.every((b) => b === 'instant'), seen(el)], [true, true, 'c'], 'one instant scroll to c, none smooth'); }
    finally { Element.prototype.scrollBy = real; }
  });
});

await test('ui-carousel: slides hidden before the selected one are put right at once, never by a smooth glide, and `settled` does not wait', async () => {
  await smoothly(async () => {
    const el = root(await mount(carousel(' value="c"', { items: many(4) }))); await quiet(el);
    const used = [], real = Element.prototype.scrollBy;
    Element.prototype.scrollBy = function (o) { used.push(o.behavior); return real.call(this, o); };
    try {
      slideOf(el, 'a').hidden = true; slideOf(el, 'b').hidden = true;
      const t0 = performance.now(); await el.settled;
      eq([used.every((b) => b === 'instant'), performance.now() - t0 < 300], [true, true], 'no smooth scroll (in an engine that does not keep the part where it was)');
      await quiet(el);
      eq([el.value, seen(el)], ['c', 'c'], 'c still at the start');
    } finally { Element.prototype.scrollBy = real; }
  });
});

window.matchMedia = realMatchMedia;

// ---- The names as phrases (L-231, D127): a page's table for the nearest lang, followed live; an author's own words stay.
class CarouselLocale extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  source = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.source, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('carousel-locale', CarouselLocale);
const FR = { fr: { carouselRole: 'carrousel', slideRole: 'diapositive', slideLabel: 'Diapositive {n}', previousSlide: 'Précédente', nextSlide: 'Suivante', slidePicker: 'Diapositives' } };
const names = (el) => ({
  role: el.internals.ariaRoleDescription, prev: part(el, 'prev').getAttribute('aria-label'), next: part(el, 'next').getAttribute('aria-label'), picker: part(el, 'picker').getAttribute('aria-label'),
  slides: [...part(el, 'slides').children].map((s) => [s.getAttribute('aria-roledescription'), s.getAttribute('aria-label')]), picks: picks(el).map((p) => p.getAttribute('aria-label')),
});

await test('ui-carousel: with no provider the names are today\'s English, whatever the lang', async () => {
  const wrap = await mount(`<div lang="fr">${carousel()}</div>`), el = wrap.querySelector('ui-carousel');
  await settle(el);
  eq(names(el), { role: 'carousel', prev: 'Previous slide', next: 'Next slide', picker: 'Slides', slides: S.map((_, i) => ['slide', `Slide ${i + 1}`]), picks: S.map((_, i) => `Slide ${i + 1}`) }, 'English');
  eq(el.items().map((i) => i.label), ['Slide 1', 'Slide 2', 'Slide 3'], 'items');
});

await test('ui-carousel: under a table for its lang every name is translated, items() too, a live change follows, and an author\'s own names stay', async () => {
  const wrap = await mount(`<carousel-locale lang="fr"><div style="width:30em"><ui-carousel aria-label="Photos" value="a"><div data-part="slides"><figure value="a" aria-label="Alpha" aria-roledescription="vue">A</figure><figure value="b">B</figure><figure value="c">C</figure></div><span data-part="prev" aria-label="Retour"></span></ui-carousel></div></carousel-locale>`);
  const prov = wrap.matches('carousel-locale') ? wrap : wrap.querySelector('carousel-locale'), el = prov.querySelector('ui-carousel');
  await settle(el);
  eq(names(el).role + names(el).next, 'carouselSuivante'.replace('carousel', 'carousel').replace('Suivante', 'Next slide'), 'English before the table');
  prov.source.value = { phrases: FR };
  await settle(el); await settle(el);
  eq(names(el), { role: 'carrousel', prev: 'Retour', next: 'Suivante', picker: 'Diapositives', slides: [['vue', 'Alpha'], ['diapositive', 'Diapositive 2'], ['diapositive', 'Diapositive 3']], picks: ['Alpha', 'Diapositive 2', 'Diapositive 3'] }, 'translated, the author\'s kept');
  eq(el.items().map((i) => i.label), ['Alpha', 'Diapositive 2', 'Diapositive 3'], 'items use slideLabel');
  eq(el.setValue('Diapositive 3'), true, 'an agent reaches a slide by its translated label');
  prov.source.value = { phrases: { fr: { ...FR.fr, slideLabel: 'Vue {n}', nextSlide: 'Plus' } } };
  await settle(el); await settle(el);
  eq([names(el).next, names(el).slides[1][1], names(el).picks[2]], ['Plus', 'Vue 2', 'Vue 3'], 'a live change renames what the kit wrote');
  prov.source.value = {};
  await settle(el); await settle(el);
  eq(names(el).next + names(el).slides[2][1], 'Next slideSlide 3', 'back to English');
});

await test('ui-carousel: items() names a slide that has no aria-label by the phrase, in the page\'s language, when the kit has not written one yet', async () => {
  const wrap = await mount(`<carousel-locale lang="fr"><div style="width:30em"><ui-carousel aria-label="Photos" value="a"><div data-part="slides"><figure value="a" aria-labelledby="t">A</figure><figure value="b" aria-labelledby="t">B</figure></div></ui-carousel><span id="t">T</span></div></carousel-locale>`);
  const prov = wrap.matches('carousel-locale') ? wrap : wrap.querySelector('carousel-locale'), el = prov.querySelector('ui-carousel');
  prov.source.value = { phrases: FR };
  await settle(el); await settle(el);
  eq([...el.querySelectorAll('figure')].map((f) => f.hasAttribute('aria-label')), [false, false], 'the kit writes no label on a slide with aria-labelledby');
  eq(el.items().map((i) => i.label), ['Diapositive 1', 'Diapositive 2'], 'the phrase is the fallback');
});
