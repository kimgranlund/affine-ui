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
import { eq, test, mount, until } from './harness.js';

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
