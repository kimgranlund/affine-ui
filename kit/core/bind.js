// @ts-check
/**
 * bind.js: the one place a template or a description writes the DOM. It imports signals.js only.
 * html.js (templates) and jsx.js (descriptions) both build on it, so they bind alike.
 *
 * Surface (DOM-free ones marked):
 *   attributeText(name, v)       DOM-free. null for null, undefined or false; "" for true; any other value as text.
 *                                An aria-* boolean is the exception: it is "true" or "false", never removed.
 *   setAttribute(el, name, v)    writes attributeText, or removes the attribute; only when that changes it
 *   setBoolean(el, name, v)      the attribute is present when v is truthy; only when that changes it
 *   setProperty(el, name, v)     el[name] = v; only when v differs (Object.is) from the property, and not again for the
 *                                v it wrote last while the property still reads the copy that write made (a setter that
 *                                stores a copy, as ui-upload's value does, would otherwise loop). Only an object that is
 *                                neither v nor what the property held before counts as such a copy; a read-back of
 *                                "", 0 or the old value is no witness, so a property that changes by other means (a
 *                                reset, a click, children added later) is written again. A repeated call with the same v
 *                                writes again as before, except where the property still reads the copy the last write
 *                                made, even if the element's context changed since: there it writes nothing.
 *   listen(el, type, handler)    returns stop. handler is a function, a { handleEvent } object, or [one of those,
 *                                options]. A function is called with this = el. A null handler does nothing.
 *   bindRef(el, fn)              runs fn(el) once, untracked; returns what it returned if that is a function (the
 *                                cleanup for when the node is removed), else undefined
 *   isLive(v, kind), read(v)     DOM-free. A signal is live in every hole. A function is live in a 'text', 'attr' or
 *                                'bool' hole and a plain value in a 'prop' hole. read() returns what a live value holds
 *   Region(start, end, hook)     the nodes between two comments. set(v) keeps a text node while the value stays text,
 *                                inserts a Node, empties for null, undefined or a boolean, and hands anything else
 *                                (a template, a description, a list) to hook(v, region). clear() empties it
 *   placeKeyed(parent, nodes, before)  puts nodes, in order, before a node: with moveBefore() where the browser has
 *                                it (focus and state survive, a connected custom element is told by
 *                                connectedMoveCallback instead of being disconnected), else insertBefore()
 *
 * html.js and jsx.js write the DOM through these and call no setAttribute, addEventListener, moveBefore or
 * insertBefore of their own.
 */
import { untracked, isSignal } from './signals.js';

/** @typedef {'text' | 'attr' | 'bool' | 'prop' | 'child' | 'event'} HoleKind */

/** @param {string} name @param {unknown} v @returns {string | null} */
export function attributeText(name, v) {
  if (typeof v === 'boolean' && name.startsWith('aria-')) return String(v);
  if (v == null || v === false) return null;
  return v === true ? '' : String(v);
}

/** @param {Element} el @param {string} name @param {unknown} v */
export function setAttribute(el, name, v) {
  const text = attributeText(name, v);
  if (text === null) { if (el.hasAttribute(name)) el.removeAttribute(name); }
  else if (el.getAttribute(name) !== text) el.setAttribute(name, text);
}

/** @param {Element} el @param {string} name @param {unknown} v */
export function setBoolean(el, name, v) {
  const on = !!v;
  if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on);
}

/** @param {Element} el @param {string} name @param {unknown} v */
export function setProperty(el, name, v) {
  const node = /** @type {any} */ (el);
  const mine = wrote.get(el)?.get(name);
  const before = node[name];
  if (Object.is(before, v) || (mine && Object.is(mine.value, v) && Object.is(before, mine.back))) return;
  node[name] = v;
  const back = node[name];
  let names = wrote.get(el);
  if (!names) wrote.set(el, (names = new Map()));
  // A witness only when this write made it: an object that is neither v nor what the property held before.
  if (back !== null && typeof back === 'object' && back !== before && back !== v) names.set(name, { value: v, back }); else names.delete(name);
}

/** @type {WeakMap<Element, Map<string, { value: unknown, back: unknown }>>} What setProperty last wrote, and what the property read right after. */
const wrote = new WeakMap();

/**
 * @param {Element} el @param {string} type
 * @param {unknown} handler A function, a { handleEvent } object, or [either, options].
 * @returns {() => void} Removes the listener.
 */
export function listen(el, type, handler) {
  const [target, options] = Array.isArray(handler) ? handler : [handler];
  /** @param {Event} event */
  const call = (event) => {
    if (typeof target === 'function') target.call(el, event);
    else /** @type {any} */ (target)?.handleEvent?.(event);
  };
  el.addEventListener(type, call, options);
  return () => el.removeEventListener(type, call, options);
}

/** @param {Element} el @param {(el: any) => unknown} fn @returns {(() => void) | undefined} */
export function bindRef(el, fn) {
  const cleanup = untracked(() => fn(el));
  return typeof cleanup === 'function' ? /** @type {() => void} */ (cleanup) : undefined;
}

/** @param {unknown} v @param {HoleKind} kind */
export const isLive = (v, kind) => isSignal(v) || (kind !== 'prop' && typeof v === 'function');
/** @param {any} v */
export const read = (v) => (isSignal(v) ? v.value : typeof v === 'function' ? v() : v);

/** The nodes between two comments. Only they ever change; a text that stays a text keeps its node. */
export class Region {
  /**
   * @param {Comment} start @param {Comment} end
   * @param {(value: unknown, region: Region) => void} hook What to do with a value that is not text, a Node or nothing.
   *   It empties the region itself (or updates what it holds) and puts what it builds before region.end.
   */
  constructor(start, end, hook) {
    this.start = start; this.end = end; this.hook = hook;
    /** @type {Text | null} */ this.text = null;
  }
  /** @param {unknown} value */
  set(value) {
    if (value == null || typeof value === 'boolean') return this.clear();
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
      const text = String(value);
      if (this.text) { if (this.text.data !== text) this.text.data = text; return; }
      this.clear();
      this.end.before((this.text = document.createTextNode(text)));
      return;
    }
    if (value instanceof Node) { this.clear(); this.end.before(value); return; }
    this.hook(value, this);
  }
  /** Empties the region. A subclass that holds more than nodes overrides it and calls this last. */
  clear() {
    this.text = null;
    while (this.start.nextSibling && this.start.nextSibling !== this.end) this.start.nextSibling.remove();
  }
}

/**
 * Puts nodes, in order, before a node of the same parent.
 * @param {ParentNode} parent @param {Node[]} nodes @param {Node | null} before
 */
export function placeKeyed(parent, nodes, before) {
  const p = /** @type {any} */ (parent);
  for (const node of nodes) {
    if (node.isConnected && typeof p.moveBefore === 'function') p.moveBefore(node, before);
    else p.insertBefore(node, before);
  }
}

