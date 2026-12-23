// popup-room: a popup that fits neither below nor above its anchor never covers it (L-516; core/popup.js). It takes the side with more room, capped to
// that room less its gap, and scrolls inside; left to right (an area) and right to left (anchor() insets), for every family that floats by core/popup.js
// and is placed by CSS: popover, hover card, tooltip, menu, the date picker's calendar. A select's and a combobox's list place by script (D194; select-popup).
// Each case is placed so the wrong side lands elsewhere: the anchor sits a third of the way down (more room below) or two thirds (more room above).
import '../components/button/button.define.js';
import '../components/popover/popover.define.js';
import '../components/hover-card/hover-card.define.js';
import '../components/tooltip/tooltip.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/calendar/calendar.define.js';
import '../components/date-picker/date-picker.define.js';
import { followRoom } from '../core/popup.js';
import { eq, test, mount, until, pageSheets } from './harness.js';

const r = (el) => el.getBoundingClientRect();
const frames = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.05)) throw new Error(`${what}: expected ${b}, got ${a}`); };

/** Each family: its markup around a trigger `t` (content `tall` px high, or rows enough for it), and how it opens; returns the popup. */
const FAMILIES = {
  popover: {
    markup: (at, tall) => `<ui-button id="t" style="position:fixed;${at}">Open</ui-button><ui-popover id="p" for="t" aria-label="Tall"><div style="height:${tall}px">Tall.</div></ui-popover>`,
    open: async () => { const p = document.getElementById('p'); p.open = true; return p; },
  },
  'hover-card': {
    markup: (at, tall) => `<ui-button id="t" style="position:fixed;${at}">Ada</ui-button><ui-hover-card id="p" for="t"><div style="height:${tall}px">Tall.</div></ui-hover-card>`,
    open: async () => { const p = document.getElementById('p'); p.open = true; return p; },
  },
  tooltip: {
    markup: (at, tall) => `<ui-button id="t" style="position:fixed;${at}">Save</ui-button><ui-tooltip id="p" for="t"><div style="height:${tall}px">Tall.</div></ui-tooltip>`,
    open: async () => { const p = document.getElementById('p'); p.open = true; return p; },
  },
  menu: {
    markup: (at, tall) => `<ui-button id="t" style="position:fixed;${at}">Edit</ui-button><ui-menu id="p" for="t">${'<ui-menu-item>Row</ui-menu-item>'.repeat(Math.ceil(tall / 20))}</ui-menu>`,
    open: async () => { const p = document.getElementById('p'); p.open = true; return p; },
  },
  // The calendar's height is its grid's: the font size is raised until it is taller than either side's room.
  'date-picker': {
    markup: (at) => `<ui-date-picker id="t" aria-label="Departure" value="2026-11-18" style="position:fixed;width:12em;${at}"></ui-date-picker>`,
    open: async () => { const d = document.getElementById('t'); d.open = true; return d.querySelector('[data-part="calendar"]'); },
  },
};

const place = (dir, top) => `top:${top}px;${dir === 'rtl' ? 'right' : 'left'}:40px;`;
const settle = async (p) => { await frames(); await until(() => p.matches(':popover-open'), 1000); await frames(); await frames(); };

for (const [family, { markup, open }] of Object.entries(FAMILIES)) {
  for (const dir of ['ltr', 'rtl']) {
    await test(`popup-room: ${family}${dir === 'rtl' ? ' (dir="rtl")' : ''} fitting neither below nor above takes the side with more room, capped to it less its gap, and never covers its anchor`, async () => {
      const vh = document.documentElement.clientHeight, vw = document.documentElement.clientWidth;
      const tall = Math.round(vh * 0.8);
      let F = 14;
      if (family === 'date-picker') { // measure the calendar once at 14px, then scale its font size so it stands 0.8 of the viewport
        await mount(`<div class="scope" dir="${dir}" style="font-size:14px">${markup(place(dir, 20))}</div>`);
        const cal = await open(); await settle(cal); await document.getElementById('t').settled; await frames();
        const h = r(cal).height;
        if (!(h > 100)) throw new Error(`the calendar at 14px measured ${h}px`);
        F = Math.ceil(14 * tall / h);
      }
      for (const [where, top, want] of [['a third of the way down', Math.round(vh / 3), 'below'], ['two thirds of the way down', Math.round(vh * 2 / 3), 'above']]) {
        await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px">${markup(place(dir, top), tall)}</div>`);
        const p = await open(), t = document.getElementById('t');
        await settle(p);
        const pb = r(p), tb = r(t), st = getComputedStyle(p);
        const side = pb.top >= tb.bottom - 0.05 ? 'below' : pb.bottom <= tb.top + 0.05 ? 'above' : 'COVER';
        const label = `${where}: popup ${pb.top}..${pb.bottom}, anchor ${tb.top}..${tb.bottom}, viewport ${vw} x ${vh}`;
        eq([side, pb.top >= -0.05, pb.bottom <= vh + 0.05, pb.left >= -0.05, pb.right <= vw + 0.05], [want, true, true, true, true], `${label}: on the roomier side, inside the viewport`);
        // Capped to that side's room: its gap from the anchor is its own margin, and it reaches the viewport's edge, so it scrolls the rest.
        if (want === 'below') { near(pb.top, tb.bottom + parseFloat(st.marginTop), `${label}: one gap under its anchor`); near(pb.bottom, vh, `${label}: down to the viewport's bottom`); }
        else { near(pb.bottom, tb.top - parseFloat(st.marginBottom), `${label}: one gap over its anchor`); near(pb.top, 0, `${label}: up to the viewport's top`); }
        eq(p.scrollHeight > p.clientHeight, true, `${label}: its content scrolls inside it`);
        if (dir === 'rtl') near(pb.right, tb.right, `${label}: from its anchor's right edge`);
        else near(pb.left, tb.left, `${label}: from its anchor's left edge`);
        p.hidePopover();
      }
    });
  }
}

// The marks: under rtl flush with the viewport's left edge where the trigger is nearer it than the popup's width; cleared at every close (open = false,
// and removal while open, which fires no toggle); never set beside the trigger (side start or end), which this rule does not place.
const capped = (el) => ['capped', 'capped-above', 'capped-flush'].filter((s) => el.matches(`:state(${s})`));
for (const family of ['popover', 'hover-card', 'tooltip']) {
  const { markup, open } = FAMILIES[family];
  await test(`popup-room: ${family} (dir="rtl") near the left edge, capped, is flush with the viewport's left edge; the marks clear when it closes and when it is removed while open`, async () => {
    const vh = document.documentElement.clientHeight, tall = Math.round(vh * 0.8);
    const wide = markup(`top:${Math.round(vh / 3)}px;left:4px;`, tall).replace('Tall.</div>', 'Tall.</div><div style="width:24em"></div>');
    await mount(`<div class="scope" dir="rtl" style="font-size:14px">${wide}</div>`);
    const p = await open(), t = document.getElementById('t');
    await settle(p);
    const pb = r(p), tb = r(t);
    eq([capped(p), pb.top >= tb.bottom - 0.05], [['capped', 'capped-flush'], true], `capped below, flush (popup ${pb.left}..${pb.right}, trigger ${tb.left}..${tb.right})`);
    near(pb.left, 0, 'flush with the viewport\'s left edge');
    p.open = false;
    await until(() => !p.matches(':popover-open'), 1000); await frames();
    eq(capped(p), [], 'open = false clears the marks');
    p.open = true; await settle(p);
    eq(capped(p).includes('capped'), true, 'open again: capped again');
    p.remove();
    eq(capped(p), [], 'removed while open: the marks are cleared');
  });
  await test(`popup-room: ${family} with side="start" is never marked capped, however tall`, async () => {
    const vh = document.documentElement.clientHeight;
    await mount(`<div class="scope" style="font-size:14px">${markup(`top:${Math.round(vh / 3)}px;left:600px;`, Math.round(vh * 0.8)).replace(' for="t"', ' for="t" side="start"')}</div>`);
    const p = await open();
    await settle(p);
    eq(capped(p), [], 'beside the trigger: no mark');
  });
}

// Taller than the whole viewport no fallback fits, so it stays at its base place, from the trigger's right edge: flush is read from its width, not from where
// the fallbacks left it, or under rtl near the left edge it would run off the viewport with no fallback to bring it back (L-519).
// The tooltip, which has no height cap of its own (a popover's, a hover card's and a menu's stop short of the viewport, so a try still places them).
for (const family of ['tooltip']) {
  const { markup, open } = FAMILIES[family];
  await test(`popup-room: ${family} (dir="rtl") taller than the viewport near its left edge is capped flush with that edge, inside the viewport`, async () => {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, tall = Math.round(vh * 1.3);
    const html = markup(`top:${Math.round(vh / 3)}px;left:4px;`, tall).replace(/<\/ui-(tooltip|menu)>$/, (end) => (family === 'tooltip' ? '<div style="width:20em"></div>' : '<ui-menu-item>A row long enough to be wider than the room</ui-menu-item>') + end);
    await mount(`<div class="scope" dir="rtl" style="font-size:14px">${html}</div>`);
    const p = await open(), t = document.getElementById('t');
    await settle(p);
    const pb = r(p), tb = r(t);
    eq([pb.left >= -0.05, pb.right <= vw + 0.05, pb.top >= -0.05, pb.bottom <= vh + 0.05, pb.top >= tb.bottom - 0.05 || pb.bottom <= tb.top + 0.05], [true, true, true, true, true], `inside the viewport, off the trigger (popup ${pb.left}..${pb.right} x ${pb.top}..${pb.bottom})`);
    near(pb.left, 0, 'flush with the viewport\'s left edge');
  });
}

// Read again while it is open (L-521, D239): content that grows or shrinks, an anchor that changes size, a window resize and a page scroll.
const grow = (family, p, tall) => {
  if (family === 'menu') { const want = Math.ceil(tall / 20); while (p.children.length < want) p.append(document.createElement('ui-menu-item')); while (p.children.length > want) p.lastElementChild.remove(); for (const i of p.children) if (!i.textContent) i.textContent = 'Row'; }
  else if (family === 'date-picker') document.getElementById('t').parentElement.style.fontSize = `${tall}px`;
  else p.firstElementChild.style.height = `${tall}px`;
};
const marks = { menu: ['capped'], default: ['capped', 'capped-above', 'capped-flush'] };
const marked = (family, p) => (marks[family] ?? marks.default).filter((s) => (family === 'date-picker' ? document.getElementById('t') : p).matches(`:state(${s})`));
/** Where a popup stands against its anchor, and whether it is whole inside the viewport. */
const stands = (p, t, vh = document.documentElement.clientHeight) => { const a = r(p), b = r(t); return [a.top >= b.bottom - 0.05 ? 'below' : a.bottom <= b.top + 0.05 ? 'above' : 'COVER', a.top >= -0.05 && a.bottom <= vh + 0.05]; };

for (const [family, { markup, open }] of Object.entries(FAMILIES)) {
  for (const dir of ['ltr', 'rtl']) {
    await test(`popup-room: ${family}${dir === 'rtl' ? ' (dir="rtl")' : ''} whose content grows while it is open takes the roomier side, capped, off its anchor; shrunk again, it is whole and unmarked`, async () => {
      const vh = document.documentElement.clientHeight;
      let small = 60, tall = Math.round(vh * 0.8);
      if (family === 'date-picker') { // its size is its font's: 8px, and the size that stands 0.8 of the viewport
        await mount(`<div class="scope" dir="${dir}" style="font-size:14px">${markup(place(dir, 20))}</div>`);
        const cal = await open(); await settle(cal); tall = Math.ceil(14 * tall / r(cal).height); small = 8;
      }
      for (const [where, top, want] of [['a third of the way down', Math.round(vh / 3), 'below'], ['two thirds of the way down', Math.round(vh * 2 / 3), 'above']]) {
        await mount(`<div class="scope" dir="${dir}" style="font-size:${family === 'date-picker' ? small : 14}px">${markup(place(dir, top), small)}</div>`);
        const p = await open(), t = document.getElementById('t');
        await settle(p);
        const whole = r(p).height;
        eq([stands(p, t)[0] !== 'COVER', marked(family, p)], [true, []], `${where}: small, it fits, unmarked`);
        grow(family, p, tall); await settle(p); await frames();
        eq([...stands(p, t), p.scrollHeight > p.clientHeight, marked(family, p).includes('capped')], [want, true, true, true], `${where}: grown (popup ${r(p).top}..${r(p).bottom}, anchor ${r(t).top}..${r(t).bottom} of ${vh})`);
        grow(family, p, small); await settle(p); await frames();
        const left = p.scrollHeight - p.clientHeight; // within a pixel: Firefox rounds the calendar's fractional height up
        eq([stands(p, t)[0] !== 'COVER', stands(p, t)[1], left <= 1, marked(family, p)], [true, true, true, []], `${where}: shrunk again (${left}px left to scroll)`);
        near(r(p).height, whole, `${where}: shrunk again, as tall as it opened`);
        p.hidePopover();
      }
    });
  }
}

await test('popup-room: a capped popover keeps its scroll when its room is read again, follows its anchor\'s growth and a page scroll, and reads nothing once closed', async () => {
  const vh = document.documentElement.clientHeight, at = Math.round(vh / 3);
  await mount(`<div class="scope" style="font-size:14px"><div id="page" style="position:fixed;inset:0;overflow:auto"><div style="height:${at}px"></div><ui-button id="t">Open</ui-button><div style="height:${vh * 2}px"></div></div><ui-popover id="p" for="t" aria-label="Tall"><div style="height:${Math.round(vh * 0.8)}px">Tall.</div></ui-popover></div>`);
  const p = document.getElementById('p'), t = document.getElementById('t'), page = document.getElementById('page');
  p.open = true; await settle(p);
  eq(stands(p, t), ['below', true], 'opened below, capped');
  p.scrollTop = 40; await frames();
  t.style.minHeight = '60px'; await frames(); await frames();
  eq([...stands(p, t), p.scrollTop], ['below', true, 40], 'its anchor grew: still off it, its own scroll kept');
  t.style.minHeight = ''; await frames();
  // The page scrolls the anchor to the top: the whole of it fits below, unmarked. Back down, it is capped again.
  page.scrollTop = at; await frames(); await frames();
  eq([...stands(p, t), marked('popover', p)], ['below', true, []], 'scrolled to the top, it fits below whole');
  page.scrollTop = 0; await frames(); await frames();
  eq([...stands(p, t), marked('popover', p)], ['below', true, ['capped']], 'scrolled back, it is capped again');
  p.open = false; await until(() => !p.matches(':popover-open'), 1000); await frames();
  let reads = 0; const real = t.getBoundingClientRect; t.getBoundingClientRect = function () { reads++; return real.call(this); };
  page.scrollTop = 30; window.dispatchEvent(new Event('resize')); t.style.minHeight = '50px'; await frames(); await frames();
  eq([reads, marked('popover', p)], [0, []], 'closed, nothing reads its anchor');
});

// A window that changes height while the popup is open: in a frame, whose own window resizes.
for (const family of ['popover', 'hover-card', 'tooltip', 'menu']) {
  await test(`popup-room: ${family} whose window shrinks while it is open takes the roomier side, capped, off its anchor; grown back, it is whole`, async () => {
    const kit = (id) => new URL(`../components/${id}/${id}.define.js`, import.meta.url).href;
    const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module">${['button', 'popover', 'hover-card', 'tooltip', 'menu', 'menu-item'].map((id) => `import '${kit(id)}';`).join('')} window.ready = true;</script><body><div class="scope" style="font-size:14px">${FAMILIES[family].markup('top:120px;left:40px;', 200)}</div>` });
    frame.style.cssText = 'position:fixed;top:0;left:0;width:500px;height:520px;border:0';
    await mount('<div id="holder"></div>'); document.getElementById('holder').append(frame);
    await until(() => frame.contentWindow?.ready, 5000);
    const doc = frame.contentDocument, p = doc.getElementById('p'), t = doc.getElementById('t');
    p.open = true; await settle(p);
    eq(stands(p, t, 520), ['below', true], 'at 520px it fits below');
    frame.style.height = '300px'; await settle(p); await frames();
    eq([...stands(p, t, 300), p.scrollHeight > p.clientHeight], ['below', true, true], `at 300px (popup ${r(p).top}..${r(p).bottom}, anchor ${r(t).top}..${r(t).bottom})`);
    frame.style.height = '520px'; await settle(p); await frames();
    eq([...stands(p, t, 520), p.scrollHeight > p.clientHeight, p.matches(':state(capped)')], ['below', true, false, false], 'back at 520px it is whole');
  });
}

// An anchor scrolled out of the viewport has no side to take: the popup stays its own size and is not capped.
for (const family of ['popover', 'hover-card', 'tooltip', 'menu']) {
  for (const dir of ['ltr', 'rtl']) {
    await test(`popup-room: ${family}${dir === 'rtl' ? ' (dir="rtl")' : ''} whose anchor scrolls out of the viewport, past its top or its bottom, keeps its size, unmarked as capped`, async () => {
      const vh = document.documentElement.clientHeight;
      const [trigger, popup] = FAMILIES[family].markup('', 60).split(/(?=<ui-(?:popover|hover-card|tooltip|menu) )/);
      await mount(`<div class="scope" dir="${dir}" style="font-size:14px"><div id="page" style="position:fixed;inset:0;overflow:auto"><div style="height:${vh + 300}px"></div>${trigger.replace('position:fixed;', '')}<div style="height:${vh * 2}px"></div></div>${popup}</div>`);
      const p = document.getElementById('p'), t = document.getElementById('t'), page = document.getElementById('page');
      page.scrollTop = vh; await frames();
      p.open = true; await settle(p);
      const whole = r(p).height;
      for (const [where, to] of [['above the top', vh + 600], ['under the bottom', 0]]) {
        page.scrollTop = to; await frames(); await frames();
        eq([r(t).bottom < 0 || r(t).top > vh, p.matches(':popover-open'), marked(family, p)], [true, true, []], `${where}: the anchor is out of view (${r(t).top}..${r(t).bottom} of ${vh}), the popup open`);
        near(r(p).height, whole, `${where}: its height`);
      }
      page.scrollTop = vh; await frames(); await frames();
      const [side, inside] = stands(p, t); // either side fits: WebKit keeps the side it last took
      eq([side !== 'COVER', inside, marked(family, p)], [true, true, []], 'scrolled back, it stands whole beside its anchor');
      near(r(p).height, whole, 'scrolled back: its height');
    });
  }
}

// Its anchor alone changes size: the popup fits and nothing of its own changes, so only the anchor's size can cause the read.
for (const family of ['popover', 'hover-card', 'tooltip', 'menu']) {
  await test(`popup-room: ${family} whose anchor grows until neither side fits is capped off it; shrunk back, it is whole and unmarked`, async () => {
    const vh = document.documentElement.clientHeight;
    await mount(`<div class="scope" style="font-size:14px">${FAMILIES[family].markup('top:72px;left:40px;', Math.round(vh * 0.5)).replace('for="t"', 'for="t" side="below"')}</div>`);
    const p = document.getElementById('p'), t = document.getElementById('t');
    p.open = true; await settle(p);
    const whole = r(p).height;
    eq([...stands(p, t), marked(family, p)], ['below', true, []], 'opened whole below');
    t.style.height = `${Math.round(vh * 0.55)}px`; await settle(p);
    eq([...stands(p, t), marked(family, p)], ['below', true, ['capped']], `its anchor grown (popup ${r(p).top}..${r(p).bottom}, anchor ${r(t).top}..${r(t).bottom} of ${vh})`);
    t.style.height = ''; await settle(p);
    eq([...stands(p, t), marked(family, p)], ['below', true, []], 'its anchor as it was');
    near(r(p).height, whole, 'its height');
  });
}

// `for` and `side` changed while it is open: the read follows the trigger and the side it has now.
for (const family of ['popover', 'hover-card', 'tooltip']) {
  await test(`popup-room: ${family} whose \`for\` changes while it is open is read against its new trigger: standing over the old one, it is whole and unmarked`, async () => {
    await mount(`<div class="scope" style="font-size:14px"><ui-button id="a" style="position:fixed;top:360px;left:40px">A</ui-button><ui-button id="b" style="position:fixed;top:300px;left:40px">B</ui-button><ui-${family} id="p" for="a" side="below" aria-label="Two"><div style="height:200px">Two.</div></ui-${family}></div>`);
    const p = document.getElementById('p'), b = document.getElementById('b');
    p.open = true; await settle(p);
    const whole = r(p).height;
    p.setAttribute('for', 'b'); await settle(p);
    window.dispatchEvent(new Event('resize')); await frames();
    eq([p.trigger === b, ...stands(p, b), marked(family, p)], [true, 'below', true, []], 'read again after the change');
    near(r(p).height, whole, 'its height');
    const tall = Math.round(document.documentElement.clientHeight * 0.8);
    p.firstElementChild.style.height = `${tall}px`; await settle(p);
    eq([...stands(p, b), marked(family, p).includes('capped')], ['below', true, true], 'grown, it is capped against the new trigger');
  });

  await test(`popup-room: ${family} whose \`side\` changes while it is open is read from then on at below, and not at end`, async () => {
    const vh = document.documentElement.clientHeight;
    await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:${Math.round(vh / 3)}px;left:40px">Open</ui-button><ui-${family} id="p" for="t" side="end" aria-label="Turned"><div style="height:60px">Turned.</div></ui-${family}></div>`);
    const p = document.getElementById('p'), t = document.getElementById('t');
    p.open = true; await settle(p);
    p.setAttribute('side', 'below'); await settle(p);
    p.firstElementChild.style.height = `${Math.round(vh * 0.8)}px`; await settle(p);
    eq([...stands(p, t), marked(family, p)], ['below', true, ['capped']], 'turned to below and grown');
    p.setAttribute('side', 'end'); await settle(p);
    window.dispatchEvent(new Event('resize')); await frames();
    eq(marked(family, p), [], 'turned to end: unmarked, and no read marks it');
  });
}

// Bites in Firefox and WebKit: Chromium keeps the offset by itself.
await test('popup-room: a list scrolled inside a capped popover keeps its place when the room is read again', async () => {
  const vh = document.documentElement.clientHeight;
  await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:${Math.round(vh / 3)}px;left:40px">Open</ui-button><ui-popover id="p" for="t" aria-label="Log" style="display:flex;flex-direction:column"><p id="n">One</p><div id="list" style="overflow:auto;min-height:0"><div style="height:${vh * 2}px">Rows.</div></div></ui-popover></div>`);
  const p = document.getElementById('p'), list = document.getElementById('list');
  p.open = true; await settle(p);
  eq([marked('popover', p), list.scrollHeight > list.clientHeight], [['capped'], true], 'capped, its list scrolling');
  list.scrollTop = list.scrollHeight; await frames();
  const at = list.scrollTop;
  document.getElementById('n').firstChild.data = 'Two'; await frames(); await frames();
  near(list.scrollTop, at, 'the list, scrolled to its end, after a read');
});

// The nightly check of 2026-12-22 (issue 92): a submenu's chevron was read before its menu took its place. The submenu's own frame was already waiting when the window resized, so its read
// ran first, and WebKit places a submenu by where its menu stood before the menu is marked. The followers here are made innermost first, and the popups
// written innermost first, each elsewhere than its trigger (as a tooltip's may be), so an order by who asked first, or by the document, fails in every engine.
await test('popup-room: popups whose triggers are inside popups are read outermost first, whoever asked first; one stopped by a read before it is not read, and one whose read throws keeps none from its own', async () => {
  await mount('<div><i id="to-a">.</i><div id="c" popover="manual">C</div><div id="b" popover="manual">B<i id="to-c">.</i></div><div id="a" popover="manual">A<i id="to-b">.</i></div></div>');
  const log = [], stops = {}, act = {};
  for (const id of ['a', 'b', 'c']) document.getElementById(id).showPopover();
  for (const id of ['c', 'b', 'a']) stops[id] = followRoom(document.getElementById(id), document.getElementById(`to-${id}`), () => { log.push(id); act[id]?.(); });
  const read = async () => { await frames(); log.length = 0; window.dispatchEvent(new Event('resize')); await frames(); return log.join(' '); };
  const errors = [], heard = (event) => { errors.push(event.error?.message); event.preventDefault(); event.stopImmediatePropagation(); };
  window.addEventListener('error', heard, { capture: true });
  try {
    eq(await read(), 'a b c', 'a resize: each read once, the outermost first');
    act.a = () => { throw new Error('planted'); };
    eq([await read(), errors], ['a b c', ['planted']], 'the outermost read throws: it is reported, and the two inside are read');
    act.a = () => stops.b();
    eq(await read(), 'a c', 'the outermost read stops the middle one: it is not read');
  } finally { window.removeEventListener('error', heard, { capture: true }); for (const stop of Object.values(stops)) stop(); }
  eq(await read(), '', 'all stopped: nothing is read');
});
