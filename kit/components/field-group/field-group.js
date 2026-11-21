// @ts-check
/**
 * <ui-field-group heading="Sign in" layout="inline"> <ui-field label="Username">…</ui-field> … </ui-field-group>
 * A titled group of fields: a rule, a title, and the fields one group gap apart. It is a provider: every
 * ui-field inside takes its label layout from the group unless it sets its own.
 * The gap between two groups belongs to what holds them (ui-stack gap="surface", or a card).
 */
import { UIElement, css, define, html, createContext } from '../../core/index.js';

/**
 * @typedef {{ layout: import('../../core/signals.js').Signal<string> }} FieldGroup
 * @type {import('../../core/context.js').Context<FieldGroup | null>}
 */
export const FieldGroupContext = createContext('field-group', null);

export class UIFieldGroup extends UIElement {
  static role = 'group';
  static props = {
    heading: String,
    layout: { type: String, values: ['stacked', 'inline', 'hidden'], default: 'stacked' },
  };
  static styles = css`
    :host { display: flex; flex-direction: column; gap: var(--group-gap); min-width: 0; }
    :host([heading]) { padding-top: var(--field-gap); border-top: var(--border) solid var(--color-ink); }
    strong { display: block; font-size: var(--text-title); line-height: var(--line-title); font-weight: 600; }
    [hidden] { display: none; }
  `;

  connected() {
    const self = /** @type {any} */ (this);
    this.provide(FieldGroupContext, { layout: this.prop('layout') });
    this.effect(() => { this.internals.ariaLabel = self.heading || null; });
  }

  render() {
    const self = /** @type {any} */ (this);
    return html`<strong part="heading" ?hidden=${() => !self.heading}>${this.prop('heading')}</strong><slot></slot>`;
  }
}
define('ui-field-group', UIFieldGroup);
