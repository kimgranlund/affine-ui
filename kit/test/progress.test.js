// Tests of ui-progress (kit/components/progress), of the displays family (docs/loops/parity/plan.md, F6).
// Every expected length is a probe of its token, not a literal.
import '../components/progress/progress.define.js';
import { provideLocale } from '../core/locale.js';
import { signal, settled } from '../core/signals.js';
import { eq, test, mount, stage, color } from './harness.js';

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const posX = (el) => { const v = getComputedStyle(el).backgroundPositionX; const px = [...v.matchAll(/(-?[\d.]+)px/g)].reduce((n, m) => n + Number(m[1]), 0); return /^-?[\d.]+%$/.test(v) ? 0 : px; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const fillOf = (el) => el.querySelector(':scope > [data-part="fill"]');
const aria = (el) => [el.internals.ariaValueNow, el.internals.ariaValueMin, el.internals.ariaValueMax, el.internals.ariaValueText];

await test('ui-progress geometry at 10, 14 and 22px: the slider\'s track thick, fully rounded, the fill the value\'s share at 0, half and full', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:300px"><ui-progress value="0" aria-label="a"></ui-progress><ui-progress value="50" aria-label="b"></ui-progress><ui-progress value="100" aria-label="c"></ui-progress><ui-progress value="25" max="50" aria-label="d"></ui-progress></div>`);
    const T = token(wrap, '--small-range-track-lg');
    for (const el of wrap.children) {
      const r = el.getBoundingClientRect();
      near(r.height, T, `${f}px: ${el.getAttribute('aria-label')} is one range track thick`);
      near(parseFloat(getComputedStyle(el).borderTopLeftRadius), T / 2, `${f}px: corner half of it`);
      eq(r.width, 300, `${f}px: it fills its container`);
    }
    const widths = [...wrap.children].map((el) => fillOf(el).getBoundingClientRect().width);
    eq(widths.map((w) => Math.round(w * 100) / 100), [0, 150, 300, 150], `${f}px: the fill at 0, half, full, and 25 of 50`);
    const half = wrap.children[1], fill = fillOf(half);
    near(fill.getBoundingClientRect().height, T, `${f}px: the fill is as thick as the track`);
    eq(fill.getBoundingClientRect().left, half.getBoundingClientRect().left, `${f}px: the fill starts at the inline start`);
  }
});

await test('ui-progress: the fill is the accent on the track colour, and starts at the right in a right-to-left page', async () => {
  const wrap = await mount('<div dir="rtl" style="width:300px"><ui-progress value="25" aria-label="a"></ui-progress></div>');
  const el = wrap.firstElementChild, fill = fillOf(el), r = el.getBoundingClientRect(), fr = fill.getBoundingClientRect();
  eq([fr.right, Math.round(fr.width)], [r.right, 75], 'right to left: the fill hangs from the right edge');
  eq([getComputedStyle(fill).backgroundColor, getComputedStyle(el).backgroundColor], [color('var(--color-accent)'), color('var(--color-track)')], 'accent on track');
});

await test('ui-progress: role progressbar, its value text, held inside 0 and max; no value is indeterminate', async () => {
  const el = await mount('<ui-progress value="40" aria-label="Upload"></ui-progress>');
  eq([el.internals.role, aria(el), el.matches(':state(indeterminate)')], ['progressbar', ['40', '0', '100', '40%'], false], 'first: a value, its text, not indeterminate');
  el.max = 8; el.value = '3';
  await el.settled;
  eq(aria(el), ['3', '0', '8', '38%'], 'max 8 and value 3: the text is the share as a whole percent');
  el.value = '12';
  await el.settled;
  eq([aria(el), el.style.getPropertyValue('--pn')], [['8', '0', '8', '100%'], '1'], 'above max: held at max');
  el.value = '-2';
  await el.settled;
  eq([aria(el), el.style.getPropertyValue('--pn')], [['0', '0', '8', '0%'], '0'], 'below 0: held at 0');
  el.max = 0;
  await el.settled;
  eq(aria(el)[2], '100', 'max 0 reads as 100');
  for (const v of [null, '', 'abc', ' 5', '0x10']) {
    el.value = '20'; await el.settled;
    eq(el.matches(':state(indeterminate)'), false, `before ${JSON.stringify(v)}: a value`);
    if (v === null) el.removeAttribute('value'); else el.value = v;
    await el.settled;
    eq([aria(el), el.matches(':state(indeterminate)'), el.style.getPropertyValue('--pn')], [[null, '0', '100', null], true, ''], `${JSON.stringify(v)}: indeterminate, no valuenow, no valuetext, no --pn`);
  }
  const own = await mount('<ui-progress value="1" max="4" aria-valuetext="Step 1 of 4" aria-label="Steps"></ui-progress>');
  eq([own.getAttribute('aria-valuetext'), own.internals.ariaValueText], ['Step 1 of 4', '25%'], 'an author\'s aria-valuetext is kept; it wins over the default');
});

await test('ui-progress: indeterminate, the fill spans the track in dashes that march to the inline end, a dash and a gap per period; no box moves', async () => {
  const wrap = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-progress value="10" aria-label="a"></ui-progress></div>');
  const el = wrap.firstElementChild, fill = fillOf(el);
  const look = () => [Math.round(fill.getBoundingClientRect().width), getComputedStyle(fill).backgroundImage.startsWith('linear-gradient')];
  const anims = () => document.getAnimations().filter((a) => el.contains(a.effect?.target));
  eq([look(), anims().length], [[30, false], 0], 'first: a value of 10 fills a tenth, plain, and nothing moves');
  el.removeAttribute('value');
  await el.settled;
  eq(look(), [300, true], 'indeterminate: the whole track, in dashes');
  const dash = token(wrap, '--small-range-thumb-width');
  eq([getComputedStyle(fill).backgroundSize, getComputedStyle(fill).backgroundRepeat, /50%.*50%/.test(getComputedStyle(fill).backgroundImage)], [`${2 * dash}px 100%`, 'repeat-x', true], `one tile of a dash and a gap, each a handle wide (${dash}px), repeated across: ${getComputedStyle(fill).backgroundImage}`);
  const s = getComputedStyle(fill), e = getComputedStyle(el);
  eq([s.animationName, s.animationIterationCount, s.animationTimingFunction, s.animationDuration, e.animationName, s.transitionDuration, e.transitionDuration], ['ui-progress-march', 'infinite', 'linear', '1s', 'none', '0s', '0s'], 'one endless march at an even pace, 1s a period by default, on the fill only; no transition');
  const [anim] = anims();
  eq([anims().length, anim?.effect.target === fill], [1, true], 'one animation, on the fill');
  const box = () => { const r = fill.getBoundingClientRect(); return [r.left, r.width, r.height]; };
  anim.pause(); anim.currentTime = 0;
  const at0 = [posX(fill), box()];
  anim.currentTime = 500;
  const atHalf = [posX(fill), box()];
  near(at0[0], 0, 'at the start the dashes are where the gradient puts them');
  near(atHalf[0], dash, 'half a period on they have moved one dash to the inline end');
  eq(atHalf[1], at0[1], 'the fill\'s box stays where it was');
  el.style.setProperty('--progress-duration', '0.5s');
  eq(getComputedStyle(fill).animationDuration, '0.5s', 'the period is the public property');
  el.setAttribute('value', '50'); await el.settled;
  eq(anims().length, 0, 'with a value again, nothing moves');
});

await test('ui-progress: under rtl the march runs leftward, to the inline end', async () => {
  const wrap = await mount('<div class="scope" dir="rtl" style="font-size:14px;width:300px"><ui-progress aria-label="a"></ui-progress></div>');
  const el = wrap.firstElementChild, fill = fillOf(el);
  await el.settled;
  eq(getComputedStyle(fill).animationDirection, 'reverse', 'reversed under rtl');
  const [anim] = document.getAnimations().filter((a) => a.effect?.target === fill);
  anim.pause(); anim.currentTime = 250;
  const dash = token(wrap, '--small-range-thumb-width');
  near(posX(fill), 1.5 * dash, 'a quarter period in, played backward: three quarters of the way, so the dashes move left');
});

await test('ui-progress: hidden hides the element, and a hidden fill stays hidden', async () => {
  const wrap = await mount('<div style="width:300px"><ui-progress value="50" aria-label="a"></ui-progress></div>');
  const el = wrap.firstElementChild, fill = fillOf(el);
  eq([el.getBoundingClientRect().height > 0, fill.getBoundingClientRect().width], [true, 150], 'first: both drawn');
  fill.hidden = true;
  eq(fill.getBoundingClientRect().width, 0, 'a hidden fill is not drawn');
  el.hidden = true;
  eq(el.getBoundingClientRect().height, 0, 'a hidden bar is not drawn');
});

const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../components/progress/progress.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<script type="module" src="${abs('../components/progress/progress.define.js')}"></script><body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px;width:300px"><ui-progress value="50" aria-label="a"></ui-progress><ui-progress aria-label="b"></ui-progress></div>` });
  f.style.cssText = 'width:400px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-progress');
  const el = d.querySelector('ui-progress'); await el.settled;
  const r = el.getBoundingClientRect(), fr = el.querySelector('[data-part="fill"]').getBoundingClientRect();
  const dashes = w.getComputedStyle(d.querySelectorAll('ui-progress')[1].querySelector('[data-part="fill"]')).backgroundSize;
  const out = [Math.round(r.height * 64) / 64, parseFloat(w.getComputedStyle(el).borderTopLeftRadius), fr.width, dashes.match(/[\d.]+px/g)];
  f.remove();
  return out;
};
await test('ui-progress: at 16px it measures the same with the token files and without', async () => {
  stage.replaceChildren();
  const withTokens = await frameOf(true), without = await frameOf(false);
  eq([withTokens[2], withTokens[3]], [150, ['12px']], 'first: with the tokens, half filled, and the indeterminate tile a dash and a gap of 6px each (a handle\'s width at 16px)');
  eq(without, withTokens, 'without the tokens: the same thickness, corner, fill and dash lengths (the colours are the named fallbacks)');
});

// ---- locale (L-232, P6): the value text is a phrase ----
await test('ui-progress: locale, the value text is "40%" with no provider; a table can say it another way, live, and indeterminate has none', async () => {
  const none = await mount('<ui-progress value="40" aria-label="a"></ui-progress>');
  eq(none.internals.ariaValueText, '40%', 'no provider: today\'s text');
  const host = await mount('<div lang="fr"></div>');
  const table = signal({ phrases: { fr: { percent: '{percent} %' } } });
  provideLocale(host, table, new AbortController().signal);
  host.innerHTML = '<ui-progress value="40" aria-label="a"></ui-progress><ui-progress aria-label="b"></ui-progress>';
  await settled();
  const [a, b] = host.children;
  eq([a.internals.ariaValueText, b.internals.ariaValueText], ['40 %', null], 'fr: the table\'s form; indeterminate none');
  table.value = { phrases: { fr: { percent: '{percent} pour cent' } } };
  await settled();
  eq(a.internals.ariaValueText, '40 pour cent', 'a live change');
});
