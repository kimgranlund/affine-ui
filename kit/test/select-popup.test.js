import '../components/popover/popover.define.js';
import '../components/combobox/combobox.define.js';
import '../components/listbox/listbox.define.js';
import { eq, test, mount, form, soon, drive, mid, listOf, press, stage, pageSheets, until } from './harness.js';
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

// Where a page's own rule lays the list over its box, the script guards it: a press that began on the box and ends inside its rectangle, where the list lies, picks no row, whichever pointer made it; a script's own option.click() picks (its
// point is (0, 0)). The list is forced over the box here after side.js has placed it.
await test('ui-select list: a list over its box takes no pick from a press that began on the box: not an unmoved release, a slip of 1px, a click or a tap; a release outside the box picks', async () => {
  const frame = await framed(600, 300, `<div class="scope" style="font-size:14px">${sel('s', 4, 'position:fixed;top:100px;left:40px;width:200px', 'value="v0"')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
  const d = frame.contentDocument, s = d.getElementById('s'), list = listOf(s), f = frame.getBoundingClientRect();
  const force = () => { if (!list.matches(':popover-open') || list.style.getPropertyPriority('top') === 'important') return; const b = s.getBoundingClientRect(); for (const [p, v] of [['position', 'fixed'], ['inset', 'auto'], ['margin', '0'], ['top', `${b.top}px`], ['left', `${b.left}px`]]) list.style.setProperty(p, v, 'important'); };
  new MutationObserver(force).observe(list, { attributes: true, attributeFilter: ['style'] }); list.addEventListener('toggle', force); // the list lies over the box whenever side.js has placed it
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

// Edges and direction: the list's start edge is the box's, held inside the viewport; the direction is the computed one, so CSS alone mirrors it too.
for (const kind of POPUPS) {
  await test(`${kind.tag} list: a box partly off the left edge has its list held inside the viewport, from its left edge; one off the right edge ends at the viewport's`, async () => {
    const w = await mount(`<div class="scope" style="font-size:14px">${kind.box('l', 3, 'position:fixed;top:60px;left:-30px;width:120px')}${kind.box('r', 3, 'position:fixed;top:160px;right:10px;width:120px')}</div>`);
    const [l, r] = [w.querySelector('#l'), w.querySelector('#r')];
    await open(l);
    eq(kind.list(l).getBoundingClientRect().left >= -0.5, true, 'a box partly off the left edge: its list starts inside the viewport');
    l.open = false; await soon();
    r.querySelectorAll('ui-option').forEach((o, i) => { o.textContent = 'A rather long option label here ' + i; });
    await open(r);
    const lr = kind.list(r).getBoundingClientRect();
    eq([lr.right <= document.documentElement.clientWidth + 0.5, lr.width > r.getBoundingClientRect().width], [true, true], 'a wide list ends inside the viewport');
  });
  await test(`${kind.tag} list: under direction set by CSS alone (no dir attribute) it is placed one margin under the box, mirrored to its right edge as the dir attribute's is`, async () => {
    const w = await mount(`<div class="scope" style="font-size:14px"><div style="direction:rtl">${kind.box('c', 3, 'position:fixed;top:60px;right:300px;width:120px')}</div><div dir="rtl">${kind.box('a', 3, 'position:fixed;top:60px;right:600px;width:120px')}</div></div>`);
    const [c, a] = [w.querySelector('#c'), w.querySelector('#a')], M = len(w, 'var(--control-margin)');
    for (const box of [c, a]) box.querySelectorAll('ui-option').forEach((o, i) => { o.textContent = 'A rather long option label here ' + i; });
    await open(c);
    let lc = kind.list(c).getBoundingClientRect(), bc = c.getBoundingClientRect();
    eq(lc.width > bc.width + 1, true, `precondition: the list (${lc.width}) is wider than the box (${bc.width}), so the two edges differ`);
    near(lc.top - bc.bottom, M, 'CSS-only rtl: one margin under the box');
    near(lc.right - bc.right, 0, 'CSS-only rtl: the list ends at the box\'s right edge (the list\'s computed direction, not the dir attribute)', 0.5);
    c.open = false; await soon();
    await open(a);
    const la = kind.list(a).getBoundingClientRect(), ba = a.getBoundingClientRect();
    near(la.top - ba.bottom, M, 'dir="rtl": one margin under the box');
    near(la.right - ba.right, 0, 'dir="rtl": its end edge is the box\'s right edge');
  });
}

// ---- L-394 (D194): one invariant table over select and combobox: the reviewers' sweeps, held ----
// The list is placed by one script in every engine. Each case opens a list in a frame of a set size and holds, whatever the engine and direction: the list is off its box and inside the viewport; D186's side (below when the whole list
// fits, above when only there, else the roomier side, capped); every row hit-tests to itself once scrolled to, and, in the 12 cases `pressed` names (each spot once per kind, every size and both directions among them: D248), the first, a middle and the last pick by a click, the first and last by a tap; nothing picks from the box (a click, a 1px slip,
// a tap, a second click); the chosen row is in view when it opens. Then, while it is open: options added, a filter to one row and back (combobox), a resize, a page scroll, each re-placing it; root and ancestor zoom; the box
// at each viewport edge with a list wider than it.
const TEXT = 'A rather long option label here';
const boxOf = (kind, n, style, text, value = 'v0') => {
  const rows = Array.from({ length: n }, (_, i) => `<ui-option value="v${i}">${text ?? 'Option'} ${i}</ui-option>`).join('');
  return kind === 'ui-select' ? `<ui-select id="s" aria-label="s" style="${style}" value="${value}"><div data-part="list">${rows}</div></ui-select>` : `<ui-combobox id="s" aria-label="City" style="${style}"><div data-part="list">${rows}</div></ui-combobox>`;
};
const spotStyle = (spot, dir, z) => `position:fixed;${spot.t !== undefined ? `top:${spot.t}px;` : ''}${spot.b !== undefined ? `bottom:${spot.b}px;` : ''}${spot.l !== undefined ? `left:${spot.l}px;` : ''}${spot.r !== undefined ? `right:${spot.r}px;` : ''}${spot.start ? `${dir ? 'right' : 'left'}:${z.left}px;` : ''}width:${spot.w ?? z.wide}px`;
const SPOTS = (z) => [
  { name: 'high', t: z.tops[0], start: true }, { name: 'low', t: z.tops[1], start: true },
  { name: 'top edge', t: 0, start: true }, { name: 'bottom edge', b: 0, start: true },
  { name: 'left edge', t: Math.round(z.h / 2 - 20), l: 0, w: 120, text: TEXT }, { name: 'right edge', t: Math.round(z.h / 2 - 20), r: 0, w: 120, text: TEXT },
];
const expectSide = (nat, below, above) => {
  const tie = (a, b) => Math.abs(a - b) < 1.5;
  if (tie(nat, below) || tie(nat, above) || tie(below, above)) return null;
  return nat <= below ? 'below' : nat <= above ? 'above' : below > above ? 'below' : 'above';
};
/** Every invariant of an open list in `frame`, against the box; `fresh` adds the chosen row in view. Returns the side the list took. */
const holds = async (frame, s, list, label, { fresh = false, chosen = null } = {}) => {
  await frames2(); await frames2();
  const d = frame.contentDocument, vw = frame.clientWidth, vh = frame.clientHeight;
  const b = s.getBoundingClientRect(), l = list.getBoundingClientRect();
  const dir = frame.contentWindow.getComputedStyle(s).direction, zf = l.width / (parseFloat(frame.contentWindow.getComputedStyle(list).width) || l.width);
  const host = s.parentElement, M = len(host, 'var(--control-margin)'), cap = len(host, 'calc(8 * var(--control-height) + 2 * var(--control-margin))');
  eq(list.matches(':popover-open'), true, `${label}: open`);
  const side = l.top >= b.bottom - 0.01 ? 'below' : l.bottom <= b.top + 0.01 ? 'above' : 'COVER';
  eq([side !== 'COVER', l.top >= -0.5, l.bottom <= vh + 0.5, l.left >= -0.5, l.right <= vw + 0.5], [true, true, true, true, true], `${label}: off the box and inside the viewport (list ${l.left}..${l.right} x ${l.top}..${l.bottom}, box ${b.top}..${b.bottom}, viewport ${vw} x ${vh})`);
  near(side === 'below' ? l.top - b.bottom : b.top - l.bottom, M, `${label}: one margin from the box`, 0.6);
  const natural = Math.min((list.scrollHeight + list.offsetHeight - list.clientHeight) * zf, cap), want = expectSide(natural, vh - b.bottom - M, b.top - M);
  if (want) eq(side, want, `${label}: D186's side (list ${natural} tall; room ${vh - b.bottom - M} below, ${b.top - M} above)`);
  const room = side === 'below' ? vh - b.bottom - M : b.top - M;
  eq(l.height <= Math.max(Math.min(natural, room), 0) + 0.6 || l.height <= len(host, 'calc(var(--control-height) + 2 * var(--control-margin))') + 0.6, true, `${label}: capped to its room (${l.height} of ${room}; ${natural} wanted)`);
  const startEdge = dir === 'rtl' ? Math.abs(l.right - b.right) : Math.abs(l.left - b.left);
  eq(startEdge <= 1 || l.left <= 0.5 || l.right >= vw - 0.5, true, `${label}: at the box's start edge or against the viewport's (list ${l.left}..${l.right}, box ${b.left}..${b.right})`);
  let chosenSeen = null;
  if (fresh && chosen) { const r = s.querySelector(`ui-option[value="${chosen}"]`).getBoundingClientRect(), q = list.getBoundingClientRect(); chosenSeen = r.top >= Math.max(0, q.top) - 0.5 && r.bottom <= Math.min(vh, q.bottom) + 0.5; }
  const rows = [...s.querySelectorAll('ui-option')].filter((o) => !o.hidden);
  for (const [i, row] of rows.entries()) {
    row.scrollIntoView({ block: 'nearest' });
    const r = row.getBoundingClientRect(), q = list.getBoundingClientRect(), y = (Math.max(r.top, q.top, 0) + Math.min(r.bottom, q.bottom, vh)) / 2, x = r.left + r.width / 2;
    eq(Math.min(r.bottom, q.bottom, vh) - Math.max(r.top, q.top, 0) > 0.5 && d.elementFromPoint(x, y)?.closest('ui-option') === row, true, `${label}: row ${i} comes into view and answers at its centre`);
  }
  list.scrollTop = 0;
  return { side, chosenSeen };
};
const SIZES = FIXTURES;
// The placement holds at every size, spot and direction, and `holds` asks each row for the element at its centre, which is what a press meets. What a press does with it is one code path wherever the list lies, so the real clicks and taps, a second a case,
// are made in 12 of the 96: for each kind every spot once, between them every size and both directions.
const pressed = (dir, z, spot) => { const i = SPOTS(z).findIndex((s) => s.name === spot.name); return SIZES[i % SIZES.length] === z && (i % 2 ? 'rtl' : '') === dir; };
for (const kind of POPUPS) for (const dir of ['', 'rtl']) for (const z of SIZES) for (const spot of SPOTS(z)) {
  await test(`${kind.tag} list${dir ? ' (dir="rtl")' : ''}: the placement invariants${pressed(dir, z, spot) ? ', and real clicks and taps' : ''}, the box at its ${spot.name} (${z.w} by ${z.h} at ${z.f}px)`, async () => {
    const frame = await framed(z.w, z.h, `<div class="scope" style="font-size:${z.f}px"${dir ? ' dir="rtl"' : ''}>${boxOf(kind.tag, z.n, spotStyle(spot, dir, z), spot.text, z.v)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), f = frame.getBoundingClientRect(), initial = s.value;
    s.open = true; await soon(); await frames2();
    const first = await holds(frame, s, list, 'opened', { fresh: true, chosen: kind.tag === 'ui-select' ? z.v : null });
    if (kind.tag === 'ui-select') eq(first.chosenSeen, true, 'the chosen row is in view when it opens');
    if (spot.text) eq(list.getBoundingClientRect().width > s.getBoundingClientRect().width + 1, true, 'precondition: the list is wider than its box');
    if (!pressed(dir, z, spot)) return;
    const page = ([x, y]) => [Math.round(f.left + x), Math.round(f.top + y)], at = () => { const r = s.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
    const reopen = async () => { if (!list.matches(':popover-open')) { s.open = true; await soon(); await frames2(); } };
    const picks = async (how, which) => {
      for (const i of which) {
        await reopen();
        const row = s.querySelectorAll('ui-option')[i]; row.scrollIntoView({ block: 'nearest' }); await frames2();
        const r = row.getBoundingClientRect(), q = list.getBoundingClientRect(), y = (Math.max(r.top, q.top, 0) + Math.min(r.bottom, q.bottom, z.h)) / 2, x = r.left + r.width / 2;
        if (how === 'click') await drive([{ click: page([x, y]) }]); else await tapOn(d, d.elementFromPoint(x, y), [x, y]);
        await soon(); await frames2();
        eq([list.matches(':popover-open'), s.value], [false, `v${i}`], `a ${how} on row ${i}'s centre picked it and closed the list`);
        s.value = initial; await soon();
      }
    };
    await picks('click', [0, z.n >> 1, z.n - 1]);
    await picks('tap', [0, z.n - 1]);
    // Nothing picks from the box: a click, a slip of 1px, a tap, a second click.
    s.open = false; await soon(); await frames2();
    const keep = s.value, [bx, by] = at();
    await drive([{ click: page([bx, by]) }]); await soon(); await frames2();
    eq([list.matches(':popover-open'), s.value], [true, keep], 'a click on the box opened the list and picked nothing');
    await drive([{ click: page(at()) }]); await soon(); await frames2();
    eq(s.value, keep, 'a second click on the box picks nothing');
    s.open = false; await soon();
    await drive([{ down: page([bx, by]) }, { move: page([bx + 1, by + 1]) }, { up: page([bx + 1, by + 1]) }]); await soon(); await frames2();
    eq(s.value, keep, 'a slip of 1px picks nothing');
    s.open = false; await soon();
    const view = frame.contentWindow, touch = { bubbles: true, cancelable: true, composed: true, clientX: bx, clientY: by, pointerType: 'touch', pointerId: 9, isPrimary: true, button: 0, view };
    s.dispatchEvent(new view.PointerEvent('pointerdown', { ...touch, buttons: 1 })); s.dispatchEvent(new view.PointerEvent('pointerup', touch));
    await soon(); await frames2();
    d.elementFromPoint(bx, by).dispatchEvent(new view.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: bx, clientY: by, detail: 1, view }));
    await soon(); await frames2();
    eq(s.value, keep, 'a tap on the box picks nothing');
  });
}

// While it is open, the list follows what changes under it: options added, a filter to one row and back (combobox), the frame resized, the page scrolled, a root zoom and an ancestor's zoom.
for (const kind of POPUPS) for (const dir of ['', 'rtl']) {
  const open740 = async (n, extra = '', style = 'position:fixed;top:120px;width:240px') => {
    const frame = await framed(740, 360, `<div class="scope" style="font-size:14px;${extra}"${dir ? ' dir="rtl"' : ''}>${boxOf(kind.tag, n, `${style};${dir ? 'right' : 'left'}:40px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s);
    s.open = true; await soon(); await frames2();
    return { frame, d, s, list };
  };
  const tag = `${kind.tag} list${dir ? ' (dir="rtl")' : ''}`;
  await test(`${tag}: options added while it is open re-place it (3 rows below the box, then 12: neither side holds them, so below, capped)`, async () => {
    const { frame, d, s, list } = await open740(3);
    const a = await holds(frame, s, list, 'three rows');
    eq(a.side, 'below', 'three rows fit below');
    for (let i = 3; i < 12; i++) { const o = d.createElement('ui-option'); o.setAttribute('value', `v${i}`); o.textContent = `Option ${i}`; list.append(o); }
    const b = await holds(frame, s, list, 'twelve rows');
    eq(b.side, 'below', 'twelve rows: the roomier side');
  });
  await test(`${tag}: the frame resized while it is open re-places it, shorter and taller`, async () => {
    const { frame, s, list } = await open740(6);
    await holds(frame, s, list, 'at 360');
    frame.style.height = '250px'; await frames2(); await soon();
    await holds(frame, s, list, 'resized to 250');
    frame.style.height = '460px'; await frames2(); await soon();
    await holds(frame, s, list, 'resized to 460');
  });
  await test(`${tag}: a page scroll while it is open moves it with the box (the box 150px lower in a page scrolled by 150, 12 options)`, async () => {
    const frame = await framed(740, 360, `<div class="scope" style="font-size:14px;position:relative;height:1200px"${dir ? ' dir="rtl"' : ''}>${boxOf(kind.tag, 12, `position:absolute;top:300px;width:240px;${dir ? 'right' : 'left'}:40px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s);
    frame.contentWindow.scrollTo(0, 200); await frames2();
    s.open = true; await soon(); await frames2();
    await holds(frame, s, list, 'box at 100');
    for (const y of [120, 40, 250]) { frame.contentWindow.scrollTo(0, y); await frames2(); await soon(); await holds(frame, s, list, `scrolled to ${y}`); }
  });
  for (const [zoomOn, zoom] of [['html', 0.5], ['html', 2], ['scope', 2], ['scope', 0.5]]) {
    await test(`${tag}: under a ${zoomOn === 'html' ? 'root' : 'ancestor'} zoom of ${zoom} it is off the box and inside the viewport, below, above and capped`, async () => {
      for (const [top, n] of [[60, 3], [250, 3], [140, 12]]) {
        const frame = await framed(740, 360, `<div class="scope" style="font-size:14px${zoomOn === 'scope' ? `;zoom:${zoom}` : ''}"${dir ? ' dir="rtl"' : ''}>${boxOf(kind.tag, n, `position:fixed;top:${top / zoom}px;width:200px;${dir ? 'right' : 'left'}:${40 / zoom}px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
        if (zoomOn === 'html') { frame.contentDocument.documentElement.style.zoom = String(zoom); await frames2(); }
        const s = frame.contentDocument.getElementById('s'), list = kind.list(s);
        s.open = true; await soon(); await frames2();
        await holds(frame, s, list, `${zoomOn} zoom ${zoom}, box at ${top}, ${n} rows`);
      }
    });
  }
}
await test('ui-combobox list: filtered to one row it is one row tall and sits against the box, and restored it grows back (D186, below and above)', async () => {
  for (const top of [100, 250]) {
    const frame = await framed(740, 360, `<div class="scope" style="font-size:14px">${boxOf('ui-combobox', 12, `position:fixed;top:${top}px;left:40px;width:240px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const s = frame.contentDocument.getElementById('s'), list = listOf(s);
    s.open = true; await soon(); await frames2();
    await holds(frame, s, list, `box at ${top}, all rows`);
    const row = len(s.parentElement, 'calc(var(--control-height) + 2 * var(--control-margin))');
    frame.contentWindow.focus(); POPUPS[1].keyOn(s).focus();
    await drive([{ type: '11' }]); await soon(); await frames2(); await frames2();
    eq(s.querySelectorAll('ui-option:not([hidden])').length, 1, 'the filter left one row');
    let l = list.getBoundingClientRect();
    eq(l.height <= row + 0.6, true, `one row tall (${l.height} of ${row})`);
    await holds(frame, s, list, `box at ${top}, one row`);
    await drive([{ press: 'Backspace' }, { press: 'Backspace' }]); await soon(); await frames2(); await frames2();
    eq(s.querySelectorAll('ui-option:not([hidden])').length, 12, 'the filter cleared');
    l = list.getBoundingClientRect();
    await holds(frame, s, list, `box at ${top}, restored`);
  }
});

// ---- L-398 (D197): a box that moves by layout alone closes its list; a pinch is placed against the visible band; the guard and the script's parts, each held ----
// The box in flow at the frame's left, its list below it. Each move below is layout alone: no scroll, no resize of the window, no change of the box's or the list's size.
const MOVES = {
  'a block inserted above the box': (d) => { const above = d.createElement('div'); above.style.height = '50px'; d.getElementById('wrap').before(above); },
  "the box's margin-top": (d) => { d.getElementById('s').style.marginTop = '50px'; },
  "an ancestor's transform": (d) => { d.getElementById('wrap').style.transform = 'translateY(50px)'; },
  'the box moved sideways': (d) => { d.getElementById('wrap').style.paddingLeft = '200px'; },
  "an ancestor's zoom set": (d) => { d.getElementById('wrap').style.zoom = '1.5'; },
};
for (const kind of POPUPS) for (const [what, move] of Object.entries(MOVES)) {
  await test(`${kind.tag} list: ${what} while it is open closes it, and a click on the box picks nothing (D197)`, async () => {
    const frame = await framed(740, 360, `<div class="scope" style="font-size:14px"><div id="wrap" style="padding:40px">${boxOf(kind.tag, 3, 'width:240px', undefined, 'v1')}</div></div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    // The frame is brought into the page's view first: a box that left the page's view would close the list on its own (the select's own observer), and the move would go unproved.
    frame.scrollIntoView({ block: 'start' }); await frames2();
    const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), f = frame.getBoundingClientRect(), keep = s.value;
    s.open = true; await soon(); await frames2();
    eq(list.matches(':popover-open'), true, 'precondition: open');
    move(d); await frames2(); await frames2(); await soon();
    eq([s.open, list.matches(':popover-open')], [false, false], `${what}: the list closed with its box`);
    const r = s.getBoundingClientRect();
    await drive([{ click: [Math.round(f.left + r.left + r.width / 2), Math.round(f.top + r.top + r.height / 2)] }]); await soon(); await frames2();
    eq(s.value, keep, 'a click on the box picked nothing');
  });
}
for (const kind of POPUPS) {
  await test(`${kind.tag} list (dir="rtl"): a box that shrinks, or scrolls with the page, keeps its list and re-places it (D197)`, async () => {
    // Right to left, the list's end edge is the box's: a box that narrows with its start edge fixed moves that edge, and nothing else changes (the box shrinks inside the rectangle the move watch hugs, so only the size observer sees it; the long row keeps the list's width, so the list's own size observer sees nothing).
    const frame = await framed(740, 360, `<div class="scope" style="font-size:14px;position:relative;height:1200px" dir="rtl">${boxOf(kind.tag, 3, 'position:absolute;top:80px;right:320px;width:120px', TEXT)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    frame.scrollIntoView({ block: 'start' }); await frames2();
    const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), M = len(s.parentElement, 'var(--control-margin)');
    s.open = true; await soon(); await frames2();
    const ends = () => list.getBoundingClientRect().right - s.getBoundingClientRect().right;
    near(ends(), 0, 'opened with its end edge on the box\'s');
    s.style.left = '300px'; s.style.right = 'auto'; s.style.width = '60px'; await frames2(); await frames2(); await soon();
    eq(list.matches(':popover-open'), true, 'a box that narrowed did not close its list');
    near(ends(), 0, 'the list followed the narrowed box');
    frame.contentWindow.scrollTo(0, 30); await frames2(); await frames2(); await soon();
    eq(list.matches(':popover-open'), true, 'a scroll did not close it');
    near(list.getBoundingClientRect().top, s.getBoundingClientRect().bottom + M, 'the list followed the box through the scroll');
  });
  await test(`${kind.tag} list: where neither side has a row of room it is held inside the viewport, scrolling (the least height gives way)`, async () => {
    const frame = await framed(740, 70, `<div class="scope" style="font-size:14px">${boxOf(kind.tag, 12, 'position:fixed;top:18px;left:40px;width:240px')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
    const s = frame.contentDocument.getElementById('s'), list = kind.list(s);
    s.open = true; await soon(); await frames2(); await frames2();
    const b = s.getBoundingClientRect(), l = list.getBoundingClientRect();
    eq([l.top >= b.bottom - 0.5 || l.bottom <= b.top + 0.5, l.top >= -0.5, l.bottom <= frame.clientHeight + 0.5], [true, true, true], `off the box and inside the viewport (list ${l.top}..${l.bottom}, box ${b.top}..${b.bottom}, viewport ${frame.clientHeight})`);
  });
  // A pinch zoom shrinks the visual viewport and pans it inside the layout viewport, where a rectangle and a fixed inset are measured. Chromium can pinch a page by CDP, which the suite's pages cannot do (probed by hand, see L-398's result);
  // here the frame's visualViewport is a stand-in for the pinched one (a 2x pinch of this 740 by 360 frame, panned to 100, 60), so the same placement runs in the three engines.
  for (const [what, top, left, rows] of [['below', 80, 140, 3], ['above', 190, 140, 3], ['wide, against the visible right edge', 80, 400, 3]]) {
    await test(`${kind.tag} list: under a pinch of 2 (${what}) it sits one margin from its box inside the visible part of the viewport`, async () => {
      const frame = await framed(740, 360, `<div class="scope" style="font-size:14px">${boxOf(kind.tag, rows, `position:fixed;top:${top}px;left:${left}px;width:240px`)}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
      const d = frame.contentDocument, s = d.getElementById('s'), list = kind.list(s), M = len(s.parentElement, 'var(--control-margin)');
      const view = { width: 370, height: 180, scale: 2, offsetLeft: 100, offsetTop: 60, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(frame.contentWindow, 'visualViewport', { value: view, configurable: true });
      s.open = true; await soon(); await frames2(); await frames2();
      const b = s.getBoundingClientRect(), l = list.getBoundingClientRect();
      eq([l.top >= view.offsetTop - 0.5, l.bottom <= view.offsetTop + view.height + 0.5, l.left >= view.offsetLeft - 0.5, l.right <= view.offsetLeft + view.width + 0.5], [true, true, true, true], `inside the visible band (list ${l.left}..${l.right} x ${l.top}..${l.bottom})`);
      near(what === 'above' ? b.top - l.bottom : l.top - b.bottom, M, 'one margin from the box on the side that fits');
      if (what.startsWith('wide')) near(l.left, Math.min(b.left, view.offsetLeft + view.width - l.width), 'its start edge: the box\'s, held inside the visible right edge');
      else eq(what === 'above' ? l.bottom <= b.top : l.top >= b.bottom, true, 'off the box');
    });
  }
}
await test('ui-select list: a script\'s option.click() picks, also after a real press on a box that lies over the point (0, 0) a script\'s click carries', async () => {
  const frame = await framed(740, 360, `<div class="scope" style="font-size:14px">${boxOf('ui-select', 4, 'position:fixed;top:0;left:0;width:240px')}</div>`, (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
  const d = frame.contentDocument, s = d.getElementById('s'), f = frame.getBoundingClientRect();
  eq(s.value, 'v0', 'precondition: v0');
  await drive([{ click: [Math.round(f.left + 120), Math.round(f.top + 16)] }]); await soon(); await frames2();
  eq(isOpen(s), true, 'the real press opened the list');
  s.querySelector('ui-option[value="v3"]').click(); await soon(); await frames2();
  eq([s.value, isOpen(s)], ['v3', false], 'the script\'s click picked v3 and closed the list');
});

// The user's pick of 2026-12-21, "Follow while open": the list offset tokens move an open list in the next frame, set on the element or on a scope above it, below and above the box, and capped to its room.
// The uncapped lists are short with room to spare, so the change resizes nothing and only the stylesheet can move them; the capped ones sit in a frame 200px tall, where every size scrolls. The first observer delivery after the open is let pass first.
await test('ui-select and ui-combobox list: an open list follows a change of its offset token in the next frame, below, above and capped, at 10, 14 and 22px', async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const gapOf = (b, l) => (l.top >= b.bottom - 0.5 ? ['below', l.top - b.bottom] : ['above', b.top - l.bottom]);
  for (const kind of ['ui-select', 'ui-combobox']) {
    const token = kind === 'ui-select' ? '--select-list-offset' : '--combobox-list-offset';
    for (const size of [10, 14, 22]) {
      for (const where of ['below', 'above', 'capped']) {
        for (const on of ['element', 'scope']) {
          const body = (style, n) => `<div class="scope" style="font-size:${size}px">${boxOf(kind, n, style)}</div>`;
          let s, vh;
          if (where === 'capped') {
            const f = await framed(740, 200, body('position:fixed;top:80px;left:40px;width:200px', 30), (d) => d.getElementById('s')?.getBoundingClientRect().height > 0);
            s = f.contentDocument.getElementById('s'); vh = f.contentDocument.documentElement.clientHeight;
          } else {
            const w = await mount(body(where === 'below' ? 'position:fixed;top:40px;left:40px;width:200px' : 'position:fixed;bottom:20px;left:40px;width:200px', 3));
            s = w.querySelector('#s'); vh = document.documentElement.clientHeight;
          }
          const list = listOf(s), at = on === 'element' ? s : s.parentElement, what = `${kind} at ${size}px, ${where}, the token on the ${on}`;
          s.open = true; await soon(); await frames2(); await frames2();
          const [side, first] = gapOf(s.getBoundingClientRect(), list.getBoundingClientRect());
          near(first, len(s.parentElement, 'var(--control-margin)'), `${what}: one margin off the box at the open`, 0.6);
          if (where === 'capped') eq(list.scrollHeight > list.clientHeight, true, `${what}: precondition, capped to its room and scrolling`);
          else eq(side, where, `${what}: the side`);
          for (const px of [20, 3, 11.5]) {
            at.style.setProperty(token, `${px}px`); await frame();
            const b = s.getBoundingClientRect(), l = list.getBoundingClientRect(), [now, gap] = gapOf(b, l);
            eq(now, side, `${what}: still ${side} at ${px}px`);
            near(gap, px, `${what}: ${px}px off the box in the next frame`, 0.6);
            if (where === 'capped') eq([l.top >= -0.5, l.bottom <= vh + 0.5], [true, true], `${what}: inside the viewport at ${px}px (${l.top}, ${l.bottom} of ${vh})`);
          }
          eq(isOpen(s), true, `${what}: still open`);
          s.open = false; await soon();
        }
      }
    }
  }
});

// Groups in the list of a select and a combobox (Kim, 2026-12-27: close the gaps to Radix), as ui-listbox's (L-440): <div role="group"><div data-part="label">Europe</div><ui-option>…</ui-option></div>.
const GROUPS = '<div role="group" id="g1"><div data-part="label" id="l1">Europe</div><ui-option id="ams" value="ams">Amsterdam</ui-option><ui-option id="ber" value="ber">Berlin</ui-option></div>'
  + '<div role="group" id="g2" aria-label="Own name"><div data-part="label" id="l2">Asia</div><ui-option id="ear" value="ear">Earth</ui-option><ui-option id="tyo" value="tyo">Tokyo</ui-option></div>';
const groupedBox = (tag, attrs = '', groups = GROUPS) => `<ui-${tag} id="s" name="city" aria-label="City" placeholder="City"${attrs}><div data-part="list">${groups}</div></ui-${tag}>`;
const textStart = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects()[0].left; };
const byId = (id) => document.getElementById(id);
const activeId = (s) => s.querySelector('ui-option:state(active)')?.id ?? null;
for (const tag of ['select', 'combobox']) {
  for (const size of [10, 14, 22]) for (const flush of ['', ' flush']) await test(`ui-${tag}: a group's label is the listbox's kicker over its rows (${size}px${flush}): one label line tall, its text where the rows' text starts, the first row right after it, and the list as tall as all of them`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:${size}px;width:300px">${groupedBox(tag, flush)}<ui-listbox aria-label="Beside"${flush}>${GROUPS.replaceAll('id="', 'id="x')}</ui-listbox></div>`);
    const s = byId('s'), w = byId('w'), l1 = byId('l1'), look = (el) => { const c = getComputedStyle(el); return [c.display, c.fontSize, c.lineHeight, c.fontWeight, c.letterSpacing, c.textTransform, c.color, c.height, c.whiteSpace]; };
    await open(s);
    eq(isOpen(s), true, 'open');
    near(l1.getBoundingClientRect().height, len(w, 'var(--type-line-label)'), 'one label line tall');
    near(parseFloat(getComputedStyle(l1).fontSize), len(w, 'var(--type-kicker)'), 'the kicker size');
    near(textStart(l1), textStart(byId('ams')), 'its text over the rows\' text', 0.6);
    near(byId('ams').getBoundingClientRect().top, l1.getBoundingClientRect().bottom, 'the first row right after it');
    eq(look(l1), look(byId('xl1')), 'drawn as a listbox\'s');
    const list = listOf(s), c = getComputedStyle(list), rows = [...list.querySelectorAll('ui-option, [data-part="label"]')].reduce((h, el) => h + el.getBoundingClientRect().height, 0);
    near(list.getBoundingClientRect().height, rows + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom) + parseFloat(c.borderTopWidth) + parseFloat(c.borderBottomWidth), 'the list holds four rows and two labels, whole');
    eq(list.scrollWidth <= list.clientWidth, true, 'no sideways scroll');
  });
  await test(`ui-${tag}: a group is named by its label unless the author named it, and the name goes when the label leaves; the keys, a click on the label and items() pass over the labels`, async () => {
    await form(groupedBox(tag)); const s = byId('s'); await s.settled;
    const names = () => ['g1', 'g2'].map((id) => byId(id).getAttribute('aria-labelledby'));
    eq([names(), byId('g2').getAttribute('aria-label')], [['l1', null], 'Own name'], 'named by its label; the author\'s name stays');
    eq(s.items().map((i) => i.value), ['ams', 'ber', 'ear', 'tyo'], 'items() lists options only');
    await open(s);
    await drive([{ click: mid(byId('l1')) }]); await soon();
    eq([s.value, isOpen(s)], ['', true], 'a click on a label picks nothing and leaves the list open');
    s.open = false; await soon();
    (tag === 'select' ? s : s.querySelector('[data-part="text"]')).focus();
    await press('Alt+ArrowDown', 'ArrowDown'); const first = activeId(s); await press('ArrowDown', 'ArrowDown');
    eq([first, activeId(s)], ['ams', 'ear'], 'Down passes the second label');
    await press('Enter'); eq([s.value, new FormData(s.form).getAll('city')], ['ear', ['ear']], 'chosen, and submitted as without groups');
    byId('l1').remove(); await s.settled; await soon();
    eq(names(), [null, null], 'taken back when the label leaves');
    const late = Object.assign(document.createElement('div'), { textContent: 'Again' }); late.dataset.part = 'label'; byId('g1').prepend(late); await s.settled; await soon();
    eq([names()[0] === late.id, !!late.id], [true, true], 'given when one arrives, with an id');
  });
  await test(`ui-${tag} multiple: options of two groups are chosen together, the labels never`, async () => {
    await form(groupedBox(tag, ' multiple')); const s = byId('s'); await open(s);
    await drive([{ click: mid(byId('ber')) }]); await soon(); await drive([{ click: mid(byId('l2')) }]); await soon(); await drive([{ click: mid(byId('tyo')) }]); await soon();
    eq([[...s.values], new FormData(s.form).getAll('city'), byId('g1').getAttribute('aria-labelledby')], [['ber', 'tyo'], ['ber', 'tyo'], 'l1'], 'both, and the group named');
  });
}
await test('ui-select: typeahead reads the options, never a group\'s label: "e" finds Earth, not Europe\'s first', async () => {
  await mount(groupedBox('select')); const s = byId('s'); await open(s); s.focus();
  await press('e'); eq([activeId(s), byId('g1').getAttribute('aria-labelledby')], ['ear', 'l1'], 'Earth');
});
await test('ui-combobox: the filter reads the options, never a label, and a group it empties is not drawn, its label with it; the label is back when an option is', async () => {
  await mount(groupedBox('combobox')); const s = byId('s'), drawn = () => ['l1', 'l2'].map((id) => byId(id).checkVisibility());
  s.querySelector('[data-part="text"]').focus();
  await drive([{ type: 'to' }]); await soon();
  eq([isOpen(s), drawn(), activeId(s)], [true, [false, true], 'tyo'], '"to": Tokyo alone, under Asia');
  eq(byId('g1').hidden, false, 'the group is not marked hidden: the author\'s attribute is theirs');
  const list = listOf(s), c = getComputedStyle(list);
  near(list.getBoundingClientRect().height, byId('l2').getBoundingClientRect().height + byId('tyo').getBoundingClientRect().height + 2 * (parseFloat(c.paddingTop) + parseFloat(c.borderTopWidth)), 'the emptied group takes no room');
  await press('Backspace', 'Backspace'); await soon();
  eq(drawn(), [true, true], 'emptied: both');
  await drive([{ type: 'europe' }]); await soon();
  eq(isOpen(s), false, 'a label\'s own text matches nothing');
});

for (const tag of ['select', 'combobox']) {
  await test(`ui-${tag}: a group with no option drawn is not drawn, its label with it, whether the options are hidden by their attribute, a class, or a rule on what holds them; one shown again brings it back`, async () => {
    await mount(`<style>.gone { display: none !important }</style>${groupedBox(tag)}`); const s = byId('s'), drawn = () => ['l1', 'l2'].map((id) => byId(id).checkVisibility());
    await open(s); eq(drawn(), [true, true], 'both');
    const both = (f) => ['ams', 'ber'].forEach((id) => f(byId(id)));
    both((o) => { o.hidden = true; }); await soon(); eq(drawn(), [false, true], 'by the attribute');
    byId('ber').hidden = false; await soon(); eq(drawn(), [true, true], 'one back'); byId('ams').hidden = false;
    both((o) => o.classList.add('gone')); await soon(); eq(drawn(), [false, true], 'by a class');
    byId('ber').classList.remove('gone'); await soon(); eq(drawn(), [true, true], 'one back'); byId('ber').className = 'gone';
    s.open = false; await soon(); both((o) => o.classList.remove('gone')); const box = document.createElement('div'); byId('l1').after(box); box.append(byId('ams'), byId('ber')); await soon();
    const rule = document.createElement('style'); rule.textContent = '#g1 > div:not([data-part]) { display: none }'; stage.append(rule);
    await open(s); eq(drawn(), [false, true], 'by a page rule no mutation tells of, read as the list opens');
  });
  await test(`ui-${tag}: Home, and each move to a group's first option, brings the group's label into view above it; a move to another option in view leaves the list where it is, the label out of view; a list too short for both shows the option`, async () => {
    const many = ['Alpha', 'Beta', 'Gamma'].map((g, n) => `<div role="group"><div data-part="label" id="n${n}">${g}</div>${Array.from({ length: 8 }, (_, i) => `<ui-option id="o${n}-${i}" value="${g}${i}">${g} ${i}</ui-option>`).join('')}</div>`).join('');
    await mount(`<div style="padding-top:20px">${groupedBox(tag, '', many)}</div>`); const s = byId('s'), list = listOf(s);
    const inside = (id) => { const l = list.getBoundingClientRect(), b = byId(id).getBoundingClientRect(); return b.top >= l.top - 0.5 && b.bottom <= l.bottom + 0.5; };
    (tag === 'select' ? s : s.querySelector('[data-part="text"]')).focus(); await press('Alt+ArrowDown'); await soon(); await press('ArrowDown');
    const go = async (key, id) => { for (let n = 0; n < 30 && activeId(s) !== id; n++) await press(key); return [activeId(s), inside(id)]; };
    eq(await go('ArrowDown', 'o2-7'), ['o2-7', true], 'the last'); eq(inside('n0'), false, 'the first label scrolled away');
    eq([await go('ArrowUp', 'o1-0'), inside('n1')], [['o1-0', true], true], 'Up to the first of the middle group: its label too');
    if (tag === 'select') { await press('Home'); eq([activeId(s), inside('o0-0')], ['o0-0', true], 'Home'); } else eq(await go('ArrowUp', 'o0-0'), ['o0-0', true], 'Up to the first');
    eq([inside('n0'), list.scrollTop], [true, 0], 'its label, and the list at its top');
    await go('ArrowDown', 'o1-3'); list.scrollTop += byId('o1-1').getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientTop - parseFloat(getComputedStyle(list).paddingTop); await soon();
    const at = list.scrollTop; eq([inside('n1'), inside('o1-2'), inside('o1-3')], [false, true, true], 'the label just above the list\'s top, the options in view');
    await press('ArrowUp'); await soon(); eq([activeId(s), list.scrollTop, inside('n1')], ['o1-2', at, false], 'not the group\'s first: the list stays');
    list.style.setProperty('max-height', `${byId('o1-0').offsetHeight + 12}px`, 'important'); await soon();
    eq(await go('ArrowUp', 'o1-0'), ['o1-0', true], 'no room for both: the option');
  });
}
