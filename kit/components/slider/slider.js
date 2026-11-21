// @ts-check
/**
 * <ui-slider name="size" min="10" max="22" step="1" value="14" aria-label="Font size"></ui-slider>
 * A native range input in the look of the jig: a thick track that breaks around a tall pill thumb.
 * Geometry: H tall. The track is M + B thick; the thumb is one slot tall and one text edge (2M) wide.
 */
import { UIFormElement, css, define, html } from '../../core/index.js';
import { change } from '../shared.js';

export class UISlider extends UIFormElement {
  static props = {
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    label: String,
  };
  static shadow = /** @type {ShadowRootInit} */ ({ mode: 'open', delegatesFocus: true });
  static styles = css`
    :host { display: inline-block; width: 12em; min-width: 0; vertical-align: middle; }
    input { -webkit-appearance: none; appearance: none; display: block; width: 100%; min-width: 0; height: var(--control-height); margin: 0; background: transparent; cursor: pointer;
      --tw: var(--text-edge); --th: calc(var(--margin) + var(--border));
      --at: calc(var(--tw) / 2 + var(--pn, 0.5) * (100% - var(--tw)));
      --rail: linear-gradient(to right, var(--color-ink) 0, var(--color-ink) calc(var(--at) - var(--tw)), transparent calc(var(--at) - var(--tw)), transparent calc(var(--at) + var(--tw)), var(--color-track) calc(var(--at) + var(--tw)), var(--color-track) 100%); }
    input::-webkit-slider-runnable-track { height: var(--th); border-radius: calc(var(--th) / 2); background: var(--rail); }
    input::-moz-range-track { height: var(--th); border-radius: calc(var(--th) / 2); background: var(--rail); }
    input::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: var(--tw); height: var(--slot); margin-top: calc((var(--th) - var(--slot)) / 2); border: 0; border-radius: var(--margin); background: var(--color-ink); }
    input::-moz-range-thumb { width: var(--tw); height: var(--slot); border: 0; border-radius: var(--margin); background: var(--color-ink); }
    input:focus-visible { outline: var(--focus-ring); outline-offset: 2px; border-radius: var(--control-radius); }
    input:disabled { opacity: 0.45; cursor: default; }
  `;

  /** The value as a number, held inside min and max. An empty value reads as the middle, as a native range does. */
  get number() {
    const self = /** @type {any} */ (this);
    const n = self.value === '' ? (self.min + self.max) / 2 : Number(self.value);
    return Math.min(self.max, Math.max(self.min, Number.isNaN(n) ? self.min : n));
  }

  /** @type {import('../../core/signals.js').Computed<string> | null} A property hole takes a signal, so the text is a computed. */
  #text = null;
  connected() { this.#text = this.computed(() => String(this.number)); }

  formValue() { return String(this.number); }
  problem() { return null; }

  render() {
    const self = /** @type {any} */ (this);
    const share = () => (self.max > self.min ? (this.number - self.min) / (self.max - self.min) : 0);
    return html`<input part="input" type="range" min=${this.prop('min')} max=${this.prop('max')} step=${this.prop('step')}
      .value=${this.#text} style=${() => `--pn:${share()}`} aria-label=${() => self.label || this.getAttribute('aria-label') || null}
      ?disabled=${() => this.isDisabled}
      @input=${(/** @type {Event} */ e) => { self.value = /** @type {HTMLInputElement} */ (e.target).value; }}
      @change=${() => change(this)}>`;
  }
}
define('ui-slider', UISlider);
