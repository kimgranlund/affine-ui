// Tests of the pagination pattern (kit/patterns/pagination). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/pagination/pagination.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('pagination.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, scheme = 'light', wrap = '') => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><nav class="pagination" id="n" aria-label="Pagination"><ul>`
  + '<li><a id="prev" href="#p1" aria-label="Previous page" aria-disabled="true">&lt;</a></li><li><a id="p1" href="#p1" aria-current="page">1</a></li><li><a id="p2" href="#p2">2</a></li>'
  + '<li><span id="gap" aria-hidden="true">...</span></li><li><button id="p98" type="button">98</button></li><li><a id="next" href="#p2" aria-label="Next page">&gt;</a></li></ul></nav></div>';
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern pagination at ${f}px: each item --control-height tall and at least as wide, --control-text-edge from its edge to its text, radius --radius-control, items --control-gutter apart`, async () => {
    await mount(markup(f));
    const scope = $('n').parentElement, r = (id) => $(id).getBoundingClientRect(), h = token(scope, '--control-height');
    for (const id of ['prev', 'p1', 'p2', 'gap', 'p98', 'next']) { near(r(id).height, h, `${id} height`); eq(r(id).width >= h - 0.02, true, `${id} at least as wide as tall`); }
    near(r('p2').left - r('p1').right, token(scope, '--control-gutter'), 'item to item');
    const st = getComputedStyle($('p98'));
    near(parseFloat(st.paddingLeft) + parseFloat(st.borderLeftWidth), token(scope, '--control-text-edge'), 'edge to text');
    near(parseFloat(st.borderTopLeftRadius), token(scope, '--radius-control'), 'radius');
    near(parseFloat(st.borderTopWidth), token(scope, '--control-border'), 'border width');
    eq(getComputedStyle($('n').firstElementChild).listStyleType, 'none', 'no marker');
  });
}

await test('pattern pagination: the current page in track with an edge border, a disabled item and the gap marker in the disabled role, in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, scheme));
    const scope = $('n').parentElement, cur = getComputedStyle($('p1')), plain = getComputedStyle($('p2'));
    eq([cur.backgroundColor, cur.borderTopColor, cur.color], [colorIn(scope, 'var(--color-track)'), colorIn(scope, 'var(--color-edge)'), colorIn(scope, 'var(--color-ink)')], `${scheme}: current`);
    eq([plain.backgroundColor, plain.borderTopColor, plain.color], ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', colorIn(scope, 'var(--color-ink)')], `${scheme}: plain`);
    eq([getComputedStyle($('prev')).color, getComputedStyle($('gap')).color], [colorIn(scope, 'var(--color-disabled)'), colorIn(scope, 'var(--color-disabled)')], `${scheme}: disabled and gap`);
    seen.push(cur.backgroundColor);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern pagination: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, 'light', '--pattern-pagination-height: 50px; --pattern-pagination-radius: 5px; --pattern-pagination-current-bg: rgb(1, 2, 3); --pattern-pagination-fg: rgb(4, 5, 6); --pattern-pagination-gap: 20px'));
  const r = (id) => $(id).getBoundingClientRect();
  near(r('p2').height, 50, 'height');
  near(r('p2').left - r('p1').right, 20, 'gap');
  eq([getComputedStyle($('p2')).borderTopLeftRadius, getComputedStyle($('p1')).backgroundColor, getComputedStyle($('p2')).color], ['5px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)'], 'set properties');
});
