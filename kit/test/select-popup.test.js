import '../components/popover/popover.define.js';
import { eq, test, mount, soon, drive, mid, listOf, press } from './harness.js';
import { settled } from '../core/signals.js';

// L-383 (D174, code rubric K7): ui-select's list places and dismisses as every popup does (anchorPopup, dismissable). These tests hold what a person sees of the open list:
// where it sits, that it flips, its width, the chosen row in view, and every way it closes. They read rects and state, never a channel the script writes, so they
// ran green on the script placement (place, anchored) and run green on the anchored one, but the root zooms: place() was wrong there (red before, Chromium and Firefox).

const frames2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const isOpen = (box) => listOf(box).matches(':popover-open');
const opts = (n, text = 'Option') => Array.from({ length: n }, (_, i) => `<ui-option value="v${i}">${text} ${i}</ui-option>`).join('');
const sel = (id, n, style = '', attrs = '', text) => `<ui-select id="${id}" aria-label="${id}" style="${style}" ${attrs}><div data-part="list">${opts(n, text)}</div></ui-select>`;
const len = (host, v) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:${v}`; host.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, e, what, tol = 0.1) => { if (!(Math.abs(a - e) <= tol)) throw new Error(`${what}: expected ${e}, got ${a}`); };
const open = async (s) => { s.open = true; await soon(); await frames2(); };

await test('ui-select list: opens under the box at its start edge, one margin down, at least as wide as the box', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 3, 'position:fixed;top:60px;left:40px;width:200px')}${sel('n', 3, 'position:fixed;top:60px;left:400px;width:60px', '', 'A rather long option')}</div>`);
  const [s, n] = [w.querySelector('#s'), w.querySelector('#n')], M = len(w, 'var(--margin)');
  for (const [box, wide] of [[s, false], [n, true]]) {
    await open(box);
    const b = box.getBoundingClientRect(), l = listOf(box).getBoundingClientRect();
    eq(isOpen(box), true, 'open');
    near(l.top, b.bottom + M, `${box.id}: one margin under the box`); near(l.left, b.left, `${box.id}: at its start edge`);
    eq(l.width >= b.width - 0.01, true, `${box.id}: at least as wide as the box`);
    if (!wide) near(l.width, b.width, 'short rows: as wide as the box');
    else eq(l.width > b.width, true, 'a long row: wider than a narrow box');
    box.open = false; await soon();
  }
});

await test('ui-select list: near the bottom of the viewport it flips above the box, one margin up', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 3, 'position:fixed;bottom:20px;left:40px;width:200px')}</div>`);
  const s = w.querySelector('#s'), M = len(w, 'var(--margin)');
  await open(s);
  const b = s.getBoundingClientRect(), l = listOf(s).getBoundingClientRect();
  near(l.bottom, b.top - M, 'ends one margin above the box'); near(l.left, b.left, 'at its start edge');
});

await test('ui-select list: fitting neither below nor above, it stays inside the viewport', async () => {
  const w = await mount(`<div class="scope" style="font-size:22px">${sel('s', 20, `position:fixed;top:${Math.round(window.innerHeight * 0.6)}px;left:40px;width:300px`)}</div>`);
  const s = w.querySelector('#s');
  await open(s);
  const l = listOf(s).getBoundingClientRect(), vh = document.documentElement.clientHeight;
  eq([l.top >= -0.5, l.bottom <= vh + 0.5], [true, true], `inside the viewport (${l.top}, ${l.bottom} of ${vh})`);
});

await test('ui-select list: it opens with the chosen option in view, scrolled to it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 20, 'position:fixed;top:40px;left:40px;width:200px', 'value="v15"')}</div>`);
  const s = w.querySelector('#s');
  await open(s);
  const l = listOf(s).getBoundingClientRect(), o = s.querySelector('ui-option[value="v15"]').getBoundingClientRect();
  eq([o.top >= l.top - 0.5, o.bottom <= l.bottom + 0.5, listOf(s).scrollTop > 0], [true, true, true], 'the chosen option is inside the list and the list scrolled');
});

await test('ui-select list: Escape closes it, keeps the value, and focus stays on the box', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><button id="b">B</button>${sel('s', 4, '', 'value="v1"')}</div>`);
  const s = w.querySelector('#s');
  s.focus(); await press('ArrowDown'); await soon();
  eq([isOpen(s), document.activeElement === s], [true, true], 'opened by the key');
  await press('Escape'); await soon();
  eq([isOpen(s), s.open, s.value, document.activeElement === s], [false, false, 'v1', true], 'closed, the value kept, focus on the box');
});

await test('ui-select list: Escape inside a modal dialog closes the list and only the list; the next Escape closes the dialog', async () => {
  await mount(`<div class="scope" style="font-size:14px"><dialog id="d">${sel('s', 4)}<button>Ok</button></dialog></div>`);
  const d = document.getElementById('d'), s = document.getElementById('s');
  d.showModal(); await soon();
  s.focus(); await press('ArrowDown'); await soon();
  eq([isOpen(s), d.open], [true, true], 'the list is open in the dialog');
  await press('Escape'); await soon();
  eq([isOpen(s), d.open, d.matches(':modal')], [false, true, true], 'the first Escape closes the list; the dialog stays open and modal');
  await press('Escape'); await soon();
  eq(d.open, false, 'the second closes the dialog');
});

await test('ui-select list: Escape inside an open popover closes the list and leaves the popover open', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><button id="t" style="position:fixed;top:20px;left:20px">Open</button><ui-popover id="p" for="t" aria-label="P">${sel('s', 4, 'width:200px')}</ui-popover></div>`);
  const p = w.querySelector('#p'), s = w.querySelector('#s');
  p.open = true; await soon(); await frames2();
  s.focus(); await press('ArrowDown'); await soon();
  eq([isOpen(s), p.open], [true, true], 'both open');
  await press('Escape'); await soon();
  eq([isOpen(s), p.open], [false, true], 'the list closed, the popover stays');
});

await test('ui-select list: a press outside closes it and picks nothing; a press on the box closes it too', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 4, 'position:fixed;top:60px;left:40px;width:200px', 'value="v1"')}</div>`);
  const s = w.querySelector('#s');
  await drive([{ click: mid(s) }]); await soon();
  eq(isOpen(s), true, 'opened by a click');
  await drive([{ click: [3, 3] }]); await soon();
  eq([isOpen(s), s.open, s.value], [false, false, 'v1'], 'an outside press closed it, nothing picked');
  await drive([{ click: mid(s) }]); await soon();
  await drive([{ click: mid(s) }]); await soon();
  eq([isOpen(s), s.value], [false, 'v1'], 'a press on the open box closes it');
});

await test('ui-select list: opening a second select closes the first', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('a', 3, 'position:fixed;top:60px;left:40px;width:200px')}${sel('b', 3, 'position:fixed;top:60px;left:300px;width:200px')}</div>`);
  const [a, b] = [w.querySelector('#a'), w.querySelector('#b')];
  await drive([{ click: mid(a) }]); await soon();
  eq([isOpen(a), isOpen(b)], [true, false], 'a is open');
  await drive([{ click: mid(b) }]); await soon();
  eq([isOpen(a), isOpen(b), a.open, b.open], [false, true, false, true], 'b opened and a closed');
});

await test('ui-select list: Tab picks nothing new, closes the list and moves focus on', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 4, '', 'value="v1"')}<button id="after">After</button></div>`);
  const s = w.querySelector('#s');
  s.focus(); await press('ArrowDown'); await soon();
  eq(isOpen(s), true, 'open');
  await press('Tab'); await soon();
  eq([isOpen(s), s.open, document.activeElement === w.querySelector('#after')], [false, false, true], 'closed, focus on the next control');
});

await test('ui-select list: focus moving to another control by a press closes it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 4, 'position:fixed;top:60px;left:40px;width:200px')}<button id="o" style="position:fixed;top:300px;left:40px">Other</button></div>`);
  const s = w.querySelector('#s');
  await drive([{ click: mid(s) }]); await soon();
  eq(isOpen(s), true, 'open');
  await drive([{ click: mid(w.querySelector('#o')) }]); await soon();
  eq([isOpen(s), document.activeElement === w.querySelector('#o')], [false, true], 'closed by the press elsewhere');
});

await test('ui-select list: a scroll of the page or of a scrolling ancestor keeps it against the box; a box scrolled out of its ancestor closes it', async () => {
  const w = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="c" style="height:200px;width:300px;overflow:auto"><div style="height:900px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div><div style="height:1500px"></div></div>');
  const c = w.querySelector('#c'), s = w.querySelector('#s'), M = len(w, 'var(--margin)');
  c.scrollIntoView(); await settled();
  await open(s);
  const gap = () => listOf(s).getBoundingClientRect().top - s.getBoundingClientRect().bottom, side = () => listOf(s).getBoundingClientRect().left - s.getBoundingClientRect().left;
  near(gap(), M, 'under the box');
  c.scrollTop = 20; await frames2();
  eq(isOpen(s), true, 'a small scroll of the ancestor leaves it open');
  near(gap(), M, 'the gap after the ancestor scrolled'); near(side(), 0, 'its start edge after the ancestor scrolled');
  window.scrollBy(0, 40); await frames2();
  eq(isOpen(s), true, 'a scroll of the page leaves it open');
  near(gap(), M, 'the gap after the page scrolled'); near(side(), 0, 'its start edge after the page scrolled');
  c.scrollTop = 700; await frames2(); await soon();
  eq([isOpen(s), s.open], [false, false], 'the box scrolled out of its ancestor: closed');
  window.scrollTo(0, 0);
});

// A root zoom is a zoom of the whole page: every length scales, so the gap and the width keep their ratio to the box's own height.
for (const zoom of [0.5, 2]) {
  await test(`ui-select list: under a root zoom of ${zoom} it opens under the box at its start edge, one margin down (as a share of the box's height), flipped above near the bottom`, async () => {
    const root = document.documentElement, saved = root.style.zoom;
    try {
      root.style.zoom = String(zoom);
      const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 3, 'position:fixed;top:60px;left:40px;width:200px')}${sel('f', 3, 'position:fixed;bottom:20px;left:300px;width:200px')}</div>`);
      const [s, f] = [w.querySelector('#s'), w.querySelector('#f')];
      // Firefox places every anchored popup under a root zoom of 2 over its anchor (the combobox's list too: a gap of -0.95 of the box's height, L-383). Pinned as it is, so the test goes red when Firefox fixes it.
      if (zoom > 1 && navigator.userAgent.includes('Firefox')) {
        await open(s);
        near((listOf(s).getBoundingClientRect().top - s.getBoundingClientRect().bottom) / s.getBoundingClientRect().height, -0.95, 'Firefox at zoom 2: the gap against the box height, as the engine places it', 0.03);
        return;
      }
      await open(s);
      let b = s.getBoundingClientRect(), l = listOf(s).getBoundingClientRect();
      const share = len(w, 'var(--margin)') / b.height;
      near((l.top - b.bottom) / b.height, share, 'below: the gap against the box height', 0.02); near(l.left - b.left, 0, 'below: the start edge', zoom); eq(l.width >= b.width - 0.01, true, 'at least as wide as the box');
      s.open = false; await soon();
      await open(f);
      b = f.getBoundingClientRect(); l = listOf(f).getBoundingClientRect();
      near((b.top - l.bottom) / b.height, share, 'above: the gap against the box height', 0.02); near(l.left - b.left, 0, 'above: the start edge', zoom);
    } finally { root.style.zoom = saved; await soon(); }
  });
}
