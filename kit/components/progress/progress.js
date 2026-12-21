// @ts-check
/**
 * <ui-progress value="40" aria-label="Upload"></ui-progress>
 * A progress bar: role progressbar on the element, which is the slider's track (one --small-range-track-lg thick, the track colour,
 * fully rounded) with a fill the element creates (data-part="fill", aria-hidden) in the accent, as long as the value's share of max.
 *
 * `value` is text: a plain decimal number (as the slider reads one) is held inside 0 and max; anything else, or no value
 * attribute, is indeterminate. `max` is a number above 0, else 100.
 * The class keeps --pn on the element, the share of max (absent while indeterminate), which the fill is drawn from.
 * ARIA, through ElementInternals (so an author's own attribute wins): aria-valuemin 0, aria-valuemax max, aria-valuenow the held
 * value and aria-valuetext the share as a whole percent ("40%"); while indeterminate valuenow and valuetext are absent.
 * Indeterminate: :state(indeterminate), and the fill spans the track as dashes that march to the inline end (progress.css: an
 * animation of the fill's ground, slower under reduced motion; no transition).
 */
import { UIElement } from '../../core/element.js';

/** A plain decimal number, or NaN. @param {string} text */
const parse = (text) => (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(text) ? Number(text) : NaN);

export class UIProgress extends UIElement {
  static role = 'progressbar';
  static phrases = { percent: '{percent}%' };
  static props = {
    value: String,
    max: { type: Number, default: 100 },
  };
  static parts = { fill: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } } };

  /** The range's end: max above 0 and finite, else 100. */
  get #max() {
    const max = /** @type {any} */ (this).max;
    return Number.isFinite(max) && max > 0 ? max : 100;
  }

  /** The value held inside 0 and max, or null while indeterminate. @returns {number | null} */
  get #now() {
    const v = parse(String(/** @type {any} */ (this).value ?? ''));
    return Number.isFinite(v) ? Math.min(this.#max, Math.max(0, v)) : null;
  }

  connected() {
    this.ensurePart('fill');
    this.effect(() => this.state('indeterminate', this.#now === null));
    this.effect(() => {
      const now = this.#now, share = now === null ? '' : String(now / this.#max);
      if (this.style.getPropertyValue('--pn') === share) return;
      if (share === '') this.style.removeProperty('--pn'); else this.style.setProperty('--pn', share);
    });
    this.effect(() => {
      const now = this.#now, i = this.internals;
      i.ariaValueMin = '0';
      i.ariaValueMax = String(this.#max);
      i.ariaValueNow = now === null ? null : String(now);
      i.ariaValueText = now === null ? null : this.phrase('percent', { percent: Math.round((now / this.#max) * 100) });
    });
  }
}
