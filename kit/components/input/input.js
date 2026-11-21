// @ts-check
/**
 * <ui-input name="email" type="email" placeholder="Work email" required>
 *   <ui-icon slot="start" name="user"></ui-icon>
 * </ui-input>
 * A composite input with the anatomy of a button: icon boxes one margin from the edge, text two.
 * The start and end slots take an icon, a text affix (<span slot="start">http://</span>), a key hint (<kbd>),
 * or a nested control (<ui-button size="sm">, <ui-switch>), which sits one margin from the top, side and bottom.
 * The native <input> lives in the shadow root, so typing, autofill and validation are the browser's own;
 * the host carries the form value.
 */
import { UIFormElement, css, define, html, signal, classes } from '../../core/index.js';
import { filled, change } from '../shared.js';
import { FieldContext } from '../field/field.js';

const FLAGS = ['valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput'];

export class UIInput extends UIFormElement {
  static props = {
    type: { type: String, default: 'text' },
    placeholder: String,
    label: String,
    pattern: String,
    autocomplete: String,
    readonly: Boolean,
  };
  static shadow = /** @type {ShadowRootInit} */ ({ mode: 'open', delegatesFocus: true });
  static styles = css`
    :host { display: block; min-width: 0; }
    .box { display: flex; align-items: center; gap: var(--gutter); height: var(--control-height); padding-inline: var(--inset);
      border: var(--border) solid var(--color-edge); background: var(--color-paper); color: var(--color-ink);
      border-radius: var(--radius-start, var(--control-radius)) var(--radius-end, var(--control-radius)) var(--radius-end, var(--control-radius)) var(--radius-start, var(--control-radius)); }
    .box:focus-within { outline: var(--focus-ring); outline-offset: 2px; }
    :host(:state(user-invalid)) .box { border-color: var(--color-bad); }
    :host(:state(disabled)) .box { opacity: 0.45; }
    input { flex: 1 1 auto; min-width: 0; width: 100%; height: 100%; padding: 0; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; }
    input.first { padding-inline-start: var(--margin); }
    input.last { padding-inline-end: var(--margin); }
    input::placeholder { color: var(--color-muted); opacity: 1; }
    ::slotted(ui-icon) { color: var(--color-muted); }
    ::slotted(span), ::slotted(kbd) { white-space: nowrap; font-weight: 500; }
    ::slotted(span[slot="start"]) { padding-inline-start: var(--margin); }
    ::slotted(span[slot="end"]) { padding-inline-end: var(--margin); }
    ::slotted(kbd) { display: inline-flex; align-items: center; height: var(--nested-height); padding-inline: var(--margin); border: var(--border) solid var(--color-line);
      border-radius: var(--nested-radius); background: var(--color-bench); color: var(--color-muted); font: inherit; font-size: var(--text-label); }
    ::slotted(ui-switch[slot="end"]) { margin-inline-end: calc((var(--slot) - var(--mark)) / 2); min-height: 0; }
  `;

  #start = signal(false);
  #end = signal(false);
  /** @type {HTMLInputElement | null} */
  #input = null;
  /** @type {import('../../core/signals.js').Computed<import('../field/field.js').Field | null> | null} */
  #field = null;

  connected() {
    this.#field = this.consume(FieldContext);
    this.effect(() => this.#field?.value?.register(this));
  }

  /** The browser's own verdict on the inner input, brought up to date first. */
  problem() {
    const input = this.#input, self = /** @type {any} */ (this);
    if (!input) return super.problem();
    if (input.value !== self.value) input.value = self.value;
    input.required = self.required;
    input.type = self.type;
    if (self.pattern) input.pattern = self.pattern; else input.removeAttribute('pattern');
    if (input.validity.valid) return null;
    return { flags: Object.fromEntries(FLAGS.map((f) => [f, /** @type {any} */ (input.validity)[f]])), message: input.validationMessage, anchor: input };
  }

  rendered() { this.publish(); }

  render() {
    const self = /** @type {any} */ (this);
    const name = () => self.label || this.#field?.value?.label.value || self.placeholder || null;
    return html`
      <div class="box" part="box">
        <slot name="start" @slotchange=${filled(this.#start)}></slot>
        <input part="input" ${(/** @type {HTMLInputElement} */ el) => { this.#input = el; }}
          class=${() => classes({ first: !this.#start.value, last: !this.#end.value })}
          .value=${this.prop('value')} type=${this.prop('type')} placeholder=${() => self.placeholder || null}
          autocomplete=${() => self.autocomplete || null} aria-label=${name}
          ?disabled=${() => this.isDisabled} ?readonly=${this.prop('readonly')} ?required=${this.prop('required')}
          @input=${(/** @type {Event} */ e) => { self.value = /** @type {HTMLInputElement} */ (e.target).value; }}
          @change=${() => change(this)}
          @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter') this.submit(); }}>
        <slot name="end" @slotchange=${filled(this.#end)}></slot>
      </div>`;
  }
}
define('ui-input', UIInput);
