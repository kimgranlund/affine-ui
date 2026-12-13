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
        const over = (listOf(s).getBoundingClientRect().top - s.getBoundingClientRect().bottom) / s.getBoundingClientRect().height;
        eq(over < 0, true, `Firefox at zoom 2: the list lies over the box, as the engine places it (a gap of ${over.toFixed(2)} box heights; -0.95 at 720 high, -0.49 at 800)`);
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

// Finding 1: where the list slid over the box, the release of the press that opened it is under the pointer, over a row.
for (const kind of POPUPS) {
  await test(`${kind.tag} list: a press and release at the same point on the box picks nothing and leaves the list open, even where the list covers the box (600 by 300)`, async () => {
    const frame = await framed(600, 300, `<div class="scope" style="font-size:14px"><div style="height:120px"></div><div style="width:300px">${kind.box('s', 12, '', 'value="v0"')}</div></div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s');
    const [x, y] = midIn(frame, s), before = s.value;
    // A select opens on the press, so its release comes up over the list; a combobox opens on the click, after the release, so nothing is under the pointer when it comes up.
    await drive(kind.opensOnClick ? [{ click: [x, y] }] : [{ down: [x, y] }]); await soon(); await frames2();
    const list = kind.list(s), l = list.getBoundingClientRect(), f = frame.getBoundingClientRect();
    const under = d.elementFromPoint(x - f.left, y - f.top)?.closest('ui-option');
    // The select's list must cover the press point with another row, or the test proves nothing; the combobox's has no release to land on.
    eq(kind.opensOnClick ? [list.matches(':popover-open')] : [list.matches(':popover-open'), l.top <= y - f.top && y - f.top <= l.bottom, !!under && under.getAttribute('value') !== 'v0'], kind.opensOnClick ? [true] : [true, true, true], 'precondition: the list is open (the select\'s covers the press point, with a row other than the chosen one under it)');
    if (!kind.opensOnClick) await drive([{ up: [x, y] }]);
    await soon(); await frames2();
    eq([list.matches(':popover-open'), s.value], [true, before], 'the release picked nothing and the list stays open');
  });
}

// Finding 2: every option is reachable where the viewport is shorter than eight rows.
for (const kind of POPUPS) {
  await test(`${kind.tag} list: in a viewport shorter than eight rows (600 by 260) the list lies inside it and the first and last options come into view`, async () => {
    const frame = await framed(600, 260, `<div class="scope" style="font-size:16px">${kind.box('s', 12, 'position:fixed;top:100px;left:40px;width:200px')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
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
  await test(`${kind.tag} list: under direction set by CSS alone (no dir attribute) it is placed as under ltr, one margin under the box; the dir attribute mirrors it`, async () => {
    const w = await mount(`<div class="scope" style="font-size:14px"><div style="direction:rtl">${kind.box('c', 3, 'position:fixed;top:60px;right:200px;width:120px')}</div><div dir="rtl">${kind.box('a', 3, 'position:fixed;top:60px;right:500px;width:120px')}</div></div>`);
    const [c, a] = [w.querySelector('#c'), w.querySelector('#a')], M = len(w, 'var(--margin)');
    await open(c);
    near(kind.list(c).getBoundingClientRect().top - c.getBoundingClientRect().bottom, M, 'CSS-only rtl: one margin under the box');
    c.open = false; await soon();
    await open(a);
    const la = kind.list(a).getBoundingClientRect(), ba = a.getBoundingClientRect();
    near(kind.list(a).getBoundingClientRect().top - ba.bottom, M, 'dir="rtl": one margin under the box');
    near(la.right - ba.right, 0, 'dir="rtl": its end edge is the box\'s right edge');
  });
}
