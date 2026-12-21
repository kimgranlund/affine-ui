// Tests of the breadcrumb pattern (kit/patterns/breadcrumb). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/breadcrumb/breadcrumb.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('breadcrumb.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, scheme = 'light', wrap = '') => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><nav class="breadcrumb" id="n" aria-label="Breadcrumb"><ol>`
  + '<li id="l1"><a id="a1" href="#home">Home</a></li><li id="l2"><a id="a2" href="#docs">Docs</a></li><li id="l3"><a id="a3" aria-current="page">Patterns</a></li></ol></nav></div>';
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern breadcrumb at ${f}px: items in one row --control-gutter apart, a separator --control-gutter before each later link, no list marker or margin`, async () => {
    await mount(markup(f));
    const scope = $('n').parentElement, r = (id) => $(id).getBoundingClientRect(), g = token(scope, '--control-gutter'), ol = getComputedStyle($('n').firstElementChild);
    near(r('l2').left - r('l1').right, g, 'first to second item');
    near(r('l3').left - r('l2').right, g, 'second to third item');
    eq(r('a2').left - r('l2').left > g, true, 'the separator glyph takes room before the link');
    near(parseFloat(getComputedStyle($('l2'), '::before').marginInlineEnd), g, 'separator to link');
    eq([r('l1').top === r('l2').top, r('l2').top === r('l3').top], [true, true], 'one row');
    eq([ol.listStyleType, ol.marginTop, ol.paddingLeft], ['none', '0px', '0px'], 'no marker, margin or padding');
    eq(getComputedStyle($('l2'), '::before').content, '"/" / ""', 'separator, with an empty alternative text');
  });
}

await test('pattern breadcrumb: links muted, the current page ink and 600, the separator edge, in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, scheme));
    const scope = $('n').parentElement;
    eq([getComputedStyle($('a1')).color, getComputedStyle($('a3')).color, getComputedStyle($('l2'), '::before').color], [colorIn(scope, 'var(--color-muted)'), colorIn(scope, 'var(--color-ink)'), colorIn(scope, 'var(--color-edge)')], `${scheme}: muted, ink, edge`);
    eq([getComputedStyle($('a3')).fontWeight, getComputedStyle($('a1')).textDecorationLine], ['600', 'none'], `${scheme}: weight, no underline`);
    seen.push(getComputedStyle($('a3')).color);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern breadcrumb: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, 'light', '--pattern-breadcrumb-gap: 20px; --pattern-breadcrumb-fg: rgb(1, 2, 3); --pattern-breadcrumb-current-fg: rgb(4, 5, 6); --pattern-breadcrumb-separator-fg: rgb(7, 8, 9); --pattern-breadcrumb-current-font-weight: 300'));
  const r = (id) => $(id).getBoundingClientRect();
  near(r('l2').left - r('l1').right, 20, 'gap');
  eq([getComputedStyle($('a1')).color, getComputedStyle($('a3')).color, getComputedStyle($('l2'), '::before').color, getComputedStyle($('a3')).fontWeight], ['rgb(1, 2, 3)', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)', '300'], 'set properties');
});
