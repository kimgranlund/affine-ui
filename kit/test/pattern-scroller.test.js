// Tests of the scroller pattern (kit/patterns/scroller): a box that scrolls sideways around a wide table, so its page does not. A test loads its own CSS.
import { stage, eq, test, mount, press, drive } from './harness.js';

for (const id of ['table', 'scroller']) await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${id}/${id}.css`, import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error(`${id}.css did not load`)), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const cells = (n, tag, text) => Array.from({ length: n }, (_, i) => `<${tag}>${text}${i}</${tag}>`).join('');
const box = (n) => `<div class="scroller" id="s" role="region" aria-label="Revenue by month" tabindex="0"><table class="table" id="t"><thead><tr>${cells(n, 'th scope="col"', 'Month').replaceAll('</th scope="col">', '</th>')}</tr></thead><tbody><tr>${cells(n, 'td', '12,40')}</tr></tbody></table></div>`;
const markup = (f, n, style = '') => `<button type="button" id="before">before</button><div class="scope" id="w" style="width:300px;font-size:${f}px;${style}">${box(n)}</div>`;
const W = (id) => $(id).getBoundingClientRect().width;

for (const [what, style] of [['a block', ''], ['a flex row', 'display:flex;'], ['a flex column', 'display:flex;flex-direction:column;align-items:flex-start;'], ['a grid', 'display:grid;'], ['text that breaks anywhere', 'overflow-wrap:anywhere;']]) {
  await test(`pattern scroller in ${what}, at 10, 14 and 22px: a wide table scrolls in its box, and what holds the box does not scroll`, async () => {
    for (const f of [10, 14, 22]) {
      await mount(markup(f, 12, style));
      const s = $('s'), w = $('w');
      eq([W('s') <= 300.01, s.scrollWidth > s.clientWidth + 1, w.scrollWidth <= w.clientWidth], [true, true, true], `${f}px: box ${W('s')}, inside ${s.scrollWidth}, holder ${w.scrollWidth}`);
      s.scrollLeft = 1e4;
      eq([s.scrollLeft > 0, Math.abs($('t').getBoundingClientRect().right - s.getBoundingClientRect().right) < 1.01], [true, true], `${f}px: the last column can be reached`);
      eq(s.scrollHeight <= s.clientHeight + 1, true, `${f}px: nothing is cut below`);
    }
  });
}

await test('pattern scroller: a table narrower than the line fills it and nothing scrolls; hidden takes no space', async () => {
  await mount(markup(14, 2));
  const s = $('s');
  eq([W('s'), W('t'), s.scrollWidth <= s.clientWidth], [300, 300, true], 'fills the line');
  s.hidden = true; eq(s.getBoundingClientRect().height, 0, 'hidden');
});

await test('pattern scroller: a Tab stop with the focus ring, scrolled by Right; the table keeps its role', async () => {
  await mount(markup(14, 12));
  $('before').focus(); await press('Tab');
  eq(document.activeElement?.id, 's', 'Tab reaches the box');
  const ring = getComputedStyle($('s')), want = getComputedStyle(Object.assign(stage.appendChild(document.createElement('i')), { style: 'outline: var(--color-focus-ring)' }));
  eq([ring.outlineStyle, ring.outlineWidth, ring.outlineColor, ring.outlineOffset], [want.outlineStyle, want.outlineWidth, want.outlineColor, '0px'], 'the focus ring at no offset');
  // Held until it scrolls, as a person holds a key: WebKit animates the scroll and stops it at the key's release, so a press let go at once may move nothing.
  await drive([{ keydown: 'ArrowRight' }]);
  for (let i = 0; i < 100 && !$('s').scrollLeft; i++) await new Promise((r) => setTimeout(r, 20));
  await drive([{ keyup: 'ArrowRight' }]);
  eq($('s').scrollLeft > 0, true, 'Right scrolls it');
  eq(getComputedStyle($('t')).display, 'table', 'the table is still drawn as one');
});

stage.replaceChildren();

await test('pattern scroller: --pattern-scroller-scrollbar-width is its scrollbar\'s width, auto by default, and a thin one leaves the table whole', async () => {
  await mount(markup(14, 12)); const s = $('s'), bar = () => getComputedStyle(s).scrollbarWidth;
  const read = () => getComputedStyle(s).getPropertyValue('--_pattern-scroller-scrollbar-width').trim(); eq(read(), 'auto', 'the value the rule reads, in every engine');
  // Playwright's Firefox hides every scrollbar by its own sheet, and reads none whatever is set.
  const i = $('w').appendChild(document.createElement('i')); i.style.scrollbarWidth = 'thin'; const hides = getComputedStyle(i).scrollbarWidth === 'none'; i.remove();
  eq(bar(), hides ? 'none' : 'auto', 'default');
  $('w').style.setProperty('--pattern-scroller-scrollbar-width', 'thin'); eq(read(), 'thin', 'the same, set above it');
  eq([bar(), s.scrollHeight <= s.clientHeight + 1, s.scrollWidth > s.clientWidth], [hides ? 'none' : 'thin', true, true], 'thin');
});
