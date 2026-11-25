// Tests of ui-progress (kit/components/progress), of the displays family (docs/loops/parity/plan.md, F6).
// Every expected length is a probe of its token, not a literal.
import '../components/progress/progress.define.js';
import { eq, test, mount, stage, color } from './harness.js';

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const fillOf = (el) => el.querySelector(':scope > [data-part="fill"]');
const aria = (el) => [el.internals.ariaValueNow, el.internals.ariaValueMin, el.internals.ariaValueMax, el.internals.ariaValueText];

await test('ui-progress geometry at 10, 14 and 22px: the slider\'s track thick, fully rounded, the fill the value\'s share at 0, half and full', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:300px"><ui-progress value="0" aria-label="a"></ui-progress><ui-progress value="50" aria-label="b"></ui-progress><ui-progress value="100" aria-label="c"></ui-progress><ui-progress value="25" max="50" aria-label="d"></ui-progress></div>`);
    const T = token(wrap, '--range-track-lg');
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

await test('ui-progress: indeterminate, the fill spans the track in dashes, and nothing moves', async () => {
  const wrap = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-progress value="10" aria-label="a"></ui-progress></div>');
  const el = wrap.firstElementChild, fill = fillOf(el);
  const look = () => [Math.round(fill.getBoundingClientRect().width), getComputedStyle(fill).backgroundImage.startsWith('repeating-linear-gradient')];
  eq(look(), [30, false], 'first: a value of 10 fills a tenth, plain');
  el.removeAttribute('value');
  await el.settled;
  eq(look(), [300, true], 'indeterminate: the whole track, in dashes');
  const dash = token(wrap, '--range-thumb-width');
  eq(getComputedStyle(fill).backgroundImage.includes(`${dash}px`), true, `each dash a handle wide (${dash}px): ${getComputedStyle(fill).backgroundImage}`);
  await new Promise((r) => setTimeout(r, 50));
  const s = getComputedStyle(fill), e = getComputedStyle(el);
  eq([document.getAnimations().filter((a) => el.contains(a.effect?.target)).length, s.animationName, e.animationName, s.transitionDuration, e.transitionDuration], [0, 'none', 'none', '0s', '0s'], 'no animation and no transition on the bar or its fill');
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
  const dashes = w.getComputedStyle(d.querySelectorAll('ui-progress')[1].querySelector('[data-part="fill"]')).backgroundImage;
  const out = [Math.round(r.height * 64) / 64, parseFloat(w.getComputedStyle(el).borderTopLeftRadius), fr.width, dashes.match(/[\d.]+px/g)];
  f.remove();
  return out;
};
await test('ui-progress: at 16px it measures the same with the token files and without', async () => {
  stage.replaceChildren();
  const withTokens = await frameOf(true), without = await frameOf(false);
  eq([withTokens[2], withTokens[3]], [150, ['0px', '6px', '6px', '12px']], 'first: with the tokens, half filled, and the indeterminate dashes and gaps 6px (a handle\'s width at 16px)');
  eq(without, withTokens, 'without the tokens: the same thickness, corner, fill and dash lengths (the colours are the named fallbacks)');
});
