// @ts-check
/**
 * <ui-textarea name="note" placeholder="Why" rows="3" label="Reason"></ui-textarea>
 * A multi-line control: the same border, radius and text edge as a one-line one.
 */
import { UIFormElement, css, define, html } from '../../core/index.js';
import { change } from '../shared.js';

export class UITextarea extends UIFormElement {
  static props = {
    placeholder: String,
    label: String,
    rows: { type: Number, default: 2 },
    mono: Boolean,
    readonly: Boolean,
  };
  static shadow = /** @type {ShadowRootInit} */ ({ mode: 'open', delegatesFocus: true });
  static styles = css`
    :host { display: block; min-width: 0; }
    textarea { display: block; width: 100%; min-height: calc(2 * var(--control-height)); margin: 0; resize: vertical;
      padding: var(--inset) calc(var(--text-edge) - var(--border)); border: var(--border) solid var(--color-edge); border-radius: var(--control-radius);
      background: var(--color-paper); color: var(--color-ink); font: inherit; line-height: var(--line-body); }
    :host([mono]) textarea { font-family: var(--font-mono, ui-monospace, Menlo, monospace); font-size: var(--text-label); line-height: 1.5; }
    textarea:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
    textarea::placeholder { color: var(--color-muted); opacity: 1; }
    :host(:state(disabled)) textarea { opacity: 0.45; }
  `;
  render() {
    const self = /** @type {any} */ (this);
    return html`<textarea part="input" rows=${this.prop('rows')} .value=${this.prop('value')} placeholder=${() => self.placeholder || null}
      aria-label=${() => self.label || self.placeholder || null} spellcheck="false"
      ?disabled=${() => this.isDisabled} ?readonly=${this.prop('readonly')} ?required=${this.prop('required')}
      @input=${(/** @type {Event} */ e) => { self.value = /** @type {HTMLTextAreaElement} */ (e.target).value; }}
      @change=${() => change(this)}></textarea>`;
  }
}
define('ui-textarea', UITextarea);
