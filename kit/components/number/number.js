// @ts-check
/**
 * <ui-number name="slope" min="0" max="4" step="0.5" value="2" unit="×F" label="Slot slope"></ui-number>
 * A value box: a unit and a number. Arrow keys step it; Shift steps by ten, Alt by a fifth.
 * Before a step is applied it fires a cancelable `step` event ({ direction, value }), so a host can
 * take the step over (to snap it, say). Geometry: a composite input, the unit two margins from the edge.
 */
import { UIFormElement, css, define, html } from '../../core/index.js';
import { change } from '../shared.js';

const round = (/** @type {number} */ n) => Math.round(n * 1000) / 1000;

export class UINumber extends UIFormElement {
  static props = {
    min: { type: Number, default: -Infinity },
    max: { type: Number, default: Infinity },
    step: { type: Number, default: 1 },
    unit: String,
    label: String,
    placeholder: String,
  };
  static shadow = /** @type {ShadowRootInit} */ ({ mode: 'open', delegatesFocus: true });
  static styles = css`
    :host { display: block; min-width: 0; }
    .box { display: flex; align-items: center; gap: var(--gutter); height: var(--control-height); padding-inline: calc(var(--text-edge) - var(--border));
      border: var(--border) solid var(--color-edge); border-radius: var(--control-radius); background: var(--color-paper); color: var(--color-ink); }
    .box:focus-within { outline: var(--focus-ring); outline-offset: 2px; }
    :host(:state(disabled)) .box { opacity: 0.45; }
    .unit { font-size: var(--text-label); color: var(--color-muted); white-space: nowrap; }
    .unit:empty { display: none; }
    input { flex: 1 1 auto; min-width: 0; width: 100%; height: 100%; padding: 0; border: 0; outline: 0; background: transparent; color: inherit;
      font: inherit; font-family: var(--font-mono, ui-monospace, Menlo, monospace); font-variant-numeric: tabular-nums; text-align: right; }
    input::placeholder { color: var(--color-muted); opacity: 1; }
  `;

  /** Holds a number inside min and max. @param {number} n */
  clamp(n) { const self = /** @type {any} */ (this); return Math.min(self.max, Math.max(self.min, round(n))); }

  problem() {
    const self = /** @type {any} */ (this);
    if (self.value === '') return super.problem();
    const n = Number(self.value);
    if (Number.isNaN(n)) return { flags: { badInput: true }, message: 'Please enter a number.' };
    if (n < self.min) return { flags: { rangeUnderflow: true }, message: `Please enter ${self.min} or more.` };
    if (n > self.max) return { flags: { rangeOverflow: true }, message: `Please enter ${self.max} or less.` };
    return null;
  }

  /** Steps the value. @param {1 | -1} direction @param {number} [factor] */
  stepBy(direction, factor = 1) {
    const self = /** @type {any} */ (this);
    const from = Number(self.value);
    const value = this.clamp((Number.isNaN(from) ? 0 : from) + direction * self.step * factor);
    if (!this.emit('step', { direction, value })) return;
    self.value = String(value);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    change(this);
  }

  render() {
    const self = /** @type {any} */ (this);
    const finite = (/** @type {number} */ n) => (Number.isFinite(n) ? String(n) : null);
    return html`
      <div class="box" part="box">
        <span class="unit" part="unit" aria-hidden="true">${this.prop('unit')}</span>
        <input part="input" type="text" inputmode="decimal" autocomplete="off" role="spinbutton"
          .value=${this.prop('value')} placeholder=${() => self.placeholder || null}
          aria-label=${() => (self.label ? self.label + (self.unit ? ` (${self.unit})` : '') : null)}
          aria-valuenow=${() => (self.value === '' || Number.isNaN(Number(self.value)) ? null : self.value)}
          aria-valuemin=${() => finite(self.min)} aria-valuemax=${() => finite(self.max)}
          ?disabled=${() => this.isDisabled}
          @input=${(/** @type {Event} */ e) => { self.value = /** @type {HTMLInputElement} */ (e.target).value; }}
          @change=${() => change(this)}
          @keydown=${(/** @type {KeyboardEvent} */ e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            this.stepBy(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : e.altKey ? 0.2 : 1);
          }}>
      </div>`;
  }
}
define('ui-number', UINumber);
