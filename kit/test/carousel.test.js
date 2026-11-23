// Tests of ui-carousel (kit/components/carousel), the APG tabbed carousel with no rotation (docs/loops/parity/plan.md, F3).
// Three slides, so a key or a scroll that goes the wrong way, or wraps when it should stop, lands on a slide the right one does not. Trusted input, through drive.
// A hand scroll is a script's scrollBy on the slides part: a scroll event carries no trusted mark, so it is the same thing to the element.
import '../components/carousel/carousel.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press, stage, wait, until, raceTimer } from './harness.js';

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

await test('ui-carousel geometry at 10, 14 and 22px: the controls H square, a pick a slot, the row one margin under the slides, the dot half an icon', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:40em">${carousel()}</div>`);
    const el = wrap.querySelector('ui-carousel');
    const H = token(wrap, '--control-height'), M = token(wrap, '--margin'), Z = token(wrap, '--slot'), I = token(wrap, '--icon-md'), B = token(wrap, '--border');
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
    near(part(el, 'prev').querySelector('svg').getBoundingClientRect().width, I, `${f}px: the caret is an md icon`);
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
  el.value = 'b'; await settle(el);
  el.value = 'a'; await settle(el);
  eq([b.inert, a.inert], [true, false], 'an author\'s own inert on the selected slide is left alone... and put back by the kit only where it set it');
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
  eq(document.activeElement, part(el, 'next'), 'focus stays on the control that went dead');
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

await test('ui-carousel: a scroll nobody can make does not hold `settled`: hidden, or no layout', async () => {
  const el = root(await mount(carousel())); await settle(el);
  el.hidden = true;
  const t0 = performance.now();
  el.select('b'); await el.settled;
  eq([el.value, performance.now() - t0 < 500], ['b', true], 'select() on a hidden carousel settles at once');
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

window.matchMedia = realMatchMedia;
