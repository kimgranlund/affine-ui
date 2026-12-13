// @ts-check
/**
 * fit.js: a state decided from a box. It imports signals.js. A behaviour: mount it with this.use(fit, options), as roving() is;
 * what it returns is its cleanup, which this.use runs on disconnect. A plain element works too (nothing is then held).
 *
 *   fit(host, { read, write, observe?, when?, neutral?, mutations?, box?, inline? }) → cleanup
 *   lengths(el) → the border box, the inside, the paddings and the borders of an element, or null
 *   reveal(el, { box?, axis?, clear?, whole?, height? }) → void   scrolls by the least that puts `el` inside its scrolling box
 *
 * read(drawn) reads layout and writes nothing (a button's read may take its own private state off and back for the length of the read, never a public one). It returns a verdict (any value; two are the same when Object.is says so, or
 * when both are plain objects or arrays with the same entries), or `undefined`: no verdict, the state stays.
 * write(verdict) writes the states, each only where it differs.
 *
 * lengths(el): { width, height, inside: { width, height }, padding: { top, right, bottom, left }, border: { ... } }, fractional CSS
 * pixels from getComputedStyle, so a scale or a zoom on an ancestor changes none of them (a rect would). null for an element with no
 * box, or one whose width or height is `auto` (an inline box, display: contents). Rule for a caller: compare lengths from lengths()
 * with each other, or scroll metrics with client metrics; never a viewport rect with either. Scrollbars are not taken from `inside`.
 *
 * No verdict without a box. With `box` true (the default) read is not called while host.checkVisibility() is false: display: none on
 * the host or an ancestor, a closed dialog, popover or details, a content-visibility: hidden ancestor, a host out of the document.
 * Without `neutral` the states stay; with it, neutral still runs and clears what it clears. A zero-size box is a box, and visibility: hidden does not hide one, so those get verdicts. With `box: false`
 * read is also called with drawn = false, for a decision made from the tree and computed styles alone; it returns undefined for
 * any part that needs a box.
 *
 * When it refits.
 *   At once: at mount; on a mutation under the host (`mutations`, default childList, characterData, subtree and the hidden, style and
 *   class attributes; null turns it off, a MutationObserverInit replaces it); when a signal read in `when()` changes (in the effect flush).
 *   In the next frame (on a task while the document is hidden): when the host or an element of `observe()` changes size (observe()
 *   is read again after each childList change); when `document.fonts` fires loadingdone; and with `inline: true`, when an element of
 *   `observe()` enters or leaves the host's box (an IntersectionObserver rooted on it, default threshold: a rotation or scale at rest crosses no ratio). A size that is the one the last fit saw, as lengths() reads it,
 *   is not a change: the fit's own writes, which resize things, are no trigger.
 *   Triggers inside one frame make one fit. A trigger that is heard at once replaces a frame that is still waiting.
 *
 * No oscillation. read must not depend on the state write sets. If it would, neutral() (sync, or a promise) first puts the element in
 * the state the read must see, and write follows every read with no second read. Without neutral, a verdict that differs from the last
 * one is read a second time at once, after the write: if that gives the last verdict back, the last is written back and kept until a
 * trigger the fit did not cause; a third verdict stands. So a fit writes at most twice, and uses no number. The first verdict of all
 * has no last one to go back to and is read once.
 * The fit's own writes are not triggers: it takes back their mutation records. Records the page had pending when the fit wrote are
 * not dropped; they cause one more fit. A trigger heard while a neutral promise is pending does the same.
 *
 * settled. From a trigger that waits (a frame, a neutral promise) to the end of its fit, host.hold() keeps the host's `settled`
 * pending, on a connected UIElement. Not covered: a size change the browser has not delivered yet, a host with no box (nothing is
 * pending there), anything after disconnect. It never awaits host.settled itself.
 *
 * reveal(el, options): the one way to scroll an item into view, by the least amount. With `box`, only that element scrolls; without,
 * each ancestor that scrolls (overflow auto or scroll, with something to scroll), nearest first, and then the page. It compares an
 * offset of `el` from the box's edge with the box's own client and scroll metrics, in the box's own pixels: a rect's distance is
 * divided by the ratio of the box's rect to its lengths(), so a zoom or a scale above the box moves nothing (a rect set against
 * client* under one under-scrolls below 1 and over-scrolls above it). `axis`: 'x', 'y' or 'both' (default). `clear`: room the box keeps
 * clear at its edges: 'padding' (its padding, a list's), 'scroll-padding' (its scroll-padding, a tab list's) or 'none' (default).
 * `height`: how much of `el`, from its top and in its own CSS pixels, has to show (a tree's row, not its group); default the whole
 * element. `whole`: a step in a box is rounded away from zero, because WebKit keeps a scroll offset whole and a fraction would
 * leave the edge hidden. The page's step is never rounded, and `clear` and `whole` do not reach it. Rects, so it holds under rtl.
 *
 * Cleanup: every observer disconnected, the pending frame cancelled, the hold released, nothing written.
 */
import { effect, untracked } from './signals.js';

/** @param {unknown} v */
const plain = (v) => typeof v === 'object' && v !== null && [Object.prototype, Array.prototype, null].includes(Object.getPrototypeOf(v));

/** Two verdicts are the same: Object.is, or plain objects and arrays with the same entries. @param {unknown} a @param {unknown} b */
const same = (a, b) => {
  if (Object.is(a, b)) return true;
  if (!plain(a) || !plain(b)) return false;
  const x = /** @type {Record<string, unknown>} */ (a), y = /** @type {Record<string, unknown>} */ (b);
  const keys = Object.keys(x);
  return Array.isArray(a) === Array.isArray(b) && keys.length === Object.keys(y).length && keys.every((k) => Object.hasOwn(y, k) && Object.is(x[k], y[k]));
};

/**
 * An element's lengths in CSS pixels, from its computed style.
 * @param {Element} el
 * @returns {{ width: number, height: number, inside: { width: number, height: number }, padding: { top: number, right: number, bottom: number, left: number }, border: { top: number, right: number, bottom: number, left: number } } | null}
 */
export const lengths = (el) => {
  if (!el.isConnected || !el.checkVisibility()) return null;
  const s = getComputedStyle(el);
  const n = (/** @type {string} */ name) => parseFloat(s.getPropertyValue(name));
  const w = n('width'), h = n('height');
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
  const padding = { top: n('padding-top') || 0, right: n('padding-right') || 0, bottom: n('padding-bottom') || 0, left: n('padding-left') || 0 };
  const border = { top: n('border-top-width') || 0, right: n('border-right-width') || 0, bottom: n('border-bottom-width') || 0, left: n('border-left-width') || 0 };
  const across = padding.left + padding.right + border.left + border.right, down = padding.top + padding.bottom + border.top + border.bottom;
  const outer = s.boxSizing === 'border-box';
  const width = outer ? w : w + across, height = outer ? h : h + down;
  return { width, height, inside: { width: width - across, height: height - down }, padding, border };
};

/**
 * @typedef {object} RevealOptions
 * @property {HTMLElement} [box]  Scroll only this element.
 * @property {'x' | 'y' | 'both'} [axis]
 * @property {'none' | 'padding' | 'scroll-padding'} [clear]
 * @property {boolean} [whole]
 * @property {number} [height]
 */

/** @param {Element} el @param {RevealOptions} [options] */
export function reveal(el, options = {}) {
  const { box, axis = 'both', clear = 'none', whole = false, height } = options;
  const scrolls = (/** @type {string} */ o) => o === 'auto' || o === 'scroll';
  const step = (/** @type {number} */ d) => (whole ? (d < 0 ? Math.floor(d) : Math.ceil(d)) : d);
  /** @param {HTMLElement} b @param {boolean} x @param {boolean} y */
  const within = (b, x, y) => {
    const l = lengths(b), rb = b.getBoundingClientRect(), r = el.getBoundingClientRect(), s = getComputedStyle(b);
    if (!l || !rb.width || !rb.height) return;
    const kx = rb.width / l.width, ky = rb.height / l.height;
    const room = (/** @type {string} */ side) => (clear === 'padding' ? parseFloat(s.getPropertyValue(`padding-${side}`)) : clear === 'scroll-padding' ? parseFloat(s.getPropertyValue(`scroll-padding-${side}`)) : 0) || 0;
    if (y) {
      const top = (r.top - rb.top) / ky - b.clientTop, bottom = height === undefined ? (r.bottom - rb.top) / ky - b.clientTop : top + height;
      const lo = room('top'), hi = b.clientHeight - room('bottom');
      const d = top < lo ? top - lo : bottom > hi ? bottom - hi : 0;
      if (d) b.scrollTop += step(d);
    }
    if (x) {
      const left = (r.left - rb.left) / kx - b.clientLeft, right = (r.right - rb.left) / kx - b.clientLeft;
      const lo = room('left'), hi = b.clientWidth - room('right');
      const d = left < lo ? left - lo : right > hi ? right - hi : 0;
      if (d) b.scrollLeft += step(d);
    }
  };
  const wantX = axis !== 'y', wantY = axis !== 'x';
  if (box) { within(box, wantX, wantY); return; }
  const doc = el.ownerDocument;
  for (let b = el.parentElement; b; b = b.parentElement) {
    if (b === doc.documentElement || b === doc.body) continue;
    const s = getComputedStyle(b);
    const y = wantY && scrolls(s.overflowY) && b.scrollHeight > b.clientHeight, x = wantX && scrolls(s.overflowX) && b.scrollWidth > b.clientWidth;
    if (x || y) within(/** @type {HTMLElement} */ (b), x, y);
  }
  const r = el.getBoundingClientRect(), l = lengths(el), w = doc.documentElement.clientWidth, h = doc.documentElement.clientHeight;
  const bottom = height === undefined || !l?.height ? r.bottom : r.top + height * (r.height / l.height);
  const dy = !wantY ? 0 : r.top < 0 ? r.top : bottom > h ? bottom - h : 0, dx = !wantX ? 0 : r.left < 0 ? r.left : r.right > w ? r.right - w : 0;
  if (dx || dy) el.ownerDocument.defaultView?.scrollBy(dx, dy);
}

/**
 * @typedef {object} FitOptions
 * @property {(drawn: boolean) => unknown} read  Reads layout, writes nothing. undefined: no verdict.
 * @property {(verdict: any) => void} write  Writes the states.
 * @property {() => Element[]} [observe]  Elements besides the host whose size is watched.
 * @property {() => unknown} [when]  Read in an effect: a signal it reads refits at once.
 * @property {() => void | Promise<unknown>} [neutral]  Puts the element in the state read must see.
 * @property {MutationObserverInit | null} [mutations]  null: no mutation observer.
 * @property {boolean} [box]  false: read is also called while the host has no box (drawn = false).
 * @property {boolean} [inline]  Also refit when an observed element crosses the host.
 */

/** @type {MutationObserverInit} */
const MUTATIONS = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] };

/**
 * @param {HTMLElement} host @param {FitOptions} options
 * @returns {() => void} Its cleanup.
 */
export function fit(host, options) {
  const { read, write, observe, when, neutral, box = true, inline = false } = options;
  const mutations = options.mutations === undefined ? MUTATIONS : options.mutations;
  let alive = true;
  /** @type {any} The last verdict; undefined until the first. */
  let last;
  /** What the last fit saw of every watched size; null: unknown, any delivery refits. */
  /** @type {string | null} */
  let seen = null;
  let running = false;
  let dirty = false;
  let frame = 0, timer = 0;
  /** @type {PromiseWithResolvers<undefined> | null} */
  let held = null;

  const targets = () => [host, ...(observe?.() ?? [])].filter((e, i, all) => all.indexOf(e) === i);
  const snapshot = () => targets().map((e) => { const l = lengths(e); return l ? `${l.width}x${l.height}` : '-'; }).join('|');

  const hold = () => {
    if (held || !alive || typeof (/** @type {any} */ (host)).hold !== 'function' || !host.isConnected) return;
    const d = Promise.withResolvers();
    try { /** @type {any} */ (host).hold(d.promise); held = d; } catch { /* torn down between the check and the call: nothing to hold */ }
  };
  const release = () => { held?.resolve(undefined); held = null; };
  const unschedule = () => {
    if (frame) cancelAnimationFrame(frame);
    if (timer) clearTimeout(timer);
    frame = timer = 0;
  };

  const sizes = new ResizeObserver(() => { if (snapshot() !== seen) later(); });
  const crossing = inline ? new IntersectionObserver(() => later(), { root: host }) : null;
  const watch = () => {
    sizes.disconnect(); crossing?.disconnect();
    for (const e of targets()) sizes.observe(e);
    if (crossing) for (const e of targets()) if (e !== host) crossing.observe(e);
  };

  /** Writes what a verdict says, and takes back the records of that write. @param {unknown} verdict */
  const put = (verdict) => {
    if (records.takeRecords().length) dirty = true;
    untracked(() => write(verdict));
    records.takeRecords();
  };

  /** One decision, in the layout as it is now. */
  const decide = () => {
    const drawn = host.checkVisibility();
    if (box && !drawn) { seen = null; return; }
    const v1 = untracked(() => read(drawn));
    if (v1 === undefined || (!neutral && same(v1, last))) { seen = snapshot(); return; }
    put(v1);
    if (neutral || last === undefined) { last = v1; seen = snapshot(); return; }
    const v2 = untracked(() => read(drawn));
    if (v2 === undefined || same(v2, v1)) last = v1;
    else if (same(v2, last)) put(last);
    else { put(v2); last = v2; }
    seen = snapshot();
  };

  /** The end of a fit: another one if the page wrote while it ran (at most four in a row), else the hold goes. @param {number} rounds @param {boolean} [failed] A read or write threw: no rerun, the hold goes. */
  const finish = (rounds, failed = false) => {
    running = false;
    if (failed) { dirty = false; release(); return; }
    if (dirty && alive && rounds < 4) { dirty = false; run(rounds + 1); return; }
    dirty = false;
    release();
  };

  /** @param {number} [rounds] */
  function run(rounds = 0) {
    unschedule();
    if (!alive) return;
    if (running) { dirty = true; return; }
    running = true;
    /** A throw in neutral, read or write ends this fit (running and the hold are reset) and goes on to the caller. @param {() => void} step */
    const guarded = (step) => { try { step(); } catch (error) { finish(rounds, true); throw error; } };
    /** @type {unknown} */
    let pending;
    guarded(() => { pending = neutral ? untracked(neutral) : undefined; records.takeRecords(); });
    if (pending && typeof (/** @type {any} */ (pending)).then === 'function') {
      hold();
      Promise.resolve(pending).then(() => { if (!alive) return; guarded(decide); finish(rounds); }, (error) => { if (alive) finish(rounds); throw error; });
      return;
    }
    guarded(decide);
    finish(rounds);
  }

  const go = () => { frame = timer = 0; if (alive) run(); };
  function later() {
    if (!alive) return;
    if (running) { dirty = true; return; }
    hold();
    unschedule();
    if (document.hidden) timer = setTimeout(go, 0); else frame = requestAnimationFrame(go);
  }
  const hidden = () => { if (frame && document.hidden) { cancelAnimationFrame(frame); frame = 0; timer = setTimeout(go, 0); } };

  const records = new MutationObserver((list) => {
    if (list.some((r) => r.type === 'childList')) watch();
    if (running) { dirty = true; return; }
    run();
  });
  /** An observer that is off still has takeRecords. */
  if (mutations) records.observe(host, mutations);
  const fonts = document.fonts;
  const fontsDone = () => later();
  fonts?.addEventListener?.('loadingdone', fontsDone);
  document.addEventListener('visibilitychange', hidden);
  watch();
  const stop = effect(() => { when?.(); untracked(() => run()); });

  return () => {
    alive = false;
    stop();
    sizes.disconnect(); crossing?.disconnect(); records.disconnect();
    fonts?.removeEventListener?.('loadingdone', fontsDone);
    document.removeEventListener('visibilitychange', hidden);
    unschedule();
    release();
  };
}
