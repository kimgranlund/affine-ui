// @ts-check
/**
 * <ui-slider name="size" min="10" max="22" value="14" aria-label="Font size"></ui-slider>
 * The element is the slider: form-associated, with its own tab stop, like <ui-checkbox>. It creates a track and a
 * thumb (data-part="track" and "thumb", both aria-hidden) and draws nothing else. Geometry: H tall; the track is
 * (mark − the track cut) / 3 thick, at least one border, and breaks one thumb-width around the thumb; the thumb is half the mark
 * of its size tall and one inset wide, at least two borders.
 *
 * `value` is a property only and is never written to the DOM: it is the written value, snapped to a step from
 * `min` and held inside min and max (a tie rounds up), or the `value` attribute (`defaultValue`) while nothing was
 * written, or the middle. Written text that is not a plain decimal number (spaces, hex, words) reads as the middle, not as the
 * attribute; written '' is "nothing written" and reads as the attribute. An attribute that is absent or not a plain decimal
 * number reads as the middle. A form reset returns to the attribute. Writing it fires no event.
 * The class keeps one custom property on the element, --pn: the value as a share of the range, which the track
 * and the thumb are drawn from.
 * Right to left (:dir(rtl): the dir attribute on it or an ancestor, never a direction set by a style) the range runs from the right edge: the track, the thumbs, the press and Left and Right are mirrored; Up, Down, the Page keys, Home and End are not.
 * `orientation="vertical"` stands it up, the min at the bottom, in either direction of text: the press is read up the height, Up and Right are more, and touch-action is pan-x.
 * Keys: Right and Up one step more, Left and Down one less, Page Up and Page Down ten steps, Home and End the ends.
 * A press anywhere jumps the thumb there and captures the pointer; input fires on each change while moving, and
 * change once on release, only if the value differs from the last one committed (or at once for a key). A cancelled pointer
 * (pointercancel: the browser took the touch for a scroll) puts the value back to the last one committed, fires one input for it if the press fired any, and no change; a
 * lost pointer capture ends the drag like a release. The element sets touch-action: pan-y. A press takes
 * focus from the browser, not from a script call: a script focus() after a pointer press would draw the focus ring.
 *
 * With `range` there are two thumbs, a low end and a high end, and the value is both, low/high ("20/80"), as the date picker writes its two dates. The element is then a group with no tab stop, and
 * each thumb is a slider with its own (data-part="low", made for it, before "thumb"), named by a phrase; focus sent to the element (a label, a script) goes to the low one. An end that is not written is
 * the end of the range, and two ends out of order are put in order. `gap` is the least distance between them, in units of the value, snapped up to whole steps and held at the range when that is
 * shorter: a key, a press, a drag and an action stop that far from the other end, and a value written, restored or given closer reads with its high end moved up, or, where there is no room, its low end down. A press moves the nearer thumb and takes focus to it; neither passes the other, by pointer or by key. --pl is the low end's share.
 *
 * `origin`: the value the fill runs from, to the thumb, on either side of it (a balance around 0); held inside min and max, and min while it is unset (-Infinity). With no room between
 * it and the thumb's break there is no fill. Ignored with `range`. Its share is on --pl too, the fill's start in both.
 *
 * Its value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `value`, passed the snapped value:
 *   a key                         beforechange with reason `step-key`, then input and change;
 *   the press                     `track-press`, then input; each move of the drag `drag`, then input;
 *   the release                   announce('change'), no beforechange, only if the press or an allowed move left the value other than it was at the press;
 *   a cancelled pointer's restore `drag`, not cancelable, then input if the press fired one;
 *   setValue(value), increment(), decrement()   the actions: reason `imperative`, input then change, no event.
 * A refused key changes nothing. A refused press or move leaves the thumb where it is and the drag carries on. Each action
 * returns true if the value changed, false if it was disabled, unchanged or refused.
 */
import { UIFormElement } from '../../core/form.js';
import { tabStop } from '../shared.js';

/** @param {number} number */
const clean = (number) => parseFloat(number.toPrecision(15));
/** The decimal places a number is written with: 0.05 has 2, 1e-7 has 7, 1200 has 0. @param {number} number */
const places = (number) => {
  const found = /^-?\d+(?:\.(\d+))?(?:e([-+]?\d+))?$/.exec(String(number));
  return found ? Math.min(100, Math.max(0, (found[1] || '').length - Number(found[2] || 0))) : 0;
};
/** A value is a number only if it is a valid floating-point number as HTML defines it: no spaces, no sign but a minus, no hex. Anything else is "not a number". @param {string} text */
const parse = (text) => (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(text) ? Number(text) : NaN);

export class UISlider extends UIFormElement {
  static role = 'slider';
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
    range: Boolean,
    gap: { type: Number, default: 0 },
    origin: { type: Number, default: -Infinity },
    orientation: { type: String, values: ['horizontal', 'vertical'], default: 'horizontal' },
  };
  static phrases = { lowEnd: 'Minimum', highEnd: 'Maximum' };
  static resets = [];
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). A drag is reported once, at its change. */
  static agent = Object.freeze({ component: 'slider', key: 'value', state: Object.freeze(['min', 'max', 'step', 'range', 'gap', 'origin', 'orientation']), actions: Object.freeze(['setValue', 'increment', 'decrement']), commits: Object.freeze(['value']) });
  static parts = {
    low: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { role: 'slider' } },
    track: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
    thumb: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
  };

  /** The range, with a max below the min held at the min. @returns {{ min: number, max: number, step: number }} */
  get #range() {
    const min = Number.isFinite(this.min) ? this.min : 0;
    const max = Number.isFinite(this.max) ? Math.max(min, this.max) : Math.max(min, 100);
    return { min, max, step: this.step > 0 && Number.isFinite(this.step) ? this.step : 1 };
  }

  /** The nearest step from min that lies inside the range. @param {number} number */
  #snap(number) {
    const { min, max, step } = this.#range;
    if (!Number.isFinite(number)) number = min + (max - min) / 2;
    // The quotient is cleaned first so that a value exactly between two steps (1.15 from 1 by 0.1) rounds up, as a native range does.
    let n = Math.round(clean((Math.min(max, Math.max(min, number)) - min) / step));
    if (min + n * step > max + 1e-9) n--;
    // The result is rounded to the places min and step are written with, which removes float noise and keeps every other digit.
    const snapped = Number((min + n * step).toFixed(Math.max(places(min), places(step))));
    return Math.min(max, Math.max(min, snapped));
  }

  /** The least distance between the two ends, in whole steps: `gap` snapped up, at most from min to the last step. */
  get #gap() {
    const { min, max, step } = this.#range;
    return this.gap > 0 ? Math.min(Math.ceil(clean(this.gap / step)) * step, this.#snap(max) - min) : 0;
  }

  /** The two ends a text means, snapped, in order and a gap apart; an end that is no number is the range's own. @param {string} text @returns {[number, number]} */
  #pair(text) {
    const { min, max } = this.#range, [a, b] = text.split('/').map((t) => parse(t.trim()));
    const lo = this.#snap(Number.isFinite(a) ? a : min), hi = this.#snap(Number.isFinite(b) ? b : max);
    const [low, high] = lo <= hi ? [lo, hi] : [hi, lo], gap = this.#gap;
    if (high - low >= gap) return [low, high];
    // Too close: the high end moves up, and where the last step is too near, the low end down.
    const up = this.#snap(low + gap);
    return [Math.min(low, this.#snap(up - gap)), up];
  }

  /** The ends shown: the two of a range, or the range's start and the value. @returns {[number, number]} */
  #ends() { return this.range ? this.#pair(this.value) : [this.#range.min, Number(this.value)]; }

  /** The value with one end moved to a number, held a gap from the other end; without `range`, the number. @param {number} number @param {boolean} low */
  #moved(number, low) {
    if (!this.range) return String(this.#snap(number));
    const [lo, hi] = this.#ends(), n = this.#snap(number);
    return low ? `${Math.min(n, this.#snap(hi - this.#gap))}/${hi}` : `${lo}/${Math.max(n, this.#snap(lo + this.#gap))}`;
  }

  /** The value as a string: what was written, else the value attribute, else the middle; snapped. */
  get value() {
    const written = this.prop('value').value, given = this.defaultValue;
    const text = String(written !== '' ? written : given);
    return this.range ? this.#pair(text).join('/') : String(this.#snap(parse(text)));
  }
  set value(value) { this._write('value', value == null ? '' : value); }

  formValue() { return this.value; }
  problem() { return null; }
  /** @param {string | File | FormData | null} state */
  restore(state) { if (typeof state === 'string') this.value = state; }

  formResetCallback() {
    this._write('value', '');
    super.formResetCallback();
  }

  /**
   * Proposes a value already snapped: false if it is no change, or refused.
   * @param {string} next @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] @param {'commit' | 'input'} [announce]
   */
  #propose(next, reason, event, announce = 'commit') {
    if (next === this.value) return false;
    return this.proposeChange('value', next, { reason, event, announce });
  }

  /** An action: proposes a value (a number or its text; with `range` low/high), snapped, reason `imperative`. @param {unknown} value @returns {boolean} True if it changed. */
  setValue(value) { return !this.isDisabled && this.#propose(this.range ? this.#pair(String(value)).join('/') : String(this.#snap(parse(String(value)))), 'imperative'); }

  /** An action: one step more, of the high end with `range`. @returns {boolean} True if it changed. */
  increment() { return !this.isDisabled && this.#propose(this.#moved(this.#ends()[1] + this.#range.step, false), 'imperative'); }

  /** An action: one step less, of the high end with `range`. @returns {boolean} True if it changed. */
  decrement() { return !this.isDisabled && this.#propose(this.#moved(this.#ends()[1] - this.#range.step, false), 'imperative'); }

  /** Ends a drag at once, without an event; set by connected(). @type {() => void} */
  #endDrag = () => {};

  /** @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    super.changed(name, value, before);
    if (name === 'disabled' && this.isDisabled) this.#endDrag();
  }

  /** @param {boolean} disabled */
  formDisabledCallback(disabled) {
    super.formDisabledCallback(disabled);
    if (this.isDisabled) this.#endDrag();
  }

  connected() {
    const track = this.ensurePart('track'), thumb = /** @type {HTMLElement} */ (this.ensurePart('thumb'));
    void track;
    // `before` is the value last committed while a drag is held ('' when none is): the press, or a key during the drag.
    let before = '';
    // `heard` is true when a pointer move or press fired input since the press: a cancel then owes the listeners the restored value.
    let heard = false;
    // The pointer of the drag in progress, so that disabling can let go of it.
    let held = -1;
    // Disabled mid-drag: the drag is over at that moment and nothing fires, even if it is enabled again before the next pointer
    // event; the dragged value stays. Letting go of the capture fires lostpointercapture, which finds no drag left.
    this.#endDrag = () => {
      if (before === '') return;
      before = '';
      heard = false;
      try { this.releasePointerCapture(held); } catch { /* the pointer has gone */ }
    };
    /** @param {HTMLElement} el @param {Record<string, string | null>} attrs */
    const set = (el, attrs) => { for (const [k, v] of Object.entries(attrs)) if (v === null) el.removeAttribute(k); else if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
    const upright = () => this.orientation === 'vertical';
    // Standing up, the range runs from the bottom whatever the direction of the text.
    const rtl = () => !upright() && this.matches(':dir(rtl)');
    const lowThumb = () => /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="low"]'));
    // One thumb: the element is the slider and its tab stop. Two: it is their group, and each thumb is a slider with a tab stop.
    this.effect(() => {
      const two = this.range, off = this.isDisabled;
      this.internals.role = two ? 'group' : 'slider';
      if (!two) {
        lowThumb()?.remove();
        set(thumb, { role: null, tabindex: null, 'aria-hidden': 'true', 'aria-label': null, 'aria-disabled': null, 'aria-valuenow': null, 'aria-valuemin': null, 'aria-valuemax': null });
        tabStop(this, off);
        return;
      }
      const low = /** @type {HTMLElement} */ (this.ensurePart('low'));
      for (const [el, name] of /** @type {const} */ ([[low, 'lowEnd'], [thumb, 'highEnd']])) set(el, { role: 'slider', tabindex: off ? null : '0', 'aria-hidden': null, 'aria-label': this.phrase(name), 'aria-disabled': off ? 'true' : null });
      if (off) this.removeAttribute('tabindex'); else this.tabIndex = -1;
    });
    this.effect(() => {
      const { min, max } = this.#range, two = this.range, [lo, hi] = this.#ends();
      const share = (/** @type {number} */ n) => String(max > min ? (n - min) / (max - min) : 0);
      const put = (/** @type {string} */ name, /** @type {string} */ to) => { if (this.style.getPropertyValue(name) !== to) this.style.setProperty(name, to); };
      put('--pn', share(hi));
      if (two) put('--pl', share(lo)); else if (this.origin === -Infinity) this.style.removeProperty('--pl'); else put('--pl', share(Math.min(max, Math.max(min, this.origin))));
      this.internals.ariaValueNow = two ? null : this.value;
      this.internals.ariaValueMin = two ? null : String(min);
      this.internals.ariaValueMax = two ? null : String(max);
      if (!two) return;
      const low = lowThumb();
      if (low) set(low, { 'aria-valuenow': String(lo), 'aria-valuemin': String(min), 'aria-valuemax': String(this.#snap(hi - this.#gap)) });
      set(thumb, { 'aria-valuenow': String(hi), 'aria-valuemin': String(this.#snap(lo + this.#gap)), 'aria-valuemax': String(max) });
    });
    this.effect(() => {
      const way = upright() ? 'vertical' : null, two = this.range, low = two ? lowThumb() : null;
      this.internals.ariaOrientation = two ? null : way;
      if (low) set(low, { 'aria-orientation': way });
      set(thumb, { 'aria-orientation': two ? way : null });
    });
    // Focus sent to a range itself, by its label or a script, goes to its low end.
    this.listen(this, 'focus', () => { if (this.range && !this.isDisabled) lowThumb()?.focus(); });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      this.state('pressed', false);
      const low = event.target === lowThumb();
      if (!(this.range ? low || event.target === thumb : event.target === this) || this.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const { min, max, step } = this.#range, now = this.#ends()[low ? 0 : 1], ahead = rtl() ? -step : step;
      const to = {
        ArrowRight: now + ahead, ArrowUp: now + step, ArrowLeft: now - ahead, ArrowDown: now - step,
        PageUp: now + 10 * step, PageDown: now - 10 * step, Home: min, End: max,
      }[/** @type {string} */ (event.key)];
      if (to === undefined) return;
      event.preventDefault();
      if (this.#propose(this.#moved(to, low), 'step-key', event) && before !== '') before = this.value;
    });

    // A press jumps the thumb under the pointer, and the pointer is held until release.
    /** With `range`, the end the pointer holds: true the low one, null until it is known (both at one place, and the pointer on it). @type {boolean | null} */
    let low = null;
    /** @param {PointerEvent} event @param {'track-press' | 'drag'} reason */
    const follow = (event, reason) => {
      const box = this.getBoundingClientRect(), handle = thumb.getBoundingClientRect(), up = upright();
      const length = up ? box.height : box.width, thick = up ? handle.height : handle.width;
      if (length === 0) return; // hidden, or not laid out: there is no track to read a position from
      const from = up ? box.bottom - event.clientY : rtl() ? box.right - event.clientX : event.clientX - box.left;
      const share = length > thick ? (from - thick / 2) / (length - thick) : 0;
      const { min, max } = this.#range, at = min + Math.min(1, Math.max(0, share)) * (max - min);
      if (this.range && low === null) {
        const [lo, hi] = this.#ends(), n = this.#snap(at);
        if (lo !== hi) low = Math.abs(at - lo) < Math.abs(at - hi); else if (n !== lo) low = n < lo;
        (low === false ? thumb : lowThumb())?.focus();
      }
      if (this.#propose(this.#moved(at, low === true), reason, event, 'input')) heard = true;
    };
    const release = () => {
      if (before === '') return;
      const moved = !this.isDisabled && before !== this.value;
      before = '';
      if (moved) this.announce('change');
    };
    // A cancelled pointer (the browser took a touch for a scroll) changed nothing: back to the last committed value, with one
    // input for the restored value if the press fired any (so the last input heard is the value), and no change.
    const cancel = (/** @type {Event} */ event) => {
      if (before === '') return;
      const was = before, told = heard;
      before = '';
      heard = false;
      // Disabled mid-drag: the drag is over and nothing fires; the dragged value stays, as it does when a move ends the drag.
      if (this.isDisabled || this.value === was) return;
      // The restore cannot be refused: the drag is over and the listeners must be told the value they last heard is gone.
      this.proposeChange('value', was, { reason: 'drag', event, announce: told ? 'input' : 'none', cancelable: false });
    };
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      if (this.isDisabled || event.button !== 0 || !event.isPrimary) return;
      before = this.value;
      heard = false;
      held = event.pointerId;
      low = null;
      this.state('pressed', this.range);
      try { this.setPointerCapture(event.pointerId); } catch { /* a pointer that has gone */ }
      follow(event, 'track-press');
    });
    this.listen(this, 'pointermove', (/** @type {PointerEvent} */ event) => {
      if (before === '' || !this.hasPointerCapture(event.pointerId)) return;
      if (this.isDisabled) { before = ''; heard = false; return; }
      // The drag is the primary button's: once it is up the drag is over, whatever other button is down (Firefox sends no pointerup then).
      if (!(event.buttons & 1)) { release(); return; }
      follow(event, 'drag');
    });
    // The press has put focus on a thumb: the browser's own default would take it from there to the page.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.range) event.preventDefault(); });
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => { if (!(event.relatedTarget instanceof Node && this.contains(event.relatedTarget))) this.state('pressed', false); });
    this.listen(this, 'pointerup', release);
    this.listen(this, 'pointercancel', cancel);
    // A capture taken away by script or by the browser ends the drag; release is a no-op after a pointerup or a cancel.
    this.listen(this, 'lostpointercapture', release);
  }
}
