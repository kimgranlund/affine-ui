// @ts-check
/**
 * <ui-field label="Work email" help="We only use it to sign you in."> <ui-input …></ui-input> </ui-field>
 * A field is a provider: the control inside finds it through FieldContext, takes its label as its accessible
 * name, and registers itself so the field can show the control's validation message in place of the help text.
 * layout puts the label above the control (stacked), beside it (inline) or nowhere (hidden: the control keeps
 * the label as its name). Left at auto, a field takes the layout of the ui-field-group it sits in.
 */
import { UIElement, css, define, html, signal, createContext } from '../../core/index.js';
import { FieldGroupContext } from '../field-group/field-group.js';

/**
 * @typedef {{ label: import('../../core/signals.js').Signal<string>, register: (control: HTMLElement) => () => void }} Field
 * @type {import('../../core/context.js').Context<Field | null>}
 */
export const FieldContext = createContext('field', null);

export class UIField extends UIElement {
  static props = { label: String, help: String, layout: { type: String, values: ['auto', 'stacked', 'inline', 'hidden'], default: 'auto' } };
  static styles = css`
    :host { display: block; min-width: 0; }
    .field { display: flex; flex-direction: column; gap: var(--field-gap); min-width: 0; }
    label, .help { padding-inline: var(--text-edge); font-size: var(--text-label); line-height: var(--line-label); }
    label { font-weight: 500; }
    .hidden label { display: none; }
    .inline { display: grid; grid-template-columns: var(--field-label-width, calc(4 * var(--control-height))) minmax(0, 1fr); column-gap: 0; align-items: start; }
    .inline label { grid-column: 1; grid-row: 1 / span 2; align-self: start; display: flex; align-items: center; min-height: var(--control-height); overflow-wrap: anywhere; }
    .inline ::slotted(*), .inline .help { grid-column: 2; }
    .help { color: var(--color-muted); }
    .help.error { color: var(--color-bad); }
    [hidden] { display: none; }
  `;

  /** @type {import('../../core/signals.js').Signal<any>} */
  #control = signal(null);

  /** @type {import('../../core/signals.js').Computed<import('../field-group/field-group.js').FieldGroup | null> | null} */
  #group = null;

  /** The layout in effect: its own, else its group's, else stacked. @returns {string} */
  get resolvedLayout() {
    const own = /** @type {any} */ (this).layout;
    return own !== 'auto' ? own : this.#group?.value?.layout.value ?? 'stacked';
  }

  connected() {
    this.#group = this.consume(FieldGroupContext);
    this.provide(FieldContext, {
      label: this.prop('label'),
      register: (control) => {
        this.#control.value = control;
        return () => { if (this.#control.peek() === control) this.#control.value = null; };
      },
    });
  }

  render() {
    const error = () => (this.#control.value?.showsInvalid ? this.#control.value.validationMessage : '');
    const self = /** @type {any} */ (this);
    return html`
      <div class=${() => `field ${this.resolvedLayout}`}>
        <label part="label" ?hidden=${() => !self.label} @click=${() => this.#control.peek()?.focus()}>${this.prop('label')}</label>
        <slot></slot>
        <div part="help" class=${() => (error() ? 'help error' : 'help')} ?hidden=${() => !error() && !self.help} aria-live="polite">${() => error() || self.help}</div>
      </div>`;
  }
}
define('ui-field', UIField);
