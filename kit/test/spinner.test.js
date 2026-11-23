// Tests of ui-spinner (kit/components/spinner), the last display of the parity goal (docs/loops/parity/plan.md, F6; docs/loops/parity-rest/).
// Every expected length is a probe of its token, not a literal. The ring is the element's ::before, read through getComputedStyle.
import '../components/spinner/spinner.define.js';
import { eq, test, mount, stage, color } from './harness.js';

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const ring = (el) => getComputedStyle(el, '::before');
/** The ring's thickness: the length its radial mask cuts from the full radius (the first px length in the mask's first stop). */
const cut = (st) => { const m = /([\d.]+)px/.exec(st.maskImage || st.webkitMaskImage || ''); return m ? parseFloat(m[1]) : NaN; };

await test('ui-spinner geometry at 10, 14 and 22px: a slot-square box at every size, the ring the mark of its size across and its range track thick', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px"><ui-spinner aria-label="a"></ui-spinner><ui-spinner size="md" aria-label="b"></ui-spinner><ui-spinner size="sm" aria-label="c"></ui-spinner><ui-spinner size="lg" aria-label="d"></ui-spinner><ui-spinner size="huge" aria-label="e"></ui-spinner></div>`);
    const S = token(wrap, '--slot');
    const want = { a: ['--mark', '--range-track'], b: ['--mark-md', '--range-track-md'], c: ['--mark-sm', '--range-track-sm'], d: ['--mark', '--range-track'], e: ['--mark', '--range-track'] };
    for (const el of wrap.children) {
      const n = el.getAttribute('aria-label'), r = el.getBoundingClientRect(), st = ring(el);
      const [mark, track] = want[n].map((t) => token(wrap, t));
      near(r.width, S, `${f}px ${n}: the box is one slot wide`);
      near(r.height, S, `${f}px ${n}: and one slot tall`);
      near(parseFloat(st.width), mark, `${f}px ${n}: the ring is ${want[n][0]} across`);
      near(parseFloat(st.height), mark, `${f}px ${n}: and as tall`);
      near(cut(st), track, `${f}px ${n}: the ring is ${want[n][1]} thick (its mask: ${st.maskImage || st.webkitMaskImage})`);
      eq([(st.maskImage || st.webkitMaskImage).startsWith('radial-gradient('), /closest-side/.test(st.maskImage || st.webkitMaskImage)], [true, true], `${f}px ${n}: a radial mask to the closest side, so a circle in the square`);
    }
  }
});

await test('ui-spinner: the ring is centred in its box, which sits in a line of text like an icon', async () => {
  const wrap = await mount('<div class="scope" style="font-size:14px"><p style="margin:0">Saving <ui-spinner size="sm" aria-label="Saving"></ui-spinner></p></div>');
  const el = wrap.querySelector('ui-spinner'), st = getComputedStyle(el);
  eq([st.display, st.alignItems, st.justifyContent], ['inline-flex', 'center', 'center'], 'an inline flex box that centres its ring, as ui-icon centres its glyph');
});

await test('ui-spinner: three quarters in the track colour, the quarter at the block start in the accent', async () => {
  const el = await mount('<ui-spinner aria-label="Saving"></ui-spinner>');
  const bg = ring(el).backgroundImage, accent = color('var(--color-accent)'), track = color('var(--color-track)');
  eq([bg.startsWith('conic-gradient('), /from -45deg/.test(bg), bg.indexOf(accent) >= 0, bg.indexOf(track) > bg.indexOf(accent), /25%/.test(bg)], [true, true, true, true, true], `a conic ground from -45deg: the accent to 25%, the track after (${bg})`);
  eq([ring(el).borderTopWidth, ring(el).borderTopStyle], ['0px', 'none'], 'no border: a border would be snapped to whole pixels');
});

await test('ui-spinner: role progressbar with no value, named by the author, and no tab stop', async () => {
  const el = await mount('<ui-spinner aria-label="Saving"></ui-spinner>');
  eq([el.internals.role, el.internals.ariaValueNow ?? null, el.getAttribute('aria-label'), el.tabIndex, el.hasAttribute('tabindex')], ['progressbar', null, 'Saving', -1, false], 'progressbar, indeterminate, its name kept, not focusable');
  const own = await mount('<ui-spinner role="status" aria-label="Loading"></ui-spinner>');
  eq([own.getAttribute('role'), own.internals.role], ['status', 'progressbar'], 'an author\'s own role attribute is kept; it wins over the internals default');
});

await test('ui-spinner: the ring turns, a full turn per --spinner-turn-duration, forever, and the box does not move', async () => {
  const wrap = await mount('<div class="scope" style="font-size:14px"><ui-spinner aria-label="Saving"></ui-spinner></div>');
  const el = wrap.firstElementChild, st = ring(el);
  eq([st.animationName, st.animationIterationCount, st.animationTimingFunction, st.animationDuration], ['ui-spinner-turn', 'infinite', 'linear', '1s'], 'one animation, endless, at an even pace, 1s a turn by default');
  el.style.setProperty('--spinner-turn-duration', '0.5s');
  eq(ring(el).animationDuration, '0.5s', 'the period is the public property');
  const anim = document.getAnimations().find((a) => a.effect?.target === el && a.effect?.pseudoElement === '::before');
  eq(Boolean(anim), true, 'the animation runs on the ring, the ::before');
  const before = el.getBoundingClientRect();
  anim.pause(); anim.currentTime = 125; // a quarter turn of 0.5s
  const m = new DOMMatrix(getComputedStyle(el, '::before').transform);
  near(Math.atan2(m.b, m.a) * 180 / Math.PI, 90, 'a quarter of the period is a quarter turn');
  const after = el.getBoundingClientRect();
  eq([after.left, after.top, after.width, after.height], [before.left, before.top, before.width, before.height], 'the box stays where it was while the ring turns');
  eq([getComputedStyle(el).animationName, getComputedStyle(el).transform], ['none', 'none'], 'the element itself neither animates nor turns');
});

await test('ui-spinner: hidden hides it', async () => {
  const wrap = await mount('<div><ui-spinner aria-label="a"></ui-spinner></div>');
  const el = wrap.firstElementChild;
  eq(el.getBoundingClientRect().width > 0, true, 'first: drawn');
  el.hidden = true;
  eq([el.getBoundingClientRect().width, el.getBoundingClientRect().height], [0, 0], 'a hidden spinner is not drawn');
});

const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../components/spinner/spinner.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<script type="module" src="${abs('../components/spinner/spinner.define.js')}"></script><body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><ui-spinner aria-label="a"></ui-spinner><ui-spinner size="md" aria-label="b"></ui-spinner><ui-spinner size="sm" aria-label="c"></ui-spinner></div>` });
  f.style.cssText = 'width:400px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-spinner');
  const out = [...d.querySelectorAll('ui-spinner')].map((el) => { const r = el.getBoundingClientRect(), st = w.getComputedStyle(el, '::before'); return [r.width, r.height, st.width, cut(st)]; });
  f.remove();
  return out;
};
await test('ui-spinner: at 16px it measures the same with the token files and without', async () => {
  stage.replaceChildren();
  const withTokens = await frameOf(true), without = await frameOf(false);
  const px = (rows) => rows.map(([a, b, c, d]) => [a, b, Math.round(parseFloat(c) * 64) / 64, Math.round(d * 64) / 64]);
  eq(withTokens.map((r) => r.slice(0, 3)), [[24, 24, '24px'], [24, 24, '20px'], [24, 24, '16px']], 'first: with the tokens, a 24px box, rings of 24, 20 and 16px (the slot and the icon sizes at 16px)');
  eq(px(withTokens).map((r) => r[3]), [5.328125, 4, 2.671875], 'and rings 16/3, 4 and 8/3px thick, the range tracks at 16px (to a 64th)');
  eq(px(without), px(withTokens), 'without the tokens: the same box, rings and thicknesses (the colours are the named fallbacks)');
});
