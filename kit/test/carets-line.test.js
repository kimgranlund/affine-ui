// L-143: carets on their line. The tree's and the tree grid's caret is centred on its row (the row's own middle, a control height tall), and the calendar's and
// carousel's controls draw theirs at the small icon size (F) centred in their unchanged boxes. Every expected length is a probe of its token; the three engines run it.
import '../components/tree-item/tree-item.define.js';
import '../components/treegrid/treegrid.define.js';
import '../components/button/button.define.js';
import '../components/avatar/avatar.define.js';
import '../components/input/input.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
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
    const w = stage.firstElementChild, I = token(w, '--control-icon-sm'), H = token(w, '--control-height');
    const rr = row.getBoundingClientRect(), tr = toggle.getBoundingClientRect();
    near(parseFloat(getComputedStyle(toggle, '::before').width), I, `${f}px: the caret is icon-sm`);
    near(tr.top + tr.height / 2 - rr.top, H / 2, `${f}px: the caret's box is centred on the row's line`);
  }
});

await test('ui-treegrid: the caret is centred on its row at 10, 14 and 22px, closed and open', async () => {
  for (const f of [10, 14, 22]) for (const open of [false, true]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:50em"><ui-treegrid aria-label="Files"${open ? ' expanded="kit"' : ''}><table class="index"><thead><tr><th>Name</th></tr></thead><tbody><tr id="kit"><td id="kit-0">kit</td></tr><tr id="core" aria-level="2"><td>core</td></tr></tbody></table></ui-treegrid></div>`);
    const cell = stage.querySelector('#kit-0'), row = stage.querySelector('#kit'), cs = getComputedStyle(cell, '::before');
    // The pseudo has no box to measure, so a real element takes its place with the same computed placement: the caret is painted at the box's top edge (the clip is centred on y = 0), so the probe's top is where it is drawn.
    const probe = Object.assign(document.createElement('i'), { textContent: cs.content.replace(/^"|"$/g, '').replace('\\200b', '\u200b') });
    probe.style.cssText = `display:${cs.display};vertical-align:${cs.verticalAlign};width:${cs.width};line-height:${cs.lineHeight};margin:${cs.margin}`;
    cell.prepend(probe);
    const pr = probe.getBoundingClientRect(), mid = pr.top, rr = row.getBoundingClientRect(); probe.remove();
    near(mid - rr.top, rr.height / 2, `${f}px${open ? ' open' : ''}: the caret's middle is the row's middle`);
  }
});

// L-148: whatever else the first line holds, the caret keeps the offset from its label that a text-only row has. The shapes include one the stylesheet cannot name
// (an inline-block two lines tall); the label's middle is its own box's, and the caret is drawn at the top edge of the box a probe takes from the pseudo's computed style, text included.
const SHAPES = [['text alone', ''], ['an md button', ' <ui-button>Open</ui-button>'], ['an avatar', ' <ui-avatar>AB</ui-avatar>'], ['an input', ' <ui-input aria-label="n"></ui-input>'],
  ['a select', ' <ui-select aria-label="s"><ui-option value="a">A</ui-option></ui-select>'], ['an inline-block two lines tall', ' <span style="display:inline-block;height:2lh;width:2em;background:gainsboro"></span>']];
await test('ui-treegrid: the caret keeps its offset from the label whatever the first line holds, at 10, 14 and 22px', async () => {
  const off = [];
  for (const f of [10, 14, 22]) {
    const got = {};
    for (const [what, inner] of SHAPES) {
      await mount(`<div class="scope" style="font-size:${f}px;width:50em"><ui-treegrid aria-label="Files"><table class="index"><thead><tr><th>Name</th></tr></thead><tbody><tr id="kit"><td id="kit-0"><span id="lab">kit</span>${inner}</td></tr><tr id="core" aria-level="2"><td>core</td></tr></tbody></table></ui-treegrid></div>`);
      const cell = stage.querySelector('#kit-0'), lab = stage.querySelector('#lab'), cs = getComputedStyle(cell, '::before');
      const probe = Object.assign(document.createElement('i'), { textContent: cs.content.replace(/^"|"$/g, '').replace('\\200b', '\u200b') });
      probe.style.cssText = `display:${cs.display};vertical-align:${cs.verticalAlign};width:${cs.width};height:${cs.height};line-height:${cs.lineHeight};margin:${cs.margin}`;
      cell.prepend(probe);
      const pr = probe.getBoundingClientRect(), lr = lab.getBoundingClientRect(); probe.remove();
      got[what] = pr.top - (lr.top + lr.height / 2);
    }
    const base = got['text alone'];
    if (!(Math.abs(base) <= 0.5)) off.push(`${f}px text alone is ${base.toFixed(2)} from its label's middle, not within half a pixel`);
    for (const [what] of SHAPES) if (!(Math.abs(got[what] - base) <= 0.02)) off.push(`${f}px ${what} ${(got[what] - base).toFixed(2)}`);
  }
  if (off.length) throw new Error(`the caret is off a text row's offset from its label (px): ${off.join('; ')}`);
});

for (const [tag, glyph, host] of [['calendar', '--calendar-glyph-size', '<ui-calendar aria-label="Departure" value="2026-11-18"></ui-calendar>'], ['carousel', '--carousel-glyph-size', '<ui-carousel aria-label="Photos" value="a"><div data-part="slides"><figure value="a"><p>A</p></figure><figure value="b"><p>B</p></figure></div></ui-carousel>']]) {
  await test(`ui-${tag}: the previous and next carets are the small icon size, centred in their boxes at 10, 14 and 22px`, async () => {
    for (const f of [10, 14, 22]) {
      await mount(`<div class="scope" style="font-size:${f}px;width:30em">${host}</div>`);
      const F = token(stage.firstElementChild, '--control-icon-sm'), el = stage.querySelector(`ui-${tag}`);
      for (const part of ['prev', 'next']) {
        const box = el.querySelector(`:scope > [data-part="${part}"]`), svg = box.querySelector('svg'), b = box.getBoundingClientRect(), g = svg.getBoundingClientRect();
        near(F, f, `${f}px: the small icon is F`);
        near(g.width, F, `${f}px ${part}: glyph width`); near(g.height, F, `${f}px ${part}: glyph height`);
        near(g.left + g.width / 2, b.left + b.width / 2, `${f}px ${part}: centred across`); near(g.top + g.height / 2, b.top + b.height / 2, `${f}px ${part}: centred down`);
      }
    }
  });
}
