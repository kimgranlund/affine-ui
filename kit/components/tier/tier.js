// @ts-check
/**
 * <ui-tier tier="content"> … </ui-tier>
 * A scope for one kind of page. It sets the text size and space through tokens/tiers, and provides TierContext.
 */
import { UIElement, css, define, html, createContext } from '../../core/index.js';

/** @type {import('../../core/context.js').Context<'product' | 'content' | 'brand'>} The tier of the page a component sits in. */
export const TierContext = createContext('tier', 'product');

export class UITier extends UIElement {
  static props = { tier: { type: String, values: ['product', 'content', 'brand'], default: 'product' } };
  static styles = css`:host { display: block; }`;
  connected() { this.provide(TierContext, this.prop('tier')); }
  render() { return html`<slot></slot>`; }
}
define('ui-tier', UITier);
