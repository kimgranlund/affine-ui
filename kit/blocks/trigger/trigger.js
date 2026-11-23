// @ts-check
/**
 * trigger.js: BlockTrigger, the class of <block-trigger>. Importing it registers nothing; trigger.define.js does.
 *
 *   <block-trigger place="bottom-right" storage-key="affine-ui-trigger">
 *     <block-trigger-handle data-part="handle" aria-label="Open the menu"><ui-icon name="dots-nine"></ui-icon></block-trigger-handle>
 *     <div data-part="panel">…</div>   optional; hidden and inert until the panel is built
 *   </block-trigger>
 *
 * One floating square at one of eight places at the viewport's edges, one inset in (trigger.css places it by :state(<place>)).
 * It is a manual popover, shown at connect: it floats in the top layer, and a modal dialog makes it inert by the browser's rule.
 *
 * `place` is where the person put it. At connect a place stored under `storage-key` wins over the attribute (storage is read and
 * written inside try: a frame that throws on it keeps the attribute). A person's move writes `place` and stores it; a script's
 * write to `place` moves it and stores nothing.
 *
 * Pointer: a drag starts when the pointer leaves the handle's box at the press; a release inside it is a click. The released point
 * picks a cell of the viewport's 3×3 thirds; the centre cell goes to the nearest edge's centre. The click a drag would end with is
 * swallowed. Keys (with the handle focused): Space held and an arrow moves one cell, skipping the centre; Escape while Space is
 * held puts back the place it had when the first arrow moved it; the handle does not activate on that Space's release.
 *
 * Avoiding: when the trigger covers the focused element (outside it), it shows at the nearest place that covers nothing, is not
 * stored, and goes back when focus leaves. Its states then name where it shows; `place` keeps the person's place.
 *
 * `placed` (detail { place, previous, source: 'pointer' | 'keyboard' | 'avoid' }) fires each time where it shows changes by a
 * person's move or an avoidance. The class writes an inline translate while a drag is under way, and removes it at the release.
 */
import { UIElement } from '../../core/element.js';

/** @typedef {'top-left' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left'} Place */
const PLACES = /** @type {Place[]} */ (['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left']);
/** Each place's cell in the 3×3, [column, row]. */
const CELL = { 'top-left': [0, 0], top: [1, 0], 'top-right': [2, 0], right: [2, 1], 'bottom-right': [2, 2], bottom: [1, 2], 'bottom-left': [0, 2], left: [0, 1] };
const at = (c, r) => /** @type {Place | undefined} */ (PLACES.find((p) => CELL[p][0] === c && CELL[p][1] === r));
const clamp = (n) => Math.min(2, Math.max(0, n));

/** The place a point snaps to in a w × h viewport. @returns {Place} */
const snap = (x, y, w, h) => {
  const c = clamp(Math.floor((3 * x) / w)), r = clamp(Math.floor((3 * y) / h));
  if (c !== 1 || r !== 1) return /** @type {Place} */ (at(c, r));
  const d = { left: x, right: w - x, top: y, bottom: h - y };
  return /** @type {Place} */ (Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a)));
};
/** One cell from a place in a direction, over the centre. @param {Place} from @param {number[]} step @returns {Place} */
const stepFrom = (from, [dx, dy]) => {
  const [c, r] = CELL[from];
  let n = [clamp(c + dx), clamp(r + dy)];
  if (n[0] === 1 && n[1] === 1) n = [clamp(c + 2 * dx), clamp(r + 2 * dy)];
  return at(n[0], n[1]) ?? from;
};
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const overlaps = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];

/** @param {string} key @returns {Place | null} */
const stored = (key) => { if (!key) return null; try { const v = globalThis.localStorage.getItem(key); return PLACES.includes(/** @type {Place} */ (v)) ? /** @type {Place} */ (v) : null; } catch { return null; } };
/** @param {string} key @param {Place} place */
const store = (key, place) => { if (!key) return; try { globalThis.localStorage.setItem(key, place); } catch { /* storage refused: the place lasts for this page */ } };

export class BlockTrigger extends UIElement {
  static props = {
    place: { type: String, values: PLACES, default: 'bottom-right' },
    storageKey: { type: String, default: 'affine-ui-trigger' },
  };

  /** @type {Place | null} Where it shows instead of `place` while `place` would cover the focused element. */
  #avoid = null;
  /** @type {Place | null} The place before the first keyboard move of this Space hold. */
  #keyFrom = null;
  /** @type {{ off: AbortController } | null} */
  #press = null;
  #swallow = false;
  /** @type {Place | null} What the states name now. */
  #painted = null;
  /** True while a person's move writes `place`, so changed() leaves painting and dodging to #move. */
  #moving = false;

  /** Where it shows: `place`, or the place it avoids to. @returns {Place} */
  get shown() { return this.#avoid ?? /** @type {Place} */ (this.place); }

  get #handle() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="handle"]')); }

  connected() {
    const kept = stored(this.storageKey);
    if (kept) this.place = kept;
    if (!this.hasAttribute('popover')) this.setAttribute('popover', 'manual');
    try { if (!this.matches(':popover-open')) this.showPopover(); } catch { /* not in a document that shows popovers */ }
    this.#avoid = null;
    this.#paint(this.shown);
    const doc = this.ownerDocument, win = /** @type {Window} */ (doc.defaultView);

    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ down) => {
      const handle = this.#handle;
      if (!handle || down.button !== 0 || !handle.contains(/** @type {Node} */ (down.target)) || this.#press) return;
      const box = handle.getBoundingClientRect();
      const off = new AbortController();
      this.#press = { off };
      let dragging = false;
      const end = () => { off.abort(); this.#press = null; this.style.removeProperty('translate'); this.state('dragging', false); };
      const inside = (/** @type {PointerEvent} */ e) => e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      win.addEventListener('pointermove', (/** @type {PointerEvent} */ move) => {
        if (move.pointerId !== down.pointerId || (!dragging && inside(move))) return;
        if (!dragging) { dragging = true; this.state('dragging', true); }
        this.style.translate = `${move.clientX - down.clientX}px ${move.clientY - down.clientY}px`;
      }, { signal: off.signal });
      win.addEventListener('pointerup', (/** @type {PointerEvent} */ up) => {
        if (up.pointerId !== down.pointerId) return;
        end();
        if (!dragging) { this.#dodge(); return; } // the press kept #dodge from running: the handle may have taken focus from what it covered
        this.#swallow = true;
        setTimeout(() => { this.#swallow = false; });
        const root = doc.documentElement;
        this.#move(snap(up.clientX, up.clientY, root.clientWidth, root.clientHeight), 'pointer');
      }, { signal: off.signal });
      win.addEventListener('pointercancel', (/** @type {PointerEvent} */ e) => { if (e.pointerId === down.pointerId) { end(); this.#dodge(); } }, { signal: off.signal });
    });
    // The click a drag ends with is not an activation.
    this.listen(this, 'click', (/** @type {MouseEvent} */ e) => { if (!this.#swallow) return; this.#swallow = false; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      const handle = /** @type {any} */ (this.#handle);
      if (!handle || e.target !== handle || !handle.held) return;
      const step = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
      if (step) { e.preventDefault(); this.#keyFrom ??= this.shown; this.#move(stepFrom(this.shown, step), 'keyboard'); }
      else if (e.key === 'Escape' && this.#keyFrom) { e.preventDefault(); this.#move(this.#keyFrom, 'keyboard'); }
    });
    this.listen(this, 'keyup', (/** @type {KeyboardEvent} */ e) => { if (e.key === ' ') this.#keyFrom = null; });
    this.listen(this, 'focusout', () => { this.#keyFrom = null; });

    this.listen(doc, 'focusin', () => this.#dodge());
    // Focus that leaves to nothing fires no focusin: look again a task later, after any focusin of the same move.
    this.listen(doc, 'focusout', () => { setTimeout(() => { if (this.isConnected) this.#dodge(); }); });
  }

  connectedCallback() {
    super.connectedCallback();
    // A move to another parent in one task hides the popover and does not run connected() again: show it again.
    try { if (this.isConnected && this.hasAttribute('popover') && !this.matches(':popover-open')) this.showPopover(); } catch { /* not in a document that shows popovers */ }
  }

  disconnected() { this.#press?.off.abort(); this.#press = null; this.style.removeProperty('translate'); this.state('dragging', false); }

  /** @param {string} name */
  changed(name) { if (name === 'place' && this.isConnected && !this.#moving) { this.#paint(this.shown); this.#dodge(); } }

  /** Puts the states on one place. @param {Place} place */
  #paint(place) {
    if (this.#painted === place) return;
    for (const p of PLACES) this.state(p, p === place);
    this.#painted = place;
  }

  /** A person's move: written to `place`, stored, announced, then checked against the focused element. @param {Place} next @param {'pointer' | 'keyboard'} source */
  #move(next, source) {
    const previous = this.shown;
    this.#avoid = null;
    this.#moving = true;
    try { this.place = next; } finally { this.#moving = false; }
    this.#paint(next);
    store(this.storageKey, next);
    if (previous !== next) this.emit('placed', { place: next, previous, source });
    this.#dodge();
  }

  /** The trigger's box if it showed at a place: the states are set, read and set back in one go, so nothing is drawn between. @param {Place} place */
  #boxAt(place) {
    const now = this.#painted;
    this.#paint(place);
    const box = this.getBoundingClientRect();
    if (now) this.#paint(now);
    return box;
  }

  /** Shows at the nearest free place while `place` covers the focused element outside the trigger; else at `place`. */
  #dodge() {
    if (this.#press || !this.isConnected) return;
    const doc = this.ownerDocument, focused = doc.activeElement;
    const target = focused && focused !== doc.body && focused !== doc.documentElement && !this.contains(focused) ? focused.getBoundingClientRect() : null;
    const home = /** @type {Place} */ (this.place);
    let want = /** @type {Place | null} */ (null);
    if (target && overlaps(this.#boxAt(home), target)) {
      const [hx, hy] = centre(this.#boxAt(home));
      let best = Infinity;
      for (const p of PLACES) {
        if (p === home) continue;
        const box = this.#boxAt(p);
        if (overlaps(box, target)) continue;
        const [x, y] = centre(box), d = Math.hypot(x - hx, y - hy);
        if (d < best) { best = d; want = p; }
      }
    }
    if (want === this.#avoid) return;
    const previous = this.shown;
    this.#avoid = want;
    this.#paint(this.shown);
    if (previous !== this.shown) this.emit('placed', { place: this.shown, previous, source: 'avoid' });
  }
}
