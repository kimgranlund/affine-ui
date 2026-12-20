// Tests of the separator pattern (kit/patterns/separator). Lane L8, recipes-pages, of docs/loops/parity/plan.md.
// A test loads its own CSS. Every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/separator/separator.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('separator.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><hr class="separator" id="h">`
  + '<div id="row" style="display:flex;align-items:center"><span style="display:block;height:60px">a</span><hr class="separator" id="v" aria-orientation="vertical"><span>b</span></div></div>';
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern separator at ${f}px: a --control-border thick rule across its parent, upright it is --control-border wide and as tall as its row`, async () => {
    await mount(markup(f));
    const w = $('w'), h = $('h').getBoundingClientRect(), v = $('v').getBoundingClientRect(), row = $('row').getBoundingClientRect();
    near(h.height, token(w, '--control-border'), 'horizontal thickness');
    near(h.width, w.getBoundingClientRect().width, 'horizontal length');
    near(v.width, token(w, '--control-border'), 'vertical thickness');
    near(v.height, row.height, 'vertical length is its row');
    eq(getComputedStyle($('h')).margin, '0px', 'no margin');
  });
}

await test('pattern separator: across a flex column and a grid that centre their items', async () => {
  for (const css of ['display:flex;flex-direction:column;align-items:center', 'display:grid;justify-items:center']) {
    const box = await mount(`<div class="scope" style="font-size:14px;width:200px;${css}"><span>a</span><hr class="separator"><span>b</span></div>`);
    const r = box.querySelector('hr').getBoundingClientRect();
    eq([r.width, r.height], [200, 1], css);
  }
});

for (const scheme of ['light', 'dark']) {
  await test(`pattern separator in ${scheme}: --color-line, both orientations`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), want = role(w, '--color-line');
    eq([getComputedStyle($('h')).backgroundColor, getComputedStyle($('v')).backgroundColor], [want, want], 'colour');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-line') !== want, true, 'the other scheme has another line, so this one was read in its own scheme');
  });
}

await test('pattern separator: a public --pattern-separator-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-separator-width:5px;--pattern-separator-color:rgb(1, 2, 3)'));
  eq([$('h').getBoundingClientRect().height, $('v').getBoundingClientRect().width, getComputedStyle($('h')).backgroundColor], [5, 5, 'rgb(1, 2, 3)'], 'properties');
});

stage.replaceChildren();
