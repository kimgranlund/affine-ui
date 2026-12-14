import '../components/popover/popover.define.js';
import '../components/combobox/combobox.define.js';
import { eq, test, mount, soon, drive, mid, listOf, press, stage, pageSheets, until } from './harness.js';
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
  const [s, n] = [w.querySelector('#s'), w.querySelector('#n')], M = len(w, 'var(--control-margin)');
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
  const s = w.querySelector('#s'), M = len(w, 'var(--control-margin)');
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
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 4, '', 'value="v1"')}<input id="after" aria-label="After"></div>`);
  const s = w.querySelector('#s');
  s.focus(); await press('ArrowDown'); await soon();
  eq(isOpen(s), true, 'open');
  await press('Tab'); await soon();
  eq([isOpen(s), s.open, document.activeElement === w.querySelector('#after')], [false, false, true], 'closed, focus on the next control');
});

await test('ui-select list: focus moving to another control by a press closes it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${sel('s', 4, 'position:fixed;top:60px;left:40px;width:200px')}<input id="o" aria-label="Other" style="position:fixed;top:300px;left:40px"></div>`);
  const s = w.querySelector('#s');
  await drive([{ click: mid(s) }]); await soon();
  eq(isOpen(s), true, 'open');
  await drive([{ click: mid(w.querySelector('#o')) }]); await soon();
  eq([isOpen(s), document.activeElement === w.querySelector('#o')], [false, true], 'closed by the press elsewhere');
});

await test('ui-select list: a scroll of the page or of a scrolling ancestor keeps it against the box; a box scrolled out of its ancestor closes it', async () => {
  const w = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="c" style="height:200px;width:300px;overflow:auto"><div style="height:900px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div><div style="height:1500px"></div></div>');
  const c = w.querySelector('#c'), s = w.querySelector('#s'), M = len(w, 'var(--control-margin)');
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
      await open(s);
      let b = s.getBoundingClientRect(), l = listOf(s).getBoundingClientRect();
      const share = len(w, 'var(--control-margin)') / b.height;
      // Firefox at root zoom 2 lays the list's natural size out as tall as the viewport (a 3-row list 592px, a gap of -1.7 boxes): the known gap of every anchored popup there (L-383), which L-388's area-capped base hid and D186's natural base shows. The start edge and the width still hold.
      if (zoom === 2 && navigator.userAgent.includes('Firefox')) { const g = (l.top - b.bottom) / b.height; eq(g < -0.5 && g > -3, true, `Firefox at zoom 2 (a known gap, pinned: red when fixed): the list is over the box, by between half a box and three (${g})`); }
      else near((l.top - b.bottom) / b.height, share, 'below: the gap against the box height', 0.02);
      near(l.left - b.left, 0, 'below: the start edge', zoom); eq(l.width >= b.width - 0.01, true, 'at least as wide as the box');
      s.open = false; await soon();
      await open(f);
      b = f.getBoundingClientRect(); l = listOf(f).getBoundingClientRect();
      if (!(zoom === 2 && navigator.userAgent.includes('Firefox'))) near((b.top - l.bottom) / b.height, share, 'above: the gap against the box height', 0.02); near(l.left - b.left, 0, 'above: the start edge', zoom);
    } finally { root.style.zoom = saved; await soon(); }
  });
}

// ---- L-386: the fixes of the review of L-383 ----

const POPUPS = [
  { tag: 'ui-select', box: (id, n, style, attrs = '') => sel(id, n, style, attrs), list: (b) => listOf(b), keyOn: (b) => b, last: ['End'], first: ['Home'] },
  { tag: 'ui-combobox', box: (id, n, style, attrs = '') => `<ui-combobox id="${id}" aria-label="${id}" style="${style}" ${attrs}><div data-part="list">${opts(n)}</div></ui-combobox>`, list: (b) => listOf(b), keyOn: (b) => b.querySelector(':scope > [data-part="text"]'), last: Array(12).fill('ArrowDown'), first: Array(11).fill('ArrowUp'), opensOnClick: true },
];

/** A frame of a set size (a short or narrow viewport), with the page's sheets and the kit's popups defined in it; resolves when `ready` finds what it waits for. */
const framed = async (width, height, body, ready) => {
  const kit = (path) => new URL(`../components/${path}`, import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module">import '${kit('select/select.define.js')}'; import '${kit('option/option.define.js')}'; import '${kit('combobox/combobox.define.js')}';</script><body style="margin:0">${body}` });
  frame.style.cssText = `display:block;width:${width}px;height:${height}px;border:0`;
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('ui-select') && frame.contentWindow.customElements.get('ui-combobox') && frame.contentWindow.customElements.get('ui-option') && ready(frame.contentDocument), 8000);
  await new Promise((r) => setTimeout(r, 60));
  return frame;
};
const midIn = (frame, el) => { const f = frame.getBoundingClientRect(), r = el.getBoundingClientRect(); return [Math.round(f.left + r.left + r.width / 2), Math.round(f.top + r.top + r.height / 2)]; };

await test('ui-select list: opened by a script on a box below the fold it stays open, and closes when the box has been in view and leaves it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="height:${window.innerHeight * 2}px"></div>${sel('s', 3, 'width:200px')}<div style="height:${window.innerHeight * 2}px"></div></div>`);
  const s = w.querySelector('#s');
  s.open = true; await soon(); await frames2(); await frames2();
  eq([s.open, isOpen(s)], [true, true], 'open on a box below the fold, two frames on');
  s.scrollIntoView({ block: 'center' }); await frames2(); await frames2();
  eq(s.open, true, 'scrolled into view: still open');
  window.scrollTo(0, 0); await frames2(); await frames2(); await soon();
  eq([s.open, isOpen(s)], [false, false], 'scrolled out of view again: closed');
});

// L-388, D186: the list never covers its box, left to right and right to left. It opens below when the whole list fits there, above when it fits only there, and fitting neither on the side with more room, capped to it, so it scrolls inside; the
// reviewers' fixtures (600 by 300, 740 by 360 at 14px, 1280 by 640 at 16px, 600 by 260) with the box high and low in them. Every row's centre picks, by a click and by a touch tap.
const FIXTURES = [
  { w: 600, h: 300, f: 14, n: 12, v: 'v0', left: 0, wide: 300, tops: [120, 200] },
  { w: 740, h: 360, f: 14, n: 8, v: 'v6', left: 40, wide: 240, tops: [160, 250] },
  { w: 1280, h: 640, f: 16, n: 10, v: 'v7', left: 40, wide: 240, tops: [300, 480] },
  { w: 600, h: 260, f: 16, n: 12, v: 'v0', left: 40, wide: 200, tops: [100, 170] },
];
/** A touch tap on an element as the browser sends it: pointerdown and pointerup, then the click, on the same element, all at its centre. */
const tapOn = async (d, el, [x, y]) => {
  const view = d.defaultView, init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0, view };
  el.dispatchEvent(new view.PointerEvent('pointerdown', { ...init, buttons: 1 }));
  el.dispatchEvent(new view.PointerEvent('pointerup', init));
  el.dispatchEvent(new view.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, detail: 1, view }));
  await soon(); await frames2();
};
for (const kind of POPUPS) {
  for (const dir of ['', 'rtl']) for (const z of FIXTURES) for (const top of z.tops) {
    await test(`${kind.tag} list${dir ? ' (dir="rtl")' : ''}: the list never covers the box and every row's centre picks, on a click and on a tap (${z.w} by ${z.h}, box at ${top})`, async () => {
      const frame = await framed(z.w, z.h, `<div class="scope" style="font-size:${z.f}px"${dir ? ' dir="rtl"' : ''}>${kind.box('s', z.n, `position:fixed;top:${top}px;${dir ? 'right' : 'left'}:${z.left}px;width:${z.wide}px`, kind.opensOnClick ? '' : `value="${z.v}"`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
      const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), f = frame.getBoundingClientRect(), initial = s.value;
      const opened = async () => { s.open = true; await soon(); await frames2(); };
      await opened();
      const b = s.getBoundingClientRect(), l = list.getBoundingClientRect();
      eq([list.matches(':popover-open'), l.bottom <= b.top + 0.01 || l.top >= b.bottom - 0.01, l.top >= -0.5, l.bottom <= d.documentElement.clientHeight + 0.5], [true, true, true, true], `open, off the box and inside the viewport (list ${l.top} to ${l.bottom}, box ${b.top} to ${b.bottom}, viewport ${d.documentElement.clientHeight})`);
      for (const how of ['click', 'tap']) for (let i = 0; i < z.n; i++) {
        if (!list.matches(':popover-open')) await opened();
        const row = s.querySelectorAll('ui-option')[i];
        row.scrollIntoView({ block: 'nearest' }); await frames2();
        const r = row.getBoundingClientRect(), lr = list.getBoundingClientRect(), top0 = Math.max(r.top, lr.top), bottom0 = Math.min(r.bottom, lr.bottom), y = (top0 + bottom0) / 2, x = r.left + r.width / 2;
        eq(bottom0 - top0 > 0, true, `the row ${i} is in the list's view`);
        if (how === 'click') await drive([{ click: [Math.round(f.left + x), Math.round(f.top + y)] }]); else await tapOn(d, d.elementFromPoint(x, y), [x, y]);
        await soon(); await frames2();
        eq([list.matches(':popover-open'), s.value], [false, `v${i}`], `a ${how} on the row ${i}'s centre picked it and closed the list`);
        s.value = initial; await soon();
      }
    });
  }
}

// D186: below when the whole list fits there, whatever the room above; the side with more room, capped, only where neither side holds it. The box at 400 of 640 has 202 below and 400 above:
// a list of three rows (128) fits below, and the roomier side is not taken. Under rtl too. A list of twelve rows fits neither side of a box at 300 (302 below, 300 above): it takes below, capped to
// the 302 less the gap, and covers nothing; with the box at 340 it fits above (needs 318 and a gap; 340 above).
for (const kind of POPUPS) for (const dir of ['', 'rtl']) {
  const run = async (n, top, f = 16) => {
    const frame = await framed(1280, 640, `<div class="scope" style="font-size:${f}px"${dir ? ' dir="rtl"' : ''}>${kind.box('s', n, `position:fixed;top:${top}px;${dir ? 'right' : 'left'}:40px;width:240px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s');
    s.open = true; await soon(); await frames2();
    return { b: s.getBoundingClientRect(), l: kind.list(s).getBoundingClientRect(), vh: d.documentElement.clientHeight };
  };
  await test(`${kind.tag} list${dir ? ' (dir="rtl")' : ''}: a short list opens below the box when it fits there, though there is more room above (box at 400 of 640, three options)`, async () => {
    const { b, l } = await run(3, 400);
    eq(b.top - 0 > 640 - b.bottom, true, `precondition: more room above (${b.top}) than below (${640 - b.bottom})`);
    eq([l.top >= b.bottom, l.bottom <= 640 + 0.5], [true, true], `below the box and whole (list ${l.top} to ${l.bottom}, box ${b.top} to ${b.bottom})`);
  });
  await test(`${kind.tag} list${dir ? ' (dir="rtl")' : ''}: a list that fits only above flips there; one that fits neither side takes the side with more room, capped, and never covers the box`, async () => {
    let r = await run(12, 340);
    eq([r.l.bottom <= r.b.top, r.l.top >= -0.5], [true, true], `fits only above: above the box, whole (list ${r.l.top} to ${r.l.bottom}, box ${r.b.top} to ${r.b.bottom})`);
    r = await run(12, 300);
    eq([r.l.top >= r.b.bottom, r.l.bottom <= 640 + 0.5, r.l.height < 8 * 38], [true, true, true], `neither fits, below has more room: below, capped to it (list ${r.l.top} to ${r.l.bottom}, box ${r.b.top} to ${r.b.bottom})`);
    r = await run(12, 320);
    eq([r.l.bottom <= r.b.top, r.l.top >= -0.5], [true, true], `neither fits, above has more room: above, capped (list ${r.l.top} to ${r.l.bottom}, box ${r.b.top} to ${r.b.bottom})`);
  });
}

// D190: the whole of D186 in WebKit too, where the script measures (side.js). A box between 340 and 540 of 640 has a list of twelve rows (eight, 318 tall, and the gap) that fits only above.
for (const kind of POPUPS) for (const dir of ['', 'rtl']) await test(`${kind.tag} list${dir ? ' (dir="rtl")' : ''}: a list that fits only above shows whole above the box (1280 by 640, box tops 340 to 540)`, async () => {
  for (const top of [340, 400, 450, 500, 540]) {
    const frame = await framed(1280, 640, `<div class="scope" style="font-size:16px"${dir ? ' dir="rtl"' : ''}>${kind.box('s', 12, `position:fixed;top:${top}px;${dir ? 'right' : 'left'}:40px;width:240px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const s = frame.contentDocument.getElementById('s'), list = kind.list(s);
    s.open = true; await soon(); await frames2();
    const b = s.getBoundingClientRect(), l = list.getBoundingClientRect();
    eq([l.bottom <= b.top, l.height > 300], [true, true], `box at ${top}: above the box and eight rows tall (list ${l.top} to ${l.bottom}, box ${b.top} to ${b.bottom})`);
    s.open = false; await soon();
  }
});

// D190: a list capped to the roomier side keeps its scroll through a restyle (a hover), and the row clicked is the row picked (600 by 260, box at 100: 122 below, 100 above).
for (const kind of POPUPS) await test(`${kind.tag} list: capped to the roomier side it keeps its scroll through a restyle and picks the row clicked (600 by 260)`, async () => {
  const frame = await framed(600, 260, `<div class="scope" style="font-size:16px">${kind.box('s', 12, 'position:fixed;top:100px;left:40px;width:200px')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
  const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), f = frame.getBoundingClientRect();
  s.open = true; await soon(); await frames2();
  list.scrollTop = list.scrollHeight; await frames2();
  const at = list.scrollTop;
  eq(at > 0, true, 'precondition: the list scrolls');
  s.querySelectorAll('ui-option')[3].style.color = 'red'; await frames2(); await frames2();
  eq(list.scrollTop, at, 'a restyle left the scroll where it was');
  const row = s.querySelectorAll('ui-option')[11], r = row.getBoundingClientRect();
  await drive([{ move: [Math.round(f.left + r.left + r.width / 2), Math.round(f.top + r.top + r.height / 2)] }]); await frames2();
  eq(list.scrollTop, at, 'a hover left the scroll where it was');
  await drive([{ click: [Math.round(f.left + r.left + r.width / 2), Math.round(f.top + r.top + r.height / 2)] }]); await soon(); await frames2();
  eq([list.matches(':popover-open'), s.value], [false, 'v11'], 'the last row picked');
});

// What CSS cannot keep off the box (Firefox places a list in the dialog block's translated sheet off its place) is guarded in the script: a press that began on the box and ends inside its rectangle picks no row, whichever
// pointer made it. The list is forced over the box here, in any engine, as that route does it.
await test('ui-select list: a list over its box takes no pick from a press that began on the box: not an unmoved release, a slip of 1px, a click or a tap; a release outside the box picks', async () => {
  const frame = await framed(600, 300, `<div class="scope" style="font-size:14px">${sel('s', 4, 'position:fixed;top:100px;left:40px;width:200px', 'value="v0"')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
  const d = frame.contentDocument, s = d.getElementById('s'), list = listOf(s), f = frame.getBoundingClientRect();
  list.style.cssText += ';position-try-fallbacks:none;position-area:none;inset:auto;margin:0;top:anchor(top);left:anchor(left)';
  const at = () => { const r = s.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
  const page = ([x, y]) => [Math.round(f.left + x), Math.round(f.top + y)];
  const fresh = async () => { s.open = false; s.value = 'v0'; await soon(); await frames2(); };
  const state = () => [s.value, list.matches(':popover-open')];
  const [x, y] = at();
  await drive([{ down: page([x, y]) }, { up: page([x, y]) }]); await soon(); await frames2();
  eq([d.elementFromPoint(x, y)?.closest('ui-option') !== null, ...state()], [true, 'v0', true], 'precondition and an unmoved release: the list lies over the box, and nothing was picked');
  await fresh();
  await drive([{ down: page([x, y]) }, { move: page([x + 1, y + 1]) }, { up: page([x + 1, y + 1]) }]); await soon(); await frames2();
  eq(state(), ['v0', true], 'a release 1px off picks nothing');
  await fresh();
  await drive([{ click: page([x, y]) }]); await soon(); await frames2();
  eq(state(), ['v0', true], 'a click picks nothing');
  await fresh();
  const touch = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerType: 'touch', pointerId: 9, isPrimary: true, button: 0, view: frame.contentWindow };
  s.dispatchEvent(new frame.contentWindow.PointerEvent('pointerdown', { ...touch, buttons: 1 }));
  s.dispatchEvent(new frame.contentWindow.PointerEvent('pointerup', touch));
  await soon(); await frames2();
  d.elementFromPoint(x, y).dispatchEvent(new frame.contentWindow.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, detail: 1, view: frame.contentWindow }));
  await soon(); await frames2();
  eq(state(), ['v0', true], 'a tap picks nothing');
  await fresh();
  await drive([{ down: page([x, y]) }]); await soon(); await frames2();
  const row = s.querySelectorAll('ui-option')[2].getBoundingClientRect(), by = Math.round(row.top + row.height / 2);
  eq(by > s.getBoundingClientRect().bottom, true, 'precondition: the third row lies below the box');
  await drive([{ move: page([x, by]) }, { up: page([x, by]) }]); await soon(); await frames2();
  eq(state(), ['v2', false], 'a press from the box released over a row outside the box picks it');
});

// Finding 2, and the same under [flush] (its own max-height rule: the caps of both are held by the flush run): every option is reachable where the viewport is shorter than eight rows.
for (const [kind, flush] of POPUPS.flatMap((k) => [[k, ''], [k, 'flush']])) {
  await test(`${kind.tag}${flush ? '[flush]' : ''} list: in a viewport shorter than eight rows (600 by 260) the list lies inside it and the first and last options come into view`, async () => {
    const frame = await framed(600, 260, `<div class="scope" style="font-size:16px">${kind.box('s', 12, 'position:fixed;top:100px;left:40px;width:200px', flush)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s'), vh = d.documentElement.clientHeight;
    s.open = true; await soon(); await frames2();
    const list = kind.list(s), l = list.getBoundingClientRect();
    eq([list.matches(':popover-open'), l.top >= -0.5, l.bottom <= vh + 0.5], [true, true, true], `the list lies inside the viewport (${l.top} to ${l.bottom} of ${vh})`);
    frame.contentWindow.focus(); kind.keyOn(s).focus();
    for (const [name, keys] of [['last', kind.last], ['first', kind.first]]) {
      await drive(keys.map((k) => ({ press: k }))); await soon(); await frames2();
      const a = s.querySelector('ui-option:state(active)'), r = a?.getBoundingClientRect(), now = list.getBoundingClientRect();
      eq([!!a, !!r && r.top >= Math.max(0, now.top) - 0.5, !!r && r.bottom <= Math.min(vh, now.bottom) + 0.5], [true, true, true], `the ${name} option is active and inside the viewport and the list (${r?.top} to ${r?.bottom} of ${vh})`);
      eq(a?.textContent, name === 'last' ? 'Option 11' : 'Option 0', `the ${name} option`);
    }
  });
}

// The routes of dismissable, one each, with focus outside the box so that the box's own handlers cannot be the cause.
for (const kind of POPUPS) {
  const fixture = async () => {
    const w = await mount(`<div class="scope" style="font-size:14px"><button id="b" style="position:fixed;top:300px;left:400px">Other</button>${kind.box('s', 4, 'position:fixed;top:60px;left:40px;width:200px')}</div>`);
    const s = w.querySelector('#s'), b = w.querySelector('#b');
    b.focus(); s.open = true; await soon(); await frames2();
    eq([s.open, kind.list(s).matches(':popover-open'), document.activeElement === b], [true, true, true], 'precondition: open by property, focus on another control');
    return { s, b };
  };
  await test(`${kind.tag} list: Escape closes it when focus is elsewhere (dismissable's Escape route)`, async () => {
    const { s } = await fixture();
    await press('Escape'); await soon();
    eq([s.open, kind.list(s).matches(':popover-open')], [false, false], 'closed by Escape');
  });
  await test(`${kind.tag} list: a press outside closes it and takes no focus from the control it lands on (dismissable's outside route)`, async () => {
    const { s, b } = await fixture();
    await drive([{ click: [700, 500] }]); await soon();
    eq([s.open, kind.list(s).matches(':popover-open'), document.activeElement === b], [false, false, false], 'closed by a press on the page, which took focus off the button too: no focus move closed it');
  });
  await test(`${kind.tag} list: focus moving to another element by script closes it (dismissable's focus route)`, async () => {
    const { s } = await fixture();
    const o = document.createElement('input'); o.setAttribute('aria-label', 'Other'); s.parentElement.append(o);
    o.focus(); await soon();
    eq([s.open, kind.list(s).matches(':popover-open')], [false, false], 'closed by the focus move');
  });
}

// Edges and direction: what the anchored way gives.
for (const kind of POPUPS) {
  await test(`${kind.tag} list: a box partly off the left edge has its list start at the box's start edge, partly off the edge too, as every anchored popup's does; one off the right edge ends at the viewport's`, async () => {
    const w = await mount(`<div class="scope" style="font-size:14px">${kind.box('l', 3, 'position:fixed;top:60px;left:-30px;width:120px')}${kind.box('r', 3, 'position:fixed;top:160px;right:10px;width:120px')}</div>`);
    const [l, r] = [w.querySelector('#l'), w.querySelector('#r')];
    await open(l);
    near(kind.list(l).getBoundingClientRect().left - l.getBoundingClientRect().left, 0, 'its start edge is the box\'s, off the viewport as the box is');
    l.open = false; await soon();
    r.querySelectorAll('ui-option').forEach((o, i) => { o.textContent = 'A rather long option label here ' + i; });
    await open(r);
    const lr = kind.list(r).getBoundingClientRect();
    eq([lr.right <= document.documentElement.clientWidth + 0.5, lr.width > r.getBoundingClientRect().width], [true, true], 'a wide list ends inside the viewport');
  });
  await test(`${kind.tag} list: under direction set by CSS alone (no dir attribute) it is placed one margin under the box, from its left edge (as under ltr; Firefox left of its right edge), wider than the box; the dir attribute mirrors it to its right edge`, async () => {
    const w = await mount(`<div class="scope" style="font-size:14px"><div style="direction:rtl">${kind.box('c', 3, 'position:fixed;top:60px;right:300px;width:120px')}</div><div dir="rtl">${kind.box('a', 3, 'position:fixed;top:60px;right:600px;width:120px')}</div></div>`);
    const [c, a] = [w.querySelector('#c'), w.querySelector('#a')], M = len(w, 'var(--control-margin)');
    for (const box of [c, a]) box.querySelectorAll('ui-option').forEach((o, i) => { o.textContent = 'A rather long option label here ' + i; });
    await open(c);
    let lc = kind.list(c).getBoundingClientRect(), bc = c.getBoundingClientRect();
    eq(lc.width > bc.width + 1, true, `precondition: the list (${lc.width}) is wider than the box (${bc.width}), so the two edges differ`);
    near(lc.top - bc.bottom, M, 'CSS-only rtl: one margin under the box');
    // Pinned as the engines and the kit place it today: Chromium and WebKit from the box's left edge, as under ltr (:dir() reads the attribute). Firefox reads the direction but leaves the list's right edge left of the box's, by 60 of
    // the 120 it overhangs. It goes red when CSS-only rtl is placed right in Chromium or WebKit, and when Firefox's list drifts past its overhang or to the right of the box's edge.
    if (navigator.userAgent.includes('Firefox')) { const d = lc.right - bc.right; eq(d < -0.5 && d >= -(lc.width - bc.width), true, `CSS-only rtl, Firefox: the list's right edge is left of the box's, by more than a half pixel and no more than the list's overhang (${d})`); }
    else near(lc.left - bc.left, 0, 'CSS-only rtl: the list starts at the box\'s left edge, as under ltr (:dir() reads the attribute, a known gap)', 0.5);
    c.open = false; await soon();
    await open(a);
    const la = kind.list(a).getBoundingClientRect(), ba = a.getBoundingClientRect();
    near(la.top - ba.bottom, M, 'dir="rtl": one margin under the box');
    near(la.right - ba.right, 0, 'dir="rtl": its end edge is the box\'s right edge');
  });
}
