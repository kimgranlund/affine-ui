// @ts-check
/**
 * <ui-button variant="primary" type="submit">Save</ui-button>
 * Slots: start and end take a <ui-icon>; the default slot is the label. With no label it is an icon button.
 * Geometry: H tall. An icon box sits one margin from the outer edge, label text two margins.
 * size="sm" is a nested control: one slot tall, to sit inside an input.
 * A toggle button: set aria-pressed on the element. aria-label, aria-pressed, aria-expanded and aria-haspopup
 * are forwarded to the real button inside, so assistive technology hears them where the focus is.
 */
import { UIFormElement, css, define, html, signal, classes } from '../../core/index.js';
import { filled } from '../shared.js';

export class UIButton extends UIFormElement {
  static props = {
    variant: { type: String, values: ['default', 'primary', 'quiet'], default: 'default' },
    type: { type: String, values: ['button', 'submit', 'reset'], default: 'button' },
    size: { type: String, values: ['md', 'sm'], default: 'md' },
  };
  static shadow = /** @type {ShadowRootInit} */ ({ mode: 'open', delegatesFocus: true });
  static resets = [];
  static styles = css`
    :host { display: inline-flex; vertical-align: middle; }
    button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: var(--gutter);
      width: 100%; height: var(--control-height); padding-inline: var(--inset);
      border: var(--border) solid var(--color-edge);
      border-radius: var(--radius-start, var(--control-radius)) var(--radius-end, var(--control-radius)) var(--radius-end, var(--control-radius)) var(--radius-start, var(--control-radius));
      background: var(--color-bench); color: var(--color-ink); font-weight: 500; line-height: 1; white-space: nowrap; cursor: pointer; }
    :host([variant="primary"]) button { background: var(--color-accent); border-color: var(--color-accent); color: var(--color-on-accent); }
    :host([variant="quiet"]) button { background: transparent; border-color: transparent; }
    button:focus-visible { outline: var(--focus-ring); outline-offset: 2px; }
    button:disabled { opacity: 0.45; cursor: default; }
    .label { padding-inline: var(--margin); }
    .label.after { padding-inline-start: 0; }
    .label.before { padding-inline-end: 0; }
    .label.empty { display: none; }
    :host([aria-pressed="true"]) button { background: var(--color-tint); border-color: var(--color-ink); }
    :host([variant="quiet"][aria-pressed="true"]) button { background: transparent; color: var(--color-ink); }
    :host([size="sm"]) button { height: var(--nested-height); padding-inline: 0; gap: calc(var(--gutter) / 2); font-size: var(--text-label);
      border-radius: var(--nested-radius); min-width: var(--nested-height); }
    :host([size="sm"]) ::slotted(ui-icon) { --slot: var(--nested-height); --icon-md: var(--text-label); --icon-sm: var(--text-label); --icon-lg: var(--text-label); }
  `;
  static forwarded = ['aria-label', 'aria-pressed', 'aria-expanded', 'aria-haspopup'];

  #start = signal(false);
  #end = signal(false);
  #label = signal(false);
  /** @type {import('../../core/signals.js').Signal<Record<string, string | null>>} */
  #aria = signal({});

  connected() {
    const names = /** @type {typeof UIButton} */ (this.constructor).forwarded;
    const read = () => { this.#aria.value = Object.fromEntries(names.map((n) => [n, this.getAttribute(n)])); };
    const observer = new MutationObserver(read);
    observer.observe(this, { attributes: true, attributeFilter: names });
    read();
    this.effect(() => () => observer.disconnect());
  }

  formValue() { return null; }
  problem() { return null; }

  render() {
    const onClick = () => { const t = /** @type {any} */ (this).type; if (t !== 'button') this.submit(t); };
    return html`
      <button part="control" type="button" ?disabled=${() => this.isDisabled} @click=${onClick}
        aria-label=${() => this.#aria.value['aria-label']} aria-pressed=${() => this.#aria.value['aria-pressed']}
        aria-expanded=${() => this.#aria.value['aria-expanded']} aria-haspopup=${() => this.#aria.value['aria-haspopup']}>
        <slot name="start" @slotchange=${filled(this.#start)}></slot>
        <span class=${() => classes({ label: true, after: this.#start.value, before: this.#end.value, empty: !this.#label.value })}><slot @slotchange=${filled(this.#label)}></slot></span>
        <slot name="end" @slotchange=${filled(this.#end)}></slot>
      </button>`;
  }
}
define('ui-button', UIButton);
