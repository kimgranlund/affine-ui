// @ts-check
/**
 * <ui-splitter aria-label="Sidebar"><div data-part="start">…</div><div data-part="end">…</div></ui-splitter>
 * Two panes and a handle between them: the APG window splitter. The panes are the author's (data-part start and end); the
 * element creates the handle (data-part="handle", a span with role separator and a tab stop) and puts it right after the start
 * pane, the one created child it places itself (ensurePart places only at the start or the end). An author's own handle is kept where it is.
 *
 * `value` (a Number prop, 50 by default) is the start pane's share of the room the two panes have, in percent, read snapped to a
 * step from min and held inside min and max (min and max are held inside 0 to 100, max at least min). `orientation`:
 * horizontal (the default) puts the panes side by side, start at the inline start, and the handle's aria-orientation is vertical;
 * vertical stacks them, start on top, and the handle's aria-orientation is horizontal. A vertical splitter needs a height.
 * The class keeps --pn on the element, value / 100, which the stylesheet sizes the start track of its grid from.
 *
 * The handle: aria-valuenow, aria-valuemin, aria-valuemax, aria-orientation, aria-controls (the start pane's id, made when it
 * has none) and aria-labelledby (the element's own aria-labelledby, else the element's id, made when it has none, so the handle
 * is named by the element's aria-label), unless the author's handle has aria-label or aria-labelledby.
 * The element is a group: its aria-label names it for an agent and, through the handle's aria-labelledby, names the handle.
 *
 * Its value changes only through the change path, key `value`, passed the snapped value:
 *   a key on the handle           beforechange with reason `step-key`, then input and change. Horizontal: Left one step less and
 *                                 Right one more, mirrored in a right-to-left splitter; vertical: Up one less, Down one more;
 *                                 Home min, End the last step at or under max, either orientation.
 *   each move of a drag           `drag`, then input. A press on the handle moves nothing: the handle keeps where the pointer took it.
 *   the release                   announce('change'), no beforechange, only if the value is other than at the press (or at a key during the drag);
 *   a cancelled pointer's restore `drag`, not cancelable, then input if the drag fired one;
 *   setValue(value), increment(), decrement()   the actions: reason `imperative`, input then change.
 * A refused key changes nothing; a refused move leaves the handle where it is and the drag carries on.
 * A drag selects no text (the document's selectstart is cancelled while it is held), and it reads the element's content box.
 * A drag is the primary pointer's on the handle: it holds the pointer's capture, and follows only that pointer id. It ends
 * at the release, a lost capture, a move with the primary button up, or a cancel.
 */
import { UIElement } from '../../core/element.js';
import { tabStop } from '../shared.js';

/** @param {number} number */
const clean = (number) => parseFloat(number.toPrecision(15));
/** The decimal places a number is written with. @param {number} number */
const places = (number) => {
  const found = /^-?\d+(?:\.(\d+))?(?:e([-+]?\d+))?$/.exec(String(number));
  return found ? Math.min(100, Math.max(0, (found[1] || '').length - Number(found[2] || 0))) : 0;
};

let made = 0;

export class UISplitter extends UIElement {
  static role = 'group';
  static props = {
    value: { type: Number, default: 50 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    orientation: { type: String, values: ['horizontal', 'vertical'], default: 'horizontal' },
  };
  static parts = { handle: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'separator' } } };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). A drag is reported once, at its change. */
  static agent = Object.freeze({ component: 'splitter', key: 'value', state: Object.freeze(['min', 'max', 'step', 'orientation']), actions: Object.freeze(['setValue', 'increment', 'decrement']), commits: Object.freeze(['value']) });

  /** The range, inside 0 to 100, with max at least min. @returns {{ min: number, max: number, step: number }} */
  get #range() {
    const self = /** @type {any} */ (this);
    const min = Math.min(100, Math.max(0, Number.isFinite(self.min) ? self.min : 0));
    const max = Math.min(100, Math.max(min, Number.isFinite(self.max) ? self.max : 100));
    return { min, max, step: self.step > 0 && Number.isFinite(self.step) ? self.step : 1 };
  }

  /** The nearest step from min inside the range. @param {number} number */
  #snap(number) {
    const { min, max, step } = this.#range;
    if (!Number.isFinite(number)) number = 50;
    let n = Math.round(clean((Math.min(max, Math.max(min, number)) - min) / step));
    if (min + n * step > max + 1e-9) n--;
    const snapped = Number((min + n * step).toFixed(Math.max(places(min), places(step))));
    return Math.min(max, Math.max(min, snapped));
  }

  /** The written value, snapped and held in the range. */
  get value() { return this.#snap(this.prop('value').value); }
  set value(value) { this._write('value', value); }

  /** @returns {HTMLElement | null} */
  get #handle() { return this.querySelector(':scope > [data-part="handle"]'); }

  /** Proposes the snapped value of a number: false if it is no change, or refused. @param {number} number @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] @param {'commit' | 'input'} [announce] */
  #propose(number, reason, event, announce = 'commit') {
    const next = this.#snap(number);
    if (next === this.value) return false;
    return this.proposeChange('value', next, { reason, event, announce });
  }

  /** An action: proposes a value, snapped, reason `imperative`. @param {unknown} value @returns {boolean} True if it changed. */
  setValue(value) { return this.#propose(Number(value), 'imperative'); }
  /** An action: one step more. @returns {boolean} */
  increment() { return this.#propose(this.value + this.#range.step, 'imperative'); }
  /** An action: one step less. @returns {boolean} */
  decrement() { return this.#propose(this.value - this.#range.step, 'imperative'); }

  connected() {
    const self = /** @type {any} */ (this);
    const handle = /** @type {HTMLElement} */ (this.ensurePart('handle'));
    const start = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="start"]'));
    // The created handle goes between the panes; it is the element's own child, so placing it moves nothing of the author's.
    if (handle.hasAttribute('data-created') && start && start.nextElementSibling !== handle) start.after(handle);
    if (!handle.hasAttribute('role')) handle.setAttribute('role', 'separator');
    this.effect(() => tabStop(handle, false));

    // The handle's name and what it controls: ids made here are taken back on disconnect.
    /** @type {[Element, string][]} */ const ids = [];
    const idOf = (/** @type {Element} */ el, /** @type {string} */ stem) => { if (!el.id) { el.id = `ui-splitter-${stem}-${++made}`; ids.push([el, el.id]); } return el.id; };
    /** @type {[string, string][]} */ const wrote = [];
    const write = (/** @type {string} */ name, /** @type {string} */ text) => { if (handle.getAttribute(name) !== text) { handle.setAttribute(name, text); wrote.push([name, text]); } };
    if (!handle.hasAttribute('aria-label') && !handle.hasAttribute('aria-labelledby')) write('aria-labelledby', this.getAttribute('aria-labelledby') ?? idOf(this, 'root'));
    if (start) write('aria-controls', idOf(start, 'start'));
    this.use(() => () => {
      for (const [name, text] of wrote) if (handle.getAttribute(name) === text) handle.removeAttribute(name);
      for (const [el, id] of ids) if (el.id === id) el.removeAttribute('id');
    });

    this.effect(() => {
      const share = String(this.value / 100);
      if (this.style.getPropertyValue('--pn') !== share) this.style.setProperty('--pn', share);
    });
    const aria = (/** @type {string} */ name, /** @type {() => string} */ read) => this.effect(() => { const text = read(); if (handle.getAttribute(name) !== text) handle.setAttribute(name, text); });
    aria('aria-valuenow', () => String(this.value));
    aria('aria-valuemin', () => String(this.#range.min));
    aria('aria-valuemax', () => String(this.#range.max));
    aria('aria-orientation', () => (self.orientation === 'vertical' ? 'horizontal' : 'vertical'));

    const horizontal = () => self.orientation !== 'vertical';
    const rtl = () => horizontal() && getComputedStyle(this).direction === 'rtl';

    // `before` is the value last committed while a drag is held (null when none is); `heard` is true once a move fired input.
    /** @type {number | null} */ let before = null;
    let heard = false, held = -1, grab = 0, last = 0;

    this.listen(handle, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== handle || event.altKey || event.ctrlKey || event.metaKey) return;
      const { min, max, step } = this.#range, now = this.value, flip = rtl() ? -1 : 1;
      const keys = horizontal() ? { ArrowLeft: now - flip * step, ArrowRight: now + flip * step } : { ArrowUp: now - step, ArrowDown: now + step };
      const to = /** @type {Record<string, number>} */ ({ ...keys, Home: min, End: max })[event.key];
      if (to === undefined) return;
      event.preventDefault();
      // A key during a drag commits, and the drag carries on from where the key put the handle, under the pointer where it now is.
      if (this.#propose(to, 'step-key', event) && before !== null) { before = this.value; grab = last - centreOf(content()); }
    });

    /** The element's content box: the room the panes and the handle share is inside its padding and border. */
    const content = () => {
      const box = this.getBoundingClientRect(), st = getComputedStyle(this);
      const px = (/** @type {string} */ n) => parseFloat(st.getPropertyValue(n)) || 0;
      const left = box.left + px('border-left-width') + px('padding-left'), right = box.right - px('border-right-width') - px('padding-right');
      const top = box.top + px('border-top-width') + px('padding-top'), bottom = box.bottom - px('border-bottom-width') - px('padding-bottom');
      return { left, right, top, bottom, width: right - left, height: bottom - top };
    };
    /** @typedef {{ left: number, right: number, top: number, bottom: number, width: number, height: number }} Box */
    /** The pointer's place along the axis, from the start pane's edge of the content box. @param {PointerEvent} event @param {Box} box */
    const along = (event, box) => (!horizontal() ? event.clientY - box.top : rtl() ? box.right - event.clientX : event.clientX - box.left);
    /** The handle's size along the axis, and the room the panes share. @param {Box} box */
    const measure = (box) => {
      const h = handle.getBoundingClientRect(), size = horizontal() ? h.width : h.height;
      return { size, room: (horizontal() ? box.width : box.height) - size };
    };
    // The handle's centre along the axis, from the value, not from layout: the stylesheet follows the value an effect later, so a
    // press or a key in the same task as a change would read the old place.
    const centreOf = (/** @type {Box} */ box) => { const { size, room } = measure(box); return (this.value / 100) * room + size / 2; };
    const release = () => {
      if (before === null) return;
      const moved = before !== this.value;
      before = null;
      heard = false;
      if (moved) this.announce('change');
    };
    this.listen(handle, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const box = content();
      before = this.value;
      heard = false;
      held = event.pointerId;
      last = along(event, box);
      grab = last - centreOf(box);
      try { handle.setPointerCapture(event.pointerId); } catch { /* a pointer the browser does not know */ }
    });
    this.listen(handle, 'pointermove', (/** @type {PointerEvent} */ event) => {
      if (before === null || event.pointerId !== held) return;
      if (!(event.buttons & 1)) { release(); return; }
      const box = content(), { size, room } = measure(box);
      if (room <= 0) return; // hidden, or not laid out: no position to read
      last = along(event, box);
      const share = (last - grab - size / 2) / room;
      if (this.#propose(Math.min(1, Math.max(0, share)) * 100, 'drag', event, 'input')) heard = true;
    });
    // A drag selects no text: WebKit starts a selection across the panes from a press on the handle, which user-select alone does not stop.
    this.listen(this.ownerDocument, 'selectstart', (/** @type {Event} */ event) => { if (before !== null) event.preventDefault(); }, { capture: true });
    this.listen(handle, 'pointerup', (/** @type {PointerEvent} */ event) => { if (event.pointerId === held) release(); });
    this.listen(handle, 'lostpointercapture', (/** @type {PointerEvent} */ event) => { if (event.pointerId === held) release(); });
    // A cancelled pointer (the browser took a touch for a scroll) changed nothing: back to the value at the press, with one input if the drag fired any.
    this.listen(handle, 'pointercancel', (/** @type {PointerEvent} */ event) => {
      if (before === null || event.pointerId !== held) return;
      const was = before, told = heard;
      before = null;
      heard = false;
      if (this.value === was) return;
      this.proposeChange('value', was, { reason: 'drag', event, announce: told ? 'input' : 'none', cancelable: false });
    });
  }
}
