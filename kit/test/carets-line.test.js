// L-143: carets on their line. The tree's and the tree grid's caret is centred on its row (the row's own middle, a control height tall), and the calendar's and
// carousel's controls draw theirs at the small icon size (F) centred in their unchanged boxes. Every expected length is a probe of its token; the three engines run it.
import '../components/tree-item/tree-item.define.js';
import '../components/treegrid/treegrid.define.js';
import '../components/calendar/calendar.define.js';
import '../components/carousel/carousel.define.js';
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/index/index.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('index.css did not load')), { once: true });
  document.head.append(link);
});

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('ui-tree-item: the caret is centred on its row at 10, 14 and 22px', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:30em"><ui-tree aria-label="Files"><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="g">Guide</ui-tree-item></div></ui-tree-item></ui-tree></div>`);
    const row = stage.querySelector('ui-tree-item[value="docs"]'), toggle = row.querySelector(':scope > [data-part="toggle"]');
    const w = stage.firstElementChild, I = token(w, '--icon-sm'), H = token(w, '--control-height');
    const rr = row.getBoundingClientRect(), tr = toggle.getBoundingClientRect();
    near(parseFloat(getComputedStyle(toggle, '::before').width), I, `${f}px: the caret is icon-sm`);
    near(tr.top + tr.height / 2 - rr.top, H / 2, `${f}px: the caret's box is centred on the row's line`);
  }
});

await test('ui-treegrid: the caret is centred on its row at 10, 14 and 22px, closed and open', async () => {
  for (const f of [10, 14, 22]) for (const open of [false, true]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:50em"><ui-treegrid aria-label="Files"${open ? ' expanded="kit"' : ''}><table class="index"><thead><tr><th>Name</th></tr></thead><tbody><tr id="kit"><td id="kit-0">kit</td></tr><tr id="core" aria-level="2"><td>core</td></tr></tbody></table></ui-treegrid></div>`);
    const cell = stage.querySelector('#kit-0'), row = stage.querySelector('#kit'), cs = getComputedStyle(cell, '::before');
    // The pseudo has no box to measure, so a real element takes its place with the same computed placement: the caret's middle is this probe's top.
    const probe = Object.assign(document.createElement('i'), {});
    probe.style.cssText = `display:${cs.display};vertical-align:${cs.verticalAlign};width:${cs.width};height:${cs.height};margin:${cs.margin}`;
    cell.prepend(probe);
    const mid = probe.getBoundingClientRect().top, rr = row.getBoundingClientRect(); probe.remove();
    near(mid - rr.top, rr.height / 2, `${f}px${open ? ' open' : ''}: the caret's middle is the row's middle`);
  }
});

for (const [tag, glyph, host] of [['calendar', '--calendar-glyph-size', '<ui-calendar aria-label="Departure" value="2026-11-18"></ui-calendar>'], ['carousel', '--carousel-glyph-size', '<ui-carousel aria-label="Photos" value="a"><div data-part="slides"><figure value="a"><p>A</p></figure><figure value="b"><p>B</p></figure></div></ui-carousel>']]) {
  await test(`ui-${tag}: the previous and next carets are the small icon size, centred in their boxes at 10, 14 and 22px`, async () => {
    for (const f of [10, 14, 22]) {
      await mount(`<div class="scope" style="font-size:${f}px;width:30em">${host}</div>`);
      const F = token(stage.firstElementChild, '--icon-sm'), el = stage.querySelector(`ui-${tag}`);
      for (const part of ['prev', 'next']) {
        const box = el.querySelector(`:scope > [data-part="${part}"]`), svg = box.querySelector('svg'), b = box.getBoundingClientRect(), g = svg.getBoundingClientRect();
        near(F, f, `${f}px: the small icon is F`);
        near(g.width, F, `${f}px ${part}: glyph width`); near(g.height, F, `${f}px ${part}: glyph height`);
        near(g.left + g.width / 2, b.left + b.width / 2, `${f}px ${part}: centred across`); near(g.top + g.height / 2, b.top + b.height / 2, `${f}px ${part}: centred down`);
      }
    }
  });
}
