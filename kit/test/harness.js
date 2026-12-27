// The suite's shared harness: the stage, `test` and its results, the mount and measure helpers, and every define file the tests rely on.
// Imported by each kit/test/<name>.test.js; the page entry is kit/test/suite.js.
import '../components/icon/icon.define.js';
import '../components/button/button.define.js';
import '../components/field/field.define.js';
import '../components/field-group/field-group.define.js';
import '../components/input/input.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import '../components/number/number.define.js';
import '../components/textarea/textarea.define.js';
import '../components/slider/slider.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/switch/switch.define.js';
import '../components/radio-group/radio-group.define.js';
import '../components/radio/radio.define.js';
import '../components/stack/stack.define.js';
import '../components/card/card.define.js';
import '../components/join/join.define.js';
import '../components/tier/tier.define.js';
import { settled } from '../core/signals.js';
import { html } from '../core/html.js';
import { UIElement, define } from '../core/element.js';
import { UIFormElement } from '../core/form.js';
import { registerIcons, setIconSource } from '../components/icon/icon.js';
import { UITextElement } from '../components/text-field/text-field.js';
import { icons } from './icons.js';

// The tests are offline: every icon they use is registered here, and loading is off except in the test of the loader.
registerIcons(icons);

setIconSource(null);

export const stage = document.getElementById('stage');

/** The parent page's stylesheet links (tokens, then each component file), for a frame that should look like the page. */
export const pageSheets = () => [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => `<link rel="stylesheet" href="${l.href}">`).join('');

export const results = [];

// A failed submit makes Firefox run its reporting step, and after it every real mouse press is lost (keys still arrive) until the control is blurred or typed into.
// It is the browser's reporting step, not the event and not the focus. Cancelling `invalid` skips the step; the event still reaches every listener, so the kit's own handling of it is unchanged.
// The cost: the browser no longer moves focus to the first invalid control, so no test in this suite can observe failed-submit focus.
stage.addEventListener('invalid', (e) => e.preventDefault(), true);

// JSON turns every DOM node into {} (and a window into a throw), so two different elements used to compare equal: a node is written as its identity, a number per node, with a label for the message.
const seen = new WeakMap(); let nodes = 0;
const show = (v) => JSON.stringify(v, (key, x) => {
  if (x instanceof Node) { if (!seen.has(x)) seen.set(x, ++nodes); return `node#${seen.get(x)} <${x.nodeName.toLowerCase()}${x.id ? `#${x.id}` : ''}>`; }
  return x;
});
export const eq = (a, b, what) => { if (show(a) !== show(b)) throw new Error(`${what}: expected ${show(b)}, got ${show(a)}`); };

// A test-only clock: `fastTypeahead()` makes the 500 ms typeahead string (`timeout` of typeahead.js, `TYPEAHEAD` of select.js: every setTimeout of exactly 500 ms) last TYPEAHEAD_FAST instead,
// until the end of the test, which puts the real setTimeout back whatever happened. `typeaheadExpired()` waits until a string that long has been forgotten.
// Keys inside one string are a round trip apart (a few ms), so the shortened string still holds them; a test of the default itself (typeahead.test.js) does not call it.
let undoClock = null;
export const TYPEAHEAD_FAST = 150;
export const fastTypeahead = () => {
  if (undoClock) return;
  const real = window.setTimeout;
  window.setTimeout = (fn, ms, ...rest) => real.call(window, fn, ms === 500 ? TYPEAHEAD_FAST : ms, ...rest);
  undoClock = () => { window.setTimeout = real; };
};
export const typeaheadExpired = () => new Promise((r) => setTimeout(r, TYPEAHEAD_FAST + 50));

export const test = async (name, fn) => {
  // What `check` names when the suite's bound fires: the test that was running and how many had finished.
  window.running = name; window.ran = results.length; window.suiteBeat?.();
  // A test that failed between a down and its up leaves the mouse button pressed: let it up before the next test (a no-op when no button is held, or without window.drive).
  await window.drive?.([{ release: true }]);
  stage.replaceChildren();
  const began = performance.now();
  try { await fn(); results.push({ name, ok: true }); } catch (error) { results.push({ name, ok: false, error: String(error.message ?? error) }); }
  finally { undoClock?.(); undoClock = null; }
  results.at(-1).ms = Math.round(performance.now() - began);
};

export const mount = async (markup) => { stage.innerHTML = markup; await settled(); await settled(); return stage.firstElementChild; };

/** The icon sizes at text F, from a ui-icon's own glyph at each size: what a mark must equal. */
export async function iconSizes(F) {
  const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-icon size="sm"><svg viewBox="0 0 1 1"></svg></ui-icon><ui-icon><svg viewBox="0 0 1 1"></svg></ui-icon><ui-icon size="lg"><svg viewBox="0 0 1 1"></svg></ui-icon></div>`);
  const [sm, md, lg] = [...row.children].map((i) => i.querySelector('svg').getBoundingClientRect().width);
  return { sm, md, lg, slot: row.children[0].getBoundingClientRect().height };
}
/** Two lengths in px that must be one: `a` within `tol` of `b`. A NaN fails. */
export const near = (a, b, what, tol = 0.02) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${what}: expected ${b}, got ${a}`); };

/** What a length token comes to where `at` is, in px. */
export const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };

/** Two frames: what a frame's work left for the next is done. */
export const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Two decimals: a box measured against a line in F. */
export const r2 = (v) => Math.round(v * 100) / 100;

export const px = (el, prop) => Math.round(parseFloat(getComputedStyle(el)[prop]) * 100) / 100;

// ---- UIElement ----
export class TCounter extends UIElement {
  static props = { count: { type: Number, default: 0 }, tone: { type: String, values: ['plain', 'loud'], default: 'plain' }, open: Boolean, data: Object };
  log = [];
  connected() { this.log.push('connected'); this.listen(this, 'click', () => this.count++); }
  disconnected() { this.log.push('disconnected'); }
  changed(name, value, before) { this.log.push(`${name}:${before}>${value}`); }
  rendered(first) { this.log.push(first ? 'rendered first' : 'rendered'); }
  render() { return html`<span>${this.count}</span>`; }
}
define('t-counter', TCounter);

export const soon = async () => { await new Promise((r) => setTimeout(r)); await settled(); await settled(); };

// ---- UIFormElement and the components ----
// Trusted keys and pointer: check.mjs exposes window.drive; a synthetic event is not trusted and fires no beforeinput in some engines.
export const drive = (steps) => (window.drive ? window.drive(steps) : Promise.reject(new Error('needs trusted input: run it through npm run check')));

export const form = async (inner) => mount(`<form>${inner}</form>`);

export const data = (f) => Object.fromEntries(new FormData(f));

export const key = (el, k, o) => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })); el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, ...o })); };

export const color = (value) => { const probe = stage.appendChild(document.createElement('i')); probe.style.color = value; const c = getComputedStyle(probe).color; probe.remove(); return c; };

// The three text controls, each with the role its part carries.
export const textOf = (el) => el.querySelector(':scope > [data-part="text"]');

export const mid = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };

export const listOf = (box) => box.querySelector(':scope > [data-part="list"]');

export const press = async (...keys) => { await drive(keys.map((k) => ({ press: k }))); await settled(); };

// ---- ui-select keys (trusted input) ----
export const selectKit = (id, label, opts, attrs = '') => `<ui-select id="${id}" name="${id}" aria-label="${label}" ${attrs}><div data-part="list">${opts.map(([v, t, off]) => `<ui-option value="${v}"${off ? ' disabled' : ''}>${t}</ui-option>`).join('')}</div></ui-select>`;

// ---- ui-select: what the review found (open follows the list, the value names an option, touch, repeat, rest) ----
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const until = async (fn, ms = 3000) => { const end = performance.now() + ms; while (performance.now() < end) { if (fn()) return true; await wait(30); } return !!fn(); };

export const shape = (box) => [box.open, !!listOf(box)?.matches(':popover-open'), box.getAttribute('aria-expanded'), box.matches(':state(open)')];

export class TFace extends UIFormElement {
  connected() { super.connected(); if (!this.hasAttribute('tabindex')) this.tabIndex = 0; }
}
define('t-face', TFace);

// ---- UITextElement: the single-line text base. No component uses it yet, so a test element grows from it. ----
export class TText extends UITextElement { static parts = { text: { tag: 'span', at: 'end', attrs: { role: 'textbox' } } }; }
define('t-text', TText);
document.head.append(Object.assign(document.createElement('style'), { textContent: 't-text { display: inline-block; min-width: 100px; } t-text > [data-part="text"] { display: inline-block; min-width: 80px; white-space: pre; } t-text:state(empty) > [data-part="text"]::before { content: attr(data-placeholder); }' }));

export const textPart = (el) => el.querySelector(':scope > [data-part="text"]');

export const submitsOf = (form) => { const log = []; form.addEventListener('submit', (e) => { e.preventDefault(); log.push([e.submitter?.localName ?? null, new FormData(form).get('n')]); }); return log; };

// ---- the text controls, third review: what commits, what a disabled box does to what is nested in it, and who follows the labels ----
export const typed = async (el, text) => { el.focus(); await drive([{ type: text }]); await settled(); };

export const changesOn = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(el.value); }); return log; };

export const userInvalid = (el) => el.matches(':state(user-invalid)');

// ---- el.settled: one promise per pending period; effects, observers and holds; never the network or an undefined element ----
export const raceTimer = async (promise, ms = 200) => Promise.race([promise.then(() => 'settled'), new Promise((r) => setTimeout(() => r('timer'), ms))]);

export const task = () => new Promise((r) => setTimeout(r));

/** The box a focus ring is drawn around: the element's border box, or, with `pseudo` ('::before'), that absolutely positioned pseudo-element's box, from its used insets and size. */
const ringBox = (el, pseudo) => {
  const hb = el.getBoundingClientRect();
  if (!pseudo) return hb;
  const s = getComputedStyle(el, pseudo), l = hb.left + parseFloat(s.left), t = hb.top + parseFloat(s.top);
  return { left: l, top: t, right: l + parseFloat(s.width), bottom: t + parseFloat(s.height) };
};
/** A focus ring as drawn: its outer edge (the box, out by the outline's width and offset), or null when no outline is drawn. */
export const ringOf = (el, pseudo = null) => {
  const s = getComputedStyle(el, pseudo);
  if (s.outlineStyle === 'none' || !(parseFloat(s.outlineWidth) > 0)) return null;
  const reach = parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset), b = ringBox(el, pseudo);
  return { left: b.left - reach, top: b.top - reach, right: b.right + reach, bottom: b.bottom + reach };
};
/** Where a drawn focus ring is cut: each ancestor that clips (any overflow but visible; for a pseudo-element its own host too) and the px of the ring outside
 *  its padding box on each side, the scroll bar left out; ['no ring'] when none is drawn. A cut under `slack` px is not one (WebKit floors a scroll range to whole px). */
export const ringCuts = (el, pseudo = null, slack = 0.01) => {
  const ring = ringOf(el, pseudo);
  if (!ring) return ['no ring'];
  const out = [];
  for (let a = pseudo ? el : el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
    const ab = a.getBoundingClientRect(), bl = parseFloat(s.borderLeftWidth), br = parseFloat(s.borderRightWidth), bt = parseFloat(s.borderTopWidth), bb = parseFloat(s.borderBottomWidth);
    const sx = Math.max(0, Math.round(a.offsetWidth - a.clientWidth - bl - br)), sy = Math.max(0, Math.round(a.offsetHeight - a.clientHeight - bt - bb));
    const cut = { left: ab.left + bl - ring.left, top: ab.top + bt - ring.top, right: ring.right - (ab.right - br - sx), bottom: ring.bottom - (ab.bottom - bb - sy) };
    for (const [side, v] of Object.entries(cut)) if (v > slack) out.push(`${a.localName}${a.getAttribute('data-part') ? `[${a.getAttribute('data-part')}]` : ''} cuts its ${side} by ${Math.round(v * 100) / 100}px`);
  }
  return out;
};
/** Whether a drawn ring and a box overlap (more than `slack` px each way): a later neighbour's ground there paints over the ring. */
export const ringOverlaps = (ring, box, slack = 0.01) => Math.min(ring.right, box.right) - Math.max(ring.left, box.left) > slack && Math.min(ring.bottom, box.bottom) - Math.max(ring.top, box.top) > slack;
export const groundOf = ringBox;

/**
 * L-044: a popup under dir=rtl is the mirror image of the same popup under dir=ltr. `make(dir, at)` returns the markup with `at`, a
 * fixed position for its trigger, written in; `open(stage)` opens it and returns the popup element. Each case mounts the ltr trigger at
 * one place and the rtl trigger at its mirror (left and right swapped), and wants the rtl popup's box at the mirror of the ltr one's:
 * left = viewport width - ltr right, right = viewport width - ltr left, the same top and bottom. The cases: from the start edge, flush at
 * the end edge (a popup wider than the room from its trigger to the viewport's edge), and near the bottom (flipped above). Not the bottom corner
 * at the end edge: there an ltr area slides over its trigger and does not flip, which the rtl insets do (docs/loops/stack/L-044-popups-under-rtl-logical-placement-in-th/result.md).
 */
export const MIRROR_CASES = Object.freeze([
  ['top:200px;left:40px;', 'top:200px;right:40px;', 'from the start'],
  ['top:200px;right:4px;', 'top:200px;left:4px;', 'at the end edge'],
  ['bottom:20px;left:40px;', 'bottom:20px;right:40px;', 'near the bottom'],
]);
export async function mirrored(what, make, open, cases = MIRROR_CASES) {
  const vw = document.documentElement.clientWidth;
  const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const box = async (dir, at) => {
    await mount(make(dir, at));
    const popup = await open(stage);
    const calm = async () => { await Promise.all([...stage.querySelectorAll('*')].map((e) => /** @type {any} */ (e).settled)); await settled(); };
    await calm(); await frame(); await calm();
    if (!popup.matches(':popover-open')) throw new Error(`${what}, ${dir} at ${at}: not open`);
    return popup.getBoundingClientRect();
  };
  for (const [ltrAt, rtlAt, where] of cases) {
    const a = await box('ltr', ltrAt), b = await box('rtl', rtlAt);
    const want = [vw - a.right, vw - a.left, a.top, a.bottom], got = [b.left, b.right, b.top, b.bottom];
    if (want.some((v, i) => !(Math.abs(v - got[i]) <= 0.05))) throw new Error(`${what}, ${where}: under rtl left, right, top, bottom ${got.map(r2)}, the mirror of ltr's is ${want.map(r2)}`);
  }
}
