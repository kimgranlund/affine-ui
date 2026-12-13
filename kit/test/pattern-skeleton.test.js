// Tests of the skeleton pattern (kit/patterns/skeleton). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/skeleton/skeleton.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('skeleton.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, scheme = 'light', wrap = '') => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><div id="a" class="skeleton" aria-hidden="true"></div><div id="c" class="skeleton" data-shape="circle" aria-hidden="true"></div></div>`;
const $ = (id) => document.getElementById(id);
/** A token's length in px where `at` is: a probe of it as a width. */
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
/** A colour as it computes inside `at`, so the scope's colour-scheme counts. */
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern skeleton at ${f}px: a bar --type-line-body tall and as wide as its scope, radius --radius-control; a circle --control-height square`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, a = $('a'), c = $('c'), ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
    near(ra.height, token(scope, '--type-line-body'), 'bar height');
    near(ra.width, scope.getBoundingClientRect().width, 'bar width');
    near(parseFloat(getComputedStyle(a).borderTopLeftRadius), token(scope, '--radius-control'), 'bar radius');
    near(rc.width, token(scope, '--control-height'), 'circle width');
    near(rc.height, token(scope, '--control-height'), 'circle height');
    eq(getComputedStyle(c).borderTopLeftRadius, '50%', 'circle radius');
    eq([getComputedStyle(a).animationName, getComputedStyle(a).transitionDuration], ['none', '0s'], 'no motion');
  });
}

await test('pattern skeleton: the track colour in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, scheme));
    const scope = $('a').parentElement;
    seen.push(getComputedStyle($('a')).backgroundColor);
    eq(seen.at(-1), colorIn(scope, 'var(--color-track)'), `${scheme}: track`);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern skeleton: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, 'light', '--pattern-skeleton-bg: rgb(1, 2, 3); --pattern-skeleton-height: 33px; --pattern-skeleton-circle-size: 44px; --pattern-skeleton-radius: 5px; --pattern-skeleton-circle-radius: 7px'));
  const a = getComputedStyle($('a')), c = getComputedStyle($('c'));
  eq([a.backgroundColor, a.height, a.borderTopLeftRadius, c.width, c.height, c.borderTopLeftRadius], ['rgb(1, 2, 3)', '33px', '5px', '44px', '44px', '7px'], 'bg, height, radius, circle');
});
