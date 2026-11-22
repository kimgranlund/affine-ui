// @ts-check
/**
 * <ui-tier tier="content"> … </ui-tier>
 * A scope for one kind of page. It sets the text size and space through tokens/tiers, and provides TierContext.
 */
import { UIElement } from '../../core/element.js';
import { createContext } from '../../core/context.js';

/** @type {import('../../core/context.js').Context<'product' | 'content' | 'brand'>} The tier of the page a component sits in. */
export const TierContext = createContext('tier', 'product');

export class UITier extends UIElement {
  static props = { tier: { type: String, values: ['product', 'content', 'brand'], default: 'product' } };
  connected() { this.provide(TierContext, this.prop('tier')); }
}
