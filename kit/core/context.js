// @ts-check
/**
 * context.js: the provider pattern. A component provides a value under a context; any element below it,
 * through any number of shadow roots, consumes it. It imports signals.js only.
 *
 * The request travels as a `context-request` event (the Web Components community protocol), so a provider
 * needs no knowledge of its consumers and a consumer none of its provider. What is handed over is a signal:
 * the consumer stays up to date without subscribing by hand, and a provider that appears later is picked up.
 */
import { signal, computed, isSignal } from './signals.js';

/**
 * @template T
 * @typedef {{ name: string, fallback: T }} Context
 */

/**
 * @template T
 * @param {string} name Used in error messages and devtools only: two contexts with one name are still two.
 * @param {T} [fallback] What a consumer reads when nothing above it provides the context.
 * @returns {Context<T>}
 */
export const createContext = (name, fallback) => ({ name, fallback: /** @type {T} */ (fallback) });

export class ContextRequestEvent extends Event {
  /** @param {Context<any>} context @param {(value: import('./signals.js').Signal<any>) => void} callback */
  constructor(context, callback) {
    super('context-request', { bubbles: true, composed: true });
    this.context = context;
    this.callback = callback;
  }
}

/** @type {Set<{ el: Element, context: Context<any>, resolve: (s: import('./signals.js').Signal<any>) => void }>} Consumers still waiting for a provider. */
const waiting = new Set();

/** True if node is inside root, counting shadow roots as part of their host. @param {Node} root @param {Node | null} node */
const composedContains = (root, node) => {
  for (let n = node; n; n = n.parentNode ?? /** @type {ShadowRoot} */ (n).host ?? null) if (n === root) return true;
  return false;
};

/**
 * Provides a context from an element until the abort signal fires.
 * @template T
 * @param {Element} el @param {Context<T>} context @param {T | import('./signals.js').Signal<T>} value A plain value, or a signal to keep consumers live.
 * @param {AbortSignal} until
 * @returns {import('./signals.js').Signal<T>} The signal consumers receive.
 */
export function provide(el, context, value, until) {
  const source = /** @type {import('./signals.js').Signal<T>} */ (isSignal(value) ? value : signal(value));
  el.addEventListener('context-request', (event) => {
    const request = /** @type {ContextRequestEvent} */ (event);
    // A provider does not answer itself: it may consume the same context from further up.
    if (request.context !== context || request.composedPath()[0] === el) return;
    request.stopImmediatePropagation();
    request.callback(source);
  }, { signal: until });
  // Consumers that connected before this provider did.
  for (const entry of [...waiting]) {
    if (entry.context === context && entry.el !== el && composedContains(el, entry.el)) entry.resolve(source);
  }
  return source;
}

/**
 * Consumes a context from an element until the abort signal fires.
 * @template T
 * @param {Element} el @param {Context<T>} context @param {AbortSignal} until
 * @returns {import('./signals.js').Computed<T>} The nearest provider's value, or the context's fallback.
 */
export function consume(el, context, until) {
  /** @type {import('./signals.js').Signal<import('./signals.js').Signal<T> | null>} */
  const provider = signal(null);
  const entry = { el, context, resolve: (/** @type {import('./signals.js').Signal<T>} */ s) => { provider.value = s; waiting.delete(entry); } };
  el.dispatchEvent(new ContextRequestEvent(context, entry.resolve));
  if (!provider.peek()) {
    waiting.add(entry);
    until.addEventListener('abort', () => waiting.delete(entry), { once: true });
  }
  return computed(() => (provider.value ? provider.value.value : context.fallback));
}
