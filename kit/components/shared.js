// @ts-check
/** Small pieces several components share. */
import { css } from '../core/element.js';

/** A slotchange handler that keeps a signal true while the slot holds an element or non-blank text. @param {import('../core/signals.js').Signal<boolean>} s */
export const filled = (s) => (/** @type {Event} */ event) => {
  const slot = /** @type {HTMLSlotElement} */ (event.target);
  s.value = slot.assignedNodes({ flatten: true }).some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());
};

/** Dispatches a native-style change event, which unlike the built-in one leaves the shadow root. @param {HTMLElement} el */
export const change = (el) => el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));

export const focusable = css`
  :host(:focus-visible) { outline: var(--focus-ring); outline-offset: 2px; }
  :host(:state(disabled)) { opacity: 0.45; cursor: default; pointer-events: none; }
`;
