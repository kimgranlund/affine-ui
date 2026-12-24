// L-379 (D175): every popup the kit has exposes `open` and fires `toggle`: popover, tooltip, hover-card, menu, select, combobox, date-picker.
// One table, one contract: `open` is a property only (no attribute) mirrored by :state(open); a page's write shows and hides the popup; the
// element fires a non-bubbling `toggle` (a ToggleEvent, oldState and newState) once for each open and each close, a person's and a page's;
// an element that leaves the document while open leaves no listener on the document or the window. Keys are trusted, through drive().
import '../components/popover/popover.define.js';
import '../components/tooltip/tooltip.define.js';
import '../components/hover-card/hover-card.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import '../components/combobox/combobox.define.js';
import '../components/date-picker/date-picker.define.js';
import '../components/calendar/calendar.define.js';
import '../components/button/button.define.js';
import { eq, test, mount, drive, until, wait, soon } from './harness.js';
import { settled } from '../core/signals.js';

const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(40); await settled(); };
const OPTIONS = '<ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option>';
const ALL = [
  { tag: 'ui-popover', markup: '<ui-button id="t">Open</ui-button><ui-popover id="p" for="t" aria-label="P"><ui-button id="in">Inside</ui-button></ui-popover>', focus: 't', open: ['Enter'], close: ['Escape'], popup: (h) => h },
  { tag: 'ui-tooltip', markup: '<ui-button id="t">Open</ui-button><ui-tooltip id="p" for="t">Hint</ui-tooltip>', focus: 't', open: [], close: ['Escape'], popup: (h) => h },
  { tag: 'ui-hover-card', markup: '<ui-button id="t">Open</ui-button><ui-hover-card id="p" for="t"><p>Card</p></ui-hover-card>', focus: 't', open: [], close: ['Escape'], popup: (h) => h },
  { tag: 'ui-menu', markup: '<ui-button id="t">Open</ui-button><ui-menu id="p" for="t"><ui-menu-item value="x">X</ui-menu-item><ui-menu-item value="y">Y</ui-menu-item></ui-menu>', focus: 't', open: ['ArrowDown'], close: ['Escape'], popup: (h) => h },
  { tag: 'ui-select', markup: `<ui-select id="p" aria-label="S"><div data-part="list">${OPTIONS}</div></ui-select>`, focus: 'p', open: ['ArrowDown'], close: ['Escape'], popup: (h) => h.querySelector(':scope > [data-part="list"]') },
  { tag: 'ui-combobox', markup: `<ui-combobox id="p" aria-label="C"><div data-part="list">${OPTIONS}</div></ui-combobox>`, focus: 'p', open: ['ArrowDown'], close: ['Escape'], popup: (h) => h.querySelector(':scope > [data-part="list"]') },
  { tag: 'ui-date-picker', markup: '<ui-date-picker id="p" aria-label="D" value="2026-11-18"></ui-date-picker>', focus: 'p', open: ['ArrowDown'], close: ['Escape'], popup: (h) => h.querySelector(':scope > [data-part="calendar"]') },
];

/** Counts every toggle the element itself fires (a listener on it, not capturing). */
const toggles = (host) => {
  const log = [];
  host.addEventListener('toggle', (e) => log.push({ own: e.target === host, state: [e.oldState, e.newState], bubbles: e.bubbles, kind: e instanceof ToggleEvent }));
  return log;
};
const shape = (host, popup) => [host.open, popup.matches(':popover-open'), host.matches(':state(open)'), host.hasAttribute('open')];
const OPEN = [true, true, true, false], SHUT = [false, false, false, false];
const OPENS = { own: true, state: ['closed', 'open'], bubbles: false, kind: true };
const SHUTS = { own: true, state: ['open', 'closed'], bubbles: false, kind: true };

for (const c of ALL) {
  await test(`${c.tag}: open is a declared property with no attribute, mirrored by :state(open); a write opens and closes it, each firing toggle once`, async () => {
    const root = await mount(`<div class="scope" style="font-size:14px;padding:60px">${c.markup}</div>`);
    const host = root.querySelector(c.tag), popup = c.popup(host);
    eq(host.constructor.props.open, { type: Boolean, attribute: false }, 'declared in static props, a property only');
    const log = toggles(host);
    eq([shape(host, popup), log.length], [SHUT, 0], 'closed first');
    host.open = true;
    await until(() => log.length === 1);
    await soon();
    eq([shape(host, popup), log], [OPEN, [OPENS]], 'open = true: shown, mirrored, one toggle closed to open');
    host.open = false;
    await until(() => log.length === 2);
    await soon();
    eq([shape(host, popup), log.slice(1)], [SHUT, [SHUTS]], 'open = false: hidden, one toggle open to closed');
  });

  await test(`${c.tag}: a person's open and close fire toggle once each`, async () => {
    const root = await mount(`<div class="scope" style="font-size:14px;padding:60px">${c.markup}</div>`);
    const host = root.querySelector(c.tag), popup = c.popup(host), log = toggles(host);
    document.getElementById(c.focus).focus();
    await soon();
    await keys(...c.open);
    await until(() => log.length === 1);
    await soon();
    eq([shape(host, popup), log], [OPEN, [OPENS]], 'opened by a person: one toggle closed to open');
    await keys(...c.close);
    await until(() => log.length === 2);
    await soon();
    eq([shape(host, popup), log.slice(1)], [SHUT, [SHUTS]], 'closed by a person: one toggle open to closed');
  });

  await test(`${c.tag}: leaving the document while open closes it and leaves no listener on the document or the window`, async () => {
    const root = await mount(`<div class="scope" style="font-size:14px;padding:60px">${c.markup}</div>`);
    const host = root.querySelector(c.tag);
    // Every listener added from here on, on the document or the window, with the ones removed (or aborted) taken out.
    const live = new Map();
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const watched = (t) => t === document || t === window || t === document.documentElement || t === document.body;
    const keyOf = (t, type, fn, o) => [t === window ? 'window' : t.nodeName, type, fn, typeof o === 'boolean' ? o : !!o?.capture];
    const same = (a, b) => a.every((v, i) => v === b[i]);
    EventTarget.prototype.addEventListener = function (type, fn, o) {
      if (watched(this) && fn) {
        const k = keyOf(this, type, fn, o);
        if (!live.has(k) && ![...live.keys()].some((x) => same(x, k))) live.set(k, `${k[0]} ${type}`);
        if (o?.signal) o.signal.addEventListener('abort', () => { for (const x of [...live.keys()]) if (same(x, k)) live.delete(x); }, { once: true });
        if (o?.once) { const once = fn; fn = function (...a) { for (const x of [...live.keys()]) if (same(x, k)) live.delete(x); return typeof once === 'function' ? once.apply(this, a) : once.handleEvent(...a); }; }
      }
      return add.call(this, type, fn, o);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, o) {
      if (watched(this) && fn) { const k = keyOf(this, type, fn, o); for (const x of [...live.keys()]) if (same(x, k)) live.delete(x); }
      return remove.call(this, type, fn, o);
    };
    try {
      host.open = true;
      await soon();
      eq(host.open, true, 'open first');
      root.remove();
      await soon();
      await soon();
    } finally {
      EventTarget.prototype.addEventListener = add;
      EventTarget.prototype.removeEventListener = remove;
    }
    eq([host.open, host.matches(':state(open)'), [...live.values()]], [false, false, []], 'closed, and no listener left on the document or the window');
  });
}

// A popup that has just opened can get a pointerleave with no pointerenter before it, for a mouse at rest away from both (seen in Chromium: before its style sheet loads the popup lies in the page's flow, under that mouse).
for (const tag of ['ui-tooltip', 'ui-hover-card']) {
  await test(`${tag}: a pointerleave from a pointer that never entered closes nothing; one that entered and leaves closes it`, async () => {
    await mount(`<ui-button id="t" style="position:fixed;top:120px;left:40px">T</ui-button><${tag} id="p" for="t">Text</${tag}>`);
    const p = document.getElementById('p'), t = document.getElementById('t'), far = { clientX: window.innerWidth - 5, clientY: window.innerHeight - 5, pointerType: 'mouse' };
    const send = async (el, type, at) => { el.dispatchEvent(new PointerEvent(type, at)); await settled(); };
    for (const el of [p, t]) {
      p.open = true; await until(() => p.matches(':popover-open')); await settled();
      await send(el, 'pointerleave', far);
      eq([p.open, p.matches(':popover-open')], [true, true], `left by a pointer that never entered (${el.id})`);
      const b = el.getBoundingClientRect(); await send(el, 'pointerenter', { ...far, clientX: b.left + 2, clientY: b.top + 2 });
      await send(el, 'pointerleave', far);
      eq([p.open, p.matches(':popover-open')], [false, false], `left by one that entered (${el.id})`);
    }
  });
}
