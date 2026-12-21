// @ts-check
/**
 * document.js: the compose document (the design compose edits; in compose/ "the document"), and the pure helpers that read it. It imports nothing.
 *
 *   empty(name) → Doc                 a document with no screen
 *   digest(doc) → string              16 hex digits over the canonical JSON (keys sorted): equal documents, equal digests
 *   Refusal                           the one error a refused step throws: { code, message, teach? } (teach: a corrected line)
 *   screenOf(doc, id) / owner(doc, id) / subtree(doc, id) / nextSibling(doc, id) / holds(doc, id)
 *   getPath(data, path) / setPath(data, path, value)     dotted paths into plain data; setPath copies, never writes its input, and takes no item out of a list (a list is set whole)
 *
 * A document is plain data, never mutated: every op (ops.js) returns a new one that shares what it did not change.
 * One id space: a screen, a node and a flow each have an id no other thing has, so `@checkout` names one thing.
 * A node is an element `{ id, parent, tag, attrs, children, bind? }` or a text `{ id, parent, text }`; `parent` is a node's id or its screen's.
 * `attrs` maps a name to a string, or to `true` for a bare attribute. A part is an element whose attrs hold `data-part`, a pattern a native
 * element with its class: the tree is the markup, with ids, and the kit's manifests say what is legal in it (gate.js).
 */

/**
 * @typedef {{ text?: string, attrs?: Record<string, string>, each?: string }} Bind   paths into the data; `each` repeats the node per item, read below it as `$item`
 * @typedef {{ id: string, parent: string, tag: string, attrs: Record<string, string | true>, children: string[], bind?: Bind }} ElementNode   an element: its tag, its attributes (`true` a bare one) and its children's ids, in order
 * @typedef {{ id: string, parent: string, text: string }} TextNode   a run of text inside an element
 * @typedef {ElementNode | TextNode} Node   what `nodes` holds, by id; `parent` is an element's id or its screen's
 * @typedef {{ attrs?: Record<string, string | true | null>, text?: string, hidden?: boolean }} Patch   what a screen state changes on one node
 * @typedef {{ patches: Record<string, Patch>, data: Record<string, unknown> }} State   one state of a screen (error, empty, loading): a patch per node it changes, and data of its own
 * @typedef {{ id: string, name: string, children: string[], states: Record<string, State> }} Screen   a screen: its name, its top nodes' ids in order and its states by name
 * @typedef {{ id: string, from: string, on: string, to: string, state?: string }} Flow   `from` a node, `on` its event, `to` a screen, in `state`
 * @typedef {{ id: string, tokens: Record<string, string> }} Theme   a theme of tokens/themes and the constants changed over it
 * @typedef {{ format: 1, name: string, theme: Theme, data: Record<string, unknown>, screens: Screen[], nodes: Record<string, Node>, flows: Record<string, Flow> }} Doc   the document: plain data, never changed in place; a screen, a node and a flow share one id space
 * @typedef {{ id: string, tag: string, attrs?: Record<string, string | true>, children?: Tree[], bind?: Bind } | { id: string, text: string }} Tree   a node with what is inside it, as `insert` and the insertTree step take it
 */

export const FORMAT = 1;

/** A refused step: nothing was changed. `teach` is a line that would have worked, where one can be said. */
export class Refusal extends Error {
  /** @param {string} code @param {string} message @param {string} [teach] */
  constructor(code, message, teach) { super(message); this.name = 'Refusal'; this.code = code; this.teach = teach; }
}
/** @param {string} code @param {string} message @param {string} [teach] @returns {never} */
export const refuse = (code, message, teach) => { throw new Refusal(code, message, teach); };

/** @param {string} [name] @returns {Doc} */
export const empty = (name = 'Untitled') => ({ format: FORMAT, name, theme: { id: 'affine', tokens: {} }, data: {}, screens: [], nodes: {}, flows: {} });

/** @param {unknown} v @returns {string} */
export const canonical = (v) => (v === null || typeof v !== 'object' ? JSON.stringify(v) ?? 'null'
  : Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
    : `{${Object.keys(v).filter((k) => /** @type {any} */ (v)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(/** @type {any} */ (v)[k])}`).join(',')}}`);

/** Two 32-bit FNV-1a passes with different offsets, as 16 hex digits: enough to tell two documents apart, and the same in Node and a browser. @param {string} s */
export function hash(s) {
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 15); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
/** @param {Doc} doc */
export const digest = (doc) => hash(canonical(doc));

/** @param {Doc} doc @param {string} id */
export const screenOf = (doc, id) => doc.screens.find((s) => s.id === id);
/** What an id names: 'screen', 'node', 'flow' or null. @param {Doc} doc @param {string} id */
export const holds = (doc, id) => (screenOf(doc, id) ? 'screen' : Object.hasOwn(doc.nodes, id) ? 'node' : Object.hasOwn(doc.flows, id) ? 'flow' : null);
/** The screen a node sits in. @param {Doc} doc @param {string} id @returns {Screen | undefined} */
export function owner(doc, id) {
  for (let at = id, n = 0; n < 100000; n++) { const s = screenOf(doc, at); if (s) return s; const node = doc.nodes[at]; if (!node) return undefined; at = node.parent; }
  return undefined;
}
/** The children list an id holds: a screen's or an element's; null for a text or an unknown id. @param {Doc} doc @param {string} id @returns {string[] | null} */
export const childrenOf = (doc, id) => { const s = screenOf(doc, id); if (s) return s.children; const n = doc.nodes[id]; return n && 'children' in n ? n.children : null; };
/** A node's id and every id below it, in document order. @param {Doc} doc @param {string} id @returns {string[]} */
export function subtree(doc, id) {
  const out = [id], n = doc.nodes[id];
  if (n && 'children' in n) for (const c of n.children) out.push(...subtree(doc, c));
  return out;
}
/** The sibling after a node, or null at the end. @param {Doc} doc @param {string} id */
export const nextSibling = (doc, id) => { const list = childrenOf(doc, doc.nodes[id].parent) ?? []; return list[list.indexOf(id) + 1] ?? null; };
/** A node and what is below it as a tree, ids kept. @param {Doc} doc @param {string} id @returns {Tree} */
export function treeOf(doc, id) {
  const n = doc.nodes[id];
  if ('text' in n) return { id, text: n.text };
  return { id, tag: n.tag, ...(Object.keys(n.attrs).length ? { attrs: { ...n.attrs } } : {}), ...(n.bind ? { bind: n.bind } : {}), ...(n.children.length ? { children: n.children.map((c) => treeOf(doc, c)) } : {}) };
}

const SEGMENT = /^(?:\$?[A-Za-z_][\w-]*|\d+)$/;
/** A dotted path as its segments, or a Refusal: `user.name`, `orders.0.total`, `$item.label`. @param {string} path */
export function segments(path) {
  const parts = typeof path === 'string' ? path.split('.') : [];
  if (!parts.length || parts.some((p) => !SEGMENT.test(p) || p === '__proto__' || p === 'constructor' || p === 'prototype')) refuse('path', `${JSON.stringify(path)} is not a data path: write names joined by dots, such as user.name or orders.0.total`);
  return parts;
}
/** @param {unknown} data @param {string} path @returns {unknown} undefined when the path leads nowhere */
export function getPath(data, path) {
  let at = /** @type {any} */ (data);
  for (const p of segments(path)) { if (at === null || typeof at !== 'object' || !Object.hasOwn(at, p)) return undefined; at = at[p]; }
  return at;
}
/** A copy of `data` with `value` at `path` (undefined removes it); a missing step on the way becomes an object. @param {any} data @param {string} path @param {unknown} value */
export function setPath(data, path, value) {
  const parts = segments(path);
  /** @param {any} at @param {number} i @returns {any} */
  const go = (at, i) => {
    const base = at !== null && typeof at === 'object' ? at : {}, key = parts[i];
    if (Array.isArray(base)) {
      const copy = base.slice(), n = Number(key);
      if (!/^\d+$/.test(key) || n > copy.length) refuse('path', `${path}: ${key} is no place in a list of ${copy.length}`);
      if (i === parts.length - 1) { if (value === undefined) refuse('path', `${path}: an item is not taken out of a list by its place; set the list whole`); copy[n] = value; } else copy[n] = go(copy[n], i + 1);
      return copy;
    }
    const copy = { ...base };
    if (i === parts.length - 1) { if (value === undefined) delete copy[key]; else copy[key] = value; } else copy[key] = go(copy[key], i + 1);
    return copy;
  };
  return go(data, 0);
}
