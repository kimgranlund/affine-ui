// @ts-check
/**
 * <ui-card heading="Invite by link"> <p slot="description">…</p> … <ui-button slot="actions">Save</ui-button> </ui-card>
 * A surface (level 3). level="dialog" takes the dialog padding and radius.
 */
import { UIElement, css, define, html, signal } from '../../core/index.js';
import { filled } from '../shared.js';

export class UICard extends UIElement {
  static props = {
    heading: String,
    level: { type: String, values: ['card', 'dialog'], default: 'card' },
  };
  static styles = css`
    :host { display: flex; flex-direction: column; gap: var(--surface-padding); min-width: 0;
      padding: calc(var(--surface-padding) - var(--border)); border: var(--border) solid var(--color-line);
      border-radius: var(--surface-radius); background: var(--color-bench); }
    :host([level="dialog"]) { padding: calc(var(--dialog-padding) - var(--border)); border-radius: var(--dialog-radius); border-color: var(--color-edge); }
    header strong { display: block; font-size: var(--text-title); line-height: var(--line-title); font-weight: 600; }
    header ::slotted(*) { margin: 0; color: var(--color-muted); }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: var(--row-gap); }
    [hidden] { display: none; }
  `;
  #description = signal(false);
  #actions = signal(false);
  render() {
    const self = /** @type {any} */ (this);
    return html`
      <header ?hidden=${() => !self.heading && !this.#description.value}><strong>${this.prop('heading')}</strong><slot name="description" @slotchange=${filled(this.#description)}></slot></header>
      <slot></slot>
      <footer ?hidden=${() => !this.#actions.value}><slot name="actions" @slotchange=${filled(this.#actions)}></slot></footer>`;
  }
}
define('ui-card', UICard);
