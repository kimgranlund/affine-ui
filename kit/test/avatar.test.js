// Tests of ui-avatar (kit/components/avatar), of the displays family (docs/loops/parity/plan.md, F6).
// Every expected length is a probe of its token, not a literal. Images are data URIs: nothing goes to the network.
import '../components/avatar/avatar.define.js';
import { eq, test, mount, stage, until, wait, near, token } from './harness.js';

const GOOD = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='teal'/%3E%3C/svg%3E";
const BAD = 'data:image/png;base64,AAAA';
const partOf = (el, name) => el.querySelector(`:scope > [data-part="${name}"]`);
const box = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]; };
/** Waits for the image part's load or error, then for the element. */
const arrived = async (el) => {
  const img = partOf(el, 'image');
  if (img && !img.complete) await new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
  await new Promise((r) => setTimeout(r));
  await el.settled;
};
/** What a person meets: the state, the image's box and the fallback's box. */
const shown = (el) => [el.matches(':state(fallback)'), box(partOf(el, 'image') ?? el.ownerDocument.createElement('i')), box(partOf(el, 'fallback'))];
const markup = (size, src) => `<ui-avatar ${size ? `size="${size}" ` : ''}aria-label="Kim Ba">${src ? `<img data-part="image" src="${src}" alt="">` : ''}<span data-part="fallback">KB</span></ui-avatar>`;

await test('ui-avatar geometry at 10, 14 and 22px: md one control tall, sm one slot, lg a control and a slot, a circle, the fallback centred in the body, label and heading sizes', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px">${markup('', '')}${markup('sm', '')}${markup('lg', '')}</div>`);
    const [md, sm, lg] = wrap.children;
    const H = token(wrap, '--control-height'), S = token(wrap, '--small-nested-height');
    near(md.getBoundingClientRect().width, H, `${f}px: md width`); near(md.getBoundingClientRect().height, H, `${f}px: md height`);
    near(sm.getBoundingClientRect().width, S, `${f}px: sm width`); near(sm.getBoundingClientRect().height, S, `${f}px: sm height`);
    // lg (L-039, "circles, and can also be large"): H + S, the line 6F − 34: 26, 50 and 98px.
    near(lg.getBoundingClientRect().width, 6 * f - 34, `${f}px: lg width, H + S`); near(lg.getBoundingClientRect().height, 6 * f - 34, `${f}px: lg height, H + S`);
    eq([getComputedStyle(md).borderTopLeftRadius, getComputedStyle(sm).borderBottomRightRadius, getComputedStyle(lg).borderTopRightRadius], ['50%', '50%', '50%'], `${f}px: a circle`);
    near(parseFloat(getComputedStyle(partOf(md, 'fallback')).fontSize), token(wrap, '--type-body'), `${f}px: md fallback in the body size`);
    near(parseFloat(getComputedStyle(partOf(sm, 'fallback')).fontSize), token(wrap, '--type-label'), `${f}px: sm fallback in the label size`);
    near(parseFloat(getComputedStyle(partOf(lg, 'fallback')).fontSize), token(wrap, '--type-heading'), `${f}px: lg fallback in the heading size`);
    for (const el of [md, sm, lg]) {
      const o = el.getBoundingClientRect(), t = partOf(el, 'fallback').getBoundingClientRect();
      near(t.left - o.left, o.right - t.right, `${f}px: fallback centred across`);
      near(t.top - o.top, o.bottom - t.bottom, `${f}px: fallback centred down`);
    }
  }
});

await test('ui-avatar: shows its image once loaded, and its fallback with no image or a broken one, at both sizes; it is an img named by aria-label', async () => {
  for (const size of ['', 'sm']) {
    const wrap = await mount(`<div class="scope" style="font-size:14px">${markup(size, '')}${markup(size, GOOD)}${markup(size, BAD)}</div>`);
    const [none, good, bad] = wrap.children;
    await arrived(good); await arrived(bad);
    const side = token(wrap, size ? '--small-nested-height' : '--control-height');
    eq(none.matches(':state(fallback)'), true, `${size || 'md'}: first, no image: the fallback state`);
    eq([shown(none)[1], shown(none)[2][0] > 0], [[0, 0], true], `${size || 'md'}: no image, the fallback is drawn`);
    const [state, img, fb] = shown(good);
    eq(getComputedStyle(partOf(good, 'image')).opacity, '1', `${size || 'md'}: a loaded image is seen`);
    eq([state, fb], [false, [0, 0]], `${size || 'md'}: a loaded image: no fallback state, the fallback not drawn`);
    near(img[0], side, `${size || 'md'}: the image fills the box across`); near(img[1], side, `${size || 'md'}: and down`);
    eq([shown(bad)[0], shown(bad)[1], getComputedStyle(partOf(bad, 'image')).opacity, shown(bad)[2][0] > 0], [true, [side, side], '0', true], `${size || 'md'}: a broken image: the fallback; the image keeps its box (so a lazy one is fetched) and is not seen`);
    eq([good.internals.role, good.getAttribute('aria-label')], ['img', 'Kim Ba'], 'role img, named by aria-label');
  }
});

await test('ui-avatar: the state follows the image: a src that fails turns the fallback on, one that loads turns it off', async () => {
  const el = await mount(markup('', GOOD));
  await arrived(el);
  eq(el.matches(':state(fallback)'), false, 'first: loaded');
  // The event is awaited, not `complete`: an engine may keep the old image complete until the new src fails.
  // Firefox may still deliver the first src's load after the element connected, so each step waits for the event it expects.
  const next = (src, type) => { const img = partOf(el, 'image'); const p = new Promise((r) => img.addEventListener(type, r, { once: true })); img.src = src; return p.then(() => el.settled); };
  await next(BAD, 'error');
  eq(el.matches(':state(fallback)'), true, 'a failing src: the fallback');
  await next(GOOD, 'load');
  eq(el.matches(':state(fallback)'), false, 'a src that loads: the image again');
});

await test('ui-avatar: an image that loaded before the element connected is drawn at once', async () => {
  const holder = document.createElement('div');
  holder.innerHTML = `<img data-part="image" src="${GOOD}" alt=""><span data-part="fallback">KB</span>`;
  const img = holder.firstElementChild;
  await new Promise((r) => { if (img.complete) r(); else img.addEventListener('load', r, { once: true }); });
  const el = document.createElement('ui-avatar');
  el.setAttribute('aria-label', 'Kim Ba');
  el.append(...holder.childNodes);
  eq([img.complete, img.naturalWidth > 0], [true, true], 'first: the image has loaded, and no load event will come again');
  stage.replaceChildren(el);
  // Read at once, in the same task: the connect reads complete and naturalWidth, with no wait for an event or a decode.
  eq(el.matches(':state(fallback)'), false, 'connected: not the fallback, read from complete and naturalWidth at once');
  await el.settled;
  eq(el.matches(':state(fallback)'), false, 'and still not once settled');
});

await test('ui-avatar: a load event for a src that does not decode leaves the fallback on', async () => {
  const el = await mount(markup('', BAD));
  await arrived(el);
  eq(el.matches(':state(fallback)'), true, 'first: a broken image, the fallback');
  // A load for an earlier src can arrive after the src has changed (Firefox): it counts only when decode() resolves for the src there now.
  partOf(el, 'image').dispatchEvent(new Event('load'));
  await el.settled;
  eq(el.matches(':state(fallback)'), true, 'a load for a src that does not decode: still the fallback');
});

// An image over http with a query of its own each time, so no cache answers it before the lazy rule is tried. check routes the CDN's
// host to a local svg (scripts/check.mjs), so nothing goes to the network; the test server's own .svg files are not served as images.
const fresh = () => `https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/bold/user-bold.svg?n=${Math.random().toString(36).slice(2)}`;
await test('ui-avatar: a loading="lazy" image is fetched and replaces the fallback, in the viewport and once scrolled into view', async () => {
  const inView = await mount(`<ui-avatar aria-label="Kim Ba"><img loading="lazy" data-part="image" src="${fresh()}" alt=""><span data-part="fallback">KB</span></ui-avatar>`);
  const img = partOf(inView, 'image');
  eq([inView.matches(':state(fallback)'), box(img)[0] > 0, getComputedStyle(img).opacity], [true, true, '0'], 'first: before it loads, the fallback, and the image keeps its box unseen');
  eq(await until(() => !inView.matches(':state(fallback)')), true, 'in the viewport: it loads and replaces the fallback');
  eq(getComputedStyle(img).opacity, '1', 'and the image is seen');
  const wrap = await mount(`<div><div style="height:4000px"></div><ui-avatar aria-label="Kim Ba"><img loading="lazy" data-part="image" src="${fresh()}" alt=""><span data-part="fallback">KB</span></ui-avatar><div style="height:4000px"></div></div>`);
  const below = wrap.querySelector('ui-avatar');
  await wait(100);
  eq(below.matches(':state(fallback)'), true, 'first: far below the fold, still the fallback');
  below.scrollIntoView({ block: 'center' });
  eq(await until(() => !below.matches(':state(fallback)')), true, 'scrolled into view: it loads and replaces the fallback');
  scrollTo(0, 0);
});

// An image that never answers: a lazy one far below the fold is not asked for, so it stays loading with no server to hold it.
const PENDING = `<img loading="lazy" data-part="image" src="${fresh()}" alt="">`;
const far = (attrs, img = PENDING) => `<div><div style="height:9000px"></div><ui-avatar ${attrs}aria-label="Kim Ba">${img}<span data-part="fallback">KB</span></ui-avatar></div>`;
const drawn = (el) => { const f = partOf(el, 'fallback'); return [el.matches(':state(fallback)'), el.matches(':state(waiting)'), f.checkVisibility({ visibilityProperty: true })]; };
await test('ui-avatar delay: while an image loads the fallback is undrawn for that long, then drawn; with none it is drawn from the start; the name is the same throughout', async () => {
  const now = (await mount(far(''))).querySelector('ui-avatar');
  await now.settled;
  eq(drawn(now), [true, false, true], 'no delay: the fallback at once');
  const el = (await mount(far('delay="60000" '))).querySelector('ui-avatar');
  await el.settled;
  eq([drawn(el), el.internals.role, el.getAttribute('aria-label'), getComputedStyle(partOf(el, 'image')).opacity], [[true, true, false], 'img', 'Kim Ba', '0'], 'waiting: neither the fallback nor the image is drawn; the name is there');
  // A short one, timed from before it connects, so a loaded machine can only make it later.
  const t0 = performance.now(), brief = (await mount(far('delay="400" '))).querySelector('ui-avatar');
  eq(await until(() => brief.matches(':state(fallback)') && !brief.matches(':state(waiting)'), 5000), true, 'the wait ends');
  eq([drawn(brief), performance.now() - t0 >= 390], [[true, false, true], true], 'after the delay and not before: the fallback');
});

await test('ui-avatar delay: no image and a failed one show the fallback at once, a loaded one ends the wait, and a new src after a failure waits again', async () => {
  const wrap = await mount(`<div>${markup('', '').replace('<ui-avatar', '<ui-avatar delay="60000"')}${markup('', BAD).replace('<ui-avatar', '<ui-avatar delay="60000"')}${markup('', GOOD).replace('<ui-avatar', '<ui-avatar delay="60000"')}</div>`);
  const [none, bad, good] = /** @type {any[]} */ ([...wrap.children]);
  eq(drawn(none), [true, false, true], 'no image: at once');
  await arrived(bad); await arrived(good);
  eq(await until(() => !bad.matches(':state(waiting)')), true, 'a failure ends the wait');
  eq(drawn(bad), [true, false, true], 'and the fallback is drawn');
  eq(await until(() => !good.matches(':state(fallback)')), true, 'the good one loads');
  eq(good.matches(':state(waiting)'), false, 'a load ends the wait');
  // A new image after the failure, one that never answers (an unsent lazy one, moved far down).
  const img = partOf(bad, 'image');
  wrap.style.paddingTop = '9000px';
  img.loading = 'lazy';
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  img.src = fresh();
  await bad.settled; await wait(0);
  eq(drawn(bad), [true, true, false], 'a new src: undrawn again while it loads');
  img.removeAttribute('src');
  await bad.settled; await wait(0);
  eq(drawn(bad), [true, false, true], 'no src left: at once');
});

await test('ui-avatar delay: leaving the page ends the wait and its timer', async () => {
  const real = [window.setTimeout, window.clearTimeout], live = new Set();
  const wrap = await mount('<div></div>');
  window.setTimeout = /** @type {any} */ ((fn, ms, ...rest) => { const id = real[0].call(window, fn, ms, ...rest); if (ms > 50000) live.add(id); return id; });
  window.clearTimeout = /** @type {any} */ ((id) => { live.delete(id); real[1].call(window, id); });
  try {
    wrap.innerHTML = far('delay="60000" ');
    const el = /** @type {any} */ (wrap.querySelector('ui-avatar'));
    await el.settled;
    eq([live.size, el.matches(':state(waiting)')], [1, true], 'first: one timer');
    el.remove();
    await wait(0);
    eq([live.size, el.matches(':state(waiting)')], [0, false], 'gone: none');
  } finally { [window.setTimeout, window.clearTimeout] = real; }
});

await test('ui-avatar: hidden hides the element, and a hidden image part stays hidden while loaded', async () => {
  const wrap = await mount(`<div>${markup('', GOOD)}</div>`);
  const el = wrap.firstElementChild;
  await arrived(el);
  const img = partOf(el, 'image');
  eq([box(el)[0] > 0, box(img)[0] > 0], [true, true], 'first: both drawn');
  img.hidden = true;
  eq(box(img), [0, 0], 'a hidden image part is not drawn, though the state shows images');
  el.hidden = true;
  eq(box(el), [0, 0], 'a hidden avatar is not drawn');
});

// The same avatar in a frame at 16px, with the token files and without: the fallbacks equal the tokens there.
const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../components/avatar/avatar.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<script type="module" src="${abs('../components/avatar/avatar.define.js')}"></script><body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px">${markup('', '')}${markup('sm', '')}</div>` });
  f.style.cssText = 'width:400px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-avatar');
  const out = [...d.querySelectorAll('ui-avatar')].map((el) => { const r = el.getBoundingClientRect(); const fb = el.querySelector('[data-part="fallback"]'); return [r.width, r.height, parseFloat(w.getComputedStyle(fb).fontSize)]; });
  f.remove();
  return out;
};
await test('ui-avatar: at 16px both sizes and their fallback text measure the same with the token files and without', async () => {
  stage.replaceChildren();
  const withTokens = await frameOf(true), without = await frameOf(false);
  eq(withTokens, [[38, 38, 16], [24, 24, 14]], 'first: with the tokens, md 38 square in 16px text, sm 24 in 14px text');
  eq(without, withTokens, 'without the tokens: the same, so no em fallback resolves over the fallback part\'s own font size');
});
