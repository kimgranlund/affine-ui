// @ts-check
/**
 * <ui-slider><input data-part="input" type="range" name="size" min="10" max="22" value="14" aria-label="Font size"></ui-slider>
 * A native range input the author writes, in the look of the jig: a thick track that breaks around a tall pill thumb.
 * The input carries the name, the value, min, max and step. Geometry: H tall. The track is M + B thick; the
 * thumb is one slot tall and one text edge (2M) wide.
 * The class keeps one custom property on the input, --pn: the value as a share of the range, which the track
 * is painted from. It follows the user. A script that writes the input's value sets it through `value` here,
 * or calls update() afterwards, because a script write fires no event.
 */
import { UIElement, define } from '../../core/index.js';
import { inputOf } from '../shared.js';

export class UISlider extends UIElement {
  /** The author's range input. @returns {HTMLInputElement | null} */
  get input() { return inputOf(this); }
  /** Focus goes to the native control: the box itself is not focusable. @param {FocusOptions} [options] */
  focus(options) { this.input?.focus(options); }

  /** The input's value. Writing it here also moves the track. */
  get value() { return this.input?.value ?? ''; }
  set value(value) { const input = this.input; if (input) { input.value = String(value); this.update(); } }

  /** Brings the track in step with the input. */
  update() {
    const input = this.input;
    if (!input) return;
    const min = Number(input.min || 0), max = Number(input.max || 100), value = Number(input.value);
    input.style.setProperty('--pn', String(max > min ? (value - min) / (max - min) : 0));
  }

  connected() {
    this.listen(this, 'input', () => this.update());
    this.listen(this.ownerDocument, 'reset', () => queueMicrotask(() => this.update()), { capture: true });
    const observer = new MutationObserver(() => this.update());
    observer.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['min', 'max', 'value', 'step'] });
    this.effect(() => () => observer.disconnect());
    this.update();
  }
}
define('ui-slider', UISlider);
