// @ts-check
/**
 * dismiss.js: dismissable, the one stack of open dismiss layers (popovers, menus, tooltips) per document, and the three ways
 * a dismiss layer is dismissed: Escape, a press outside, focus leaving. It imports modal.js only.
 *
 *   this.effect(() => {
 *     if (!this.open) return;
 *     return dismissable(list, { anchor: this, onDismiss: (reason, event) => { this.open = false; } });
 *   });
 *
 * dismissable(layer, { anchor?, onDismiss, escape = true, outside = true, focus = true }) → cleanup
 *   - Mounting pushes the dismiss layer on its document's stack. Its parent is the topmost dismiss layer already on the stack that
 *     contains `anchor` (or, with no anchor, the dismiss layer itself) in the DOM; a dismiss layer opened from inside another is so its
 *     child. A dismiss layer with no parent is a root. The subtree of a dismiss layer is it, its anchor, and its children's subtrees.
 *   - Dismissal: onDismiss(reason, event) with reason 'escape', 'outside' or 'focus'. A dismiss layer that is dismissed leaves the
 *     stack at once, its children first, each told with the same reason and event, topmost first; its cleanup then
 *     does nothing. onDismiss decides what closing means: this file hides nothing.
 *   - Escape: one keydown listener per document, in the capture phase of its window, so it runs before any listener in
 *     the page and before a modal <dialog> closes. It goes to the topmost dismiss layer whose `escape` is on and which
 *     is not behind an open modal dialog (`behindModal(layer)`). Dismiss layers with `escape: false` above it are passed over, and
 *     leave with it as its children when they are; dismiss layers behind a modal are passed over, untold, so the dialog takes the key. It calls
 *     preventDefault() on the event, which keeps an open modal dialog open, and nothing else (no stopPropagation).
 *     With no such dismiss layer it does nothing, and the dialog takes the next Escape as usual. A key with isComposing is
 *     ignored.
 *   - Outside: one pointerdown listener per document, capture phase. Each dismiss layer with `outside` on whose subtree is
 *     not on the event's composed path is dismissed, so a press inside a parent and outside its child closes the
 *     child and its children and not the parent. Nothing is prevented.
 *   - Focus: one focusin listener per document, capture phase. Each dismiss layer with `focus` on whose subtree does not hold
 *     the newly focused element is dismissed. Focus leaving the window (a blur with no focusin) dismisses nothing.
 *   - A dismiss layer no longer in its document is dropped from the stack, untold, at the next event.
 *   - cleanup takes the dismiss layer off the stack (its children stay, under no parent of theirs, so each becomes a root).
 *     The document's listeners go when its stack is empty, by cleanup or by dismissal. Called twice, or after a dismissal, it does nothing.
 * It holds no timer, no observer and no frame.
 */

import { behindModal } from './modal.js';

/** @typedef {'escape' | 'outside' | 'focus'} Reason */
/**
 * @typedef {object} Layer
 * @property {HTMLElement} layer
 * @property {Element | undefined} anchor
 * @property {Layer | null} parent
 * @property {(reason: Reason, event: Event) => void} onDismiss
 * @property {boolean} escape
 * @property {boolean} outside
 * @property {boolean} focus
 */

/** @type {WeakMap<Document, { stack: Layer[], off: AbortController }>} */
const docs = new WeakMap();

/** @param {Layer[]} stack @param {Layer} entry @returns {Layer[]} the entry and its descendants on the stack, topmost first */
const family = (stack, entry) => stack.filter((e) => { for (let p = /** @type {Layer | null} */ (e); p; p = p.parent) if (p === entry) return true; return false; }).reverse();

/** @param {Layer[]} stack @param {Layer} entry @param {(n: Node) => boolean} has */
const inSubtree = (stack, entry, has) => family(stack, entry).some((e) => has(e.layer) || (!!e.anchor && has(e.anchor)));

/** @param {Document} doc */
function listen(doc) {
  const off = new AbortController();
  const state = { stack: /** @type {Layer[]} */ ([]), off };
  const live = () => { state.stack = state.stack.filter((e) => e.layer.isConnected); return state.stack; };
  /** @param {Layer} entry @param {Reason} reason @param {Event} event */
  const dismiss = (entry, reason, event) => {
    for (const e of family(state.stack, entry)) {
      if (!state.stack.includes(e)) continue;
      state.stack = state.stack.filter((x) => x !== e);
      e.onDismiss(reason, event);
    }
    if (!state.stack.length && docs.get(doc) === state) { off.abort(); docs.delete(doc); }
  };
  /** @param {Reason} reason @param {Event} event @param {(n: Node) => boolean} has @param {'outside' | 'focus'} flag */
  const sweep = (reason, event, has, flag) => {
    for (const e of [...live()].reverse()) if (e[flag] && state.stack.includes(e) && !inSubtree(state.stack, e, has)) dismiss(e, reason, event);
  };
  const view = doc.defaultView ?? window;
  view.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.isComposing) return;
    const top = [...live()].reverse().find((e) => e.escape && !behindModal(e.layer));
    if (!top) return;
    event.preventDefault();
    dismiss(top, 'escape', event);
  }, { capture: true, signal: off.signal });
  doc.addEventListener('pointerdown', (event) => {
    const path = event.composedPath();
    sweep('outside', event, (n) => path.includes(n), 'outside');
  }, { capture: true, signal: off.signal });
  doc.addEventListener('focusin', (event) => {
    const to = event.target;
    if (!(to instanceof Node)) return;
    sweep('focus', event, (n) => n.contains(to), 'focus');
  }, { capture: true, signal: off.signal });
  return state;
}

/**
 * @param {HTMLElement} layer
 * @param {{ anchor?: Element, onDismiss: (reason: Reason, event: Event) => void, escape?: boolean, outside?: boolean, focus?: boolean }} options
 * @returns {() => void}
 */
export function dismissable(layer, { anchor, onDismiss, escape = true, outside = true, focus = true }) {
  const doc = layer.ownerDocument;
  let state = docs.get(doc);
  if (!state) docs.set(doc, state = listen(doc));
  const from = anchor ?? layer;
  const parent = [...state.stack].reverse().find((e) => e.layer !== layer && e.layer.contains(from)) ?? null;
  /** @type {Layer} */
  const entry = { layer, anchor, parent, onDismiss, escape, outside, focus };
  state.stack.push(entry);
  return () => {
    const s = docs.get(doc);
    if (!s || !s.stack.includes(entry)) return;
    s.stack = s.stack.filter((e) => e !== entry);
    for (const e of s.stack) if (e.parent === entry) e.parent = null;
    if (!s.stack.length) { s.off.abort(); docs.delete(doc); }
  };
}
