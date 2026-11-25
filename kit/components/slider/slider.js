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
 * Keys: Right and Up one step more, Left and Down one less, Page Up and Page Down ten steps, Home and End the ends.
 * A press anywhere jumps the thumb there and captures the pointer; input fires on each change while moving, and
 * change once on release, only if the value differs from the last one committed (or at once for a key). A cancelled pointer
 * (pointercancel: the browser took the touch for a scroll) puts the value back to the last one committed, fires one input for it if the press fired any, and no change; a
 * lost pointer capture ends the drag like a release. The element sets touch-action: pan-y. A press takes
 * focus from the browser, not from a script call: a script focus() after a pointer press would draw the focus ring.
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
  };
  static resets = [];
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). A drag is reported once, at its change. */
  static agent = Object.freeze({ component: 'slider', key: 'value', state: Object.freeze(['min', 'max', 'step']), actions: Object.freeze(['setValue', 'increment', 'decrement']), commits: Object.freeze(['value']) });
  static parts = {
    track: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
    thumb: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
  };

  /** The range, with a max below the min held at the min. @returns {{ min: number, max: number, step: number }} */
  get #range() {
    const self = /** @type {any} */ (this);
    const min = Number.isFinite(self.min) ? self.min : 0;
    const max = Number.isFinite(self.max) ? Math.max(min, self.max) : Math.max(min, 100);
    return { min, max, step: self.step > 0 && Number.isFinite(self.step) ? self.step : 1 };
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

  /** The value as a string: what was written, else the value attribute, else the middle; snapped. */
  get value() {
    const self = /** @type {any} */ (this);
    const written = self.prop('value').value, given = self.defaultValue;
    const text = written !== '' ? written : given;
    return String(this.#snap(parse(String(text))));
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
   * Proposes the snapped value for a number: false if it is no change, or refused.
   * @param {number} number @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] @param {'commit' | 'input'} [announce]
   */
  #propose(number, reason, event, announce = 'commit') {
    const next = String(this.#snap(number));
    if (next === this.value) return false;
    return this.proposeChange('value', next, { reason, event, announce });
  }

  /** An action: proposes a value (a number or its text), snapped, reason `imperative`. @param {unknown} value @returns {boolean} True if it changed. */
  setValue(value) { return !this.isDisabled && this.#propose(parse(String(value)), 'imperative'); }

  /** An action: one step more. @returns {boolean} True if it changed. */
  increment() { return !this.isDisabled && this.#propose(Number(this.value) + this.#range.step, 'imperative'); }

  /** An action: one step less. @returns {boolean} True if it changed. */
  decrement() { return !this.isDisabled && this.#propose(Number(this.value) - this.#range.step, 'imperative'); }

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
    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      const { min, max } = this.#range, value = Number(this.value);
      const share = String(max > min ? (value - min) / (max - min) : 0);
      if (this.style.getPropertyValue('--pn') !== share) this.style.setProperty('--pn', share);
      this.internals.ariaValueNow = this.value;
      this.internals.ariaValueMin = String(min);
      this.internals.ariaValueMax = String(max);
    });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== this || this.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const { min, max, step } = this.#range, now = Number(this.value);
      const to = {
        ArrowRight: now + step, ArrowUp: now + step, ArrowLeft: now - step, ArrowDown: now - step,
        PageUp: now + 10 * step, PageDown: now - 10 * step, Home: min, End: max,
      }[/** @type {string} */ (event.key)];
      if (to === undefined) return;
      event.preventDefault();
      if (this.#propose(to, 'step-key', event) && before !== '') before = this.value;
    });

    // A press jumps the thumb under the pointer, and the pointer is held until release.
    /** @param {PointerEvent} event @param {'track-press' | 'drag'} reason */
    const follow = (event, reason) => {
      const box = this.getBoundingClientRect(), width = thumb.getBoundingClientRect().width;
      if (box.width === 0) return; // hidden, or not laid out: there is no track to read a position from
      const share = box.width > width ? (event.clientX - box.left - width / 2) / (box.width - width) : 0;
      const { min, max } = this.#range;
      if (this.#propose(min + Math.min(1, Math.max(0, share)) * (max - min), reason, event, 'input')) heard = true;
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
    this.listen(this, 'pointerup', release);
    this.listen(this, 'pointercancel', cancel);
    // A capture taken away by script or by the browser ends the drag; release is a no-op after a pointerup or a cancel.
    this.listen(this, 'lostpointercapture', release);
  }
}
