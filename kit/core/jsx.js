// @ts-check
/**
 * jsx.js: JSX for blocks and pages, bound to signals. It imports signals.js and bind.js, which writes the DOM.
 * Not for kit components: a component is a light-DOM element around the author's markup and does not render.
 *
 * Surface: h, Fragment, For, mount.
 *
 *   /** @jsx h *\/ /** @jsxFrag Fragment *\/                      (or esbuild --jsx-factory=h --jsx-fragment=Fragment)
 *   const stop = mount(<ui-button disabled={busy} onClick={save}>Saved {count} times</ui-button>, host);
 *
 * JSX needs a compile step, which the kit itself does not have: a file that uses it is built by the page that owns it, and a
 * block calls h('ui-button', { disabled: busy }, 'Save') directly. A page can use the automatic runtime, jsx-runtime.js
 * (`@affine-ui/kit/jsx-runtime`, jsxImportSource '@affine-ui/kit'), in place of the factory pragmas.
 *
 * h() returns a description, and mount() builds it once, top down. Nothing is rendered twice and nothing is diffed.
 * A hole is live when it holds a signal or a function: {count}, {() => count.value * 2}, disabled={busy}.
 * {count.value} is read once, when the description is made, and never again.
 *
 *   child            a string, number, Node, description, array or any other iterable (not a string), or nothing
 *                                      (null, undefined, true, false)
 *   attribute        name={x}          null, undefined or false removes it; true writes it empty.
 *                                      aria-* is the exception: true and false are written as text
 *   property         prop:name={x}     sets el.name (a kit control's value is a property). A function is the value,
 *                                      not a live hole: only a signal is live here
 *   boolean          bool:name={x}     the attribute is present when x is truthy (html's ?name)
 *   event            onClick={fn}      listens for "click"; on:my-event={fn} keeps the name as written.
 *                                      [fn, options] passes listener options; an object with handleEvent works too
 *   element          ref={fn}          fn(el), once; a function it returns runs when the node is removed
 *   component        <Row item={x} />  Row({ item, children }) is called once and returns anything a child can be
 *
 * <svg> puts everything below it in the SVG namespace and <foreignObject> puts its children back in HTML.
 * Attribute names are written as given, so viewBox keeps its case; write class, not className.
 *
 *   <For each={items} key={(item) => item.id}>{(item, index) => <li>{index}: {item.title}</li>}</For>
 *
 * For keeps one row per key: a reorder moves the rows that stay, builds only new ones and removes only the ones
 * that left. index is a signal. Keys must be unique. A row whose key stays keeps the item it was built with.
 * Rows are moved with moveBefore() where the browser has it: focus and other state in a moved row survive, and a
 * custom element that defines connectedMoveCallback() is not disconnected (UIElement does, so every kit control).
 * One that does not is disconnected and connected again by the browser, as all are where moveBefore() is missing.
 *
 * In a UIElement, build in the element's own scope, so that it stops when the element leaves:
 *
 *   connected() { this.use((el) => mount(view, el)); }
 *
 * (a scope made inside another is not owned by it, so a bare mount() in connected() would not stop on disconnect).
 *
 * mount(jsx, host) appends what it builds after the children host already has and returns a function that stops
 * every effect, removes every listener and removes the nodes it made, and no others. In an element:
 *
 *   connectedCallback() { this.stop = mount(this.render(), this); }
 *   disconnectedCallback() { this.stop?.(); }
 *
 * The first build is finished when mount() returns. A later change is written when the effect runs:
 * `await settled()` (signals.js) resolves once it has.
 */
import { signal, effect, scope, untracked } from './signals.js';
import { setAttribute, setBoolean, setProperty, listen, bindRef, isLive, read, Region, placeKeyed } from './bind.js';

/**
 * @typedef {{ _jsx: true, tag: string | symbol | Function, props: Record<string, any>, children: unknown[] }} Description
 * @typedef {string | null} Namespace  The namespace elements are created in; null is HTML.
 */

const SVG = 'http://www.w3.org/2000/svg';

/** signals.js has no onCleanup: an effect that reads nothing and returns fn runs fn when its scope is disposed. @param {() => void} fn */
const onDispose = (fn) => { effect(() => fn); };
/** @param {Node} start @param {Node} end */
const clear = (start, end) => { while (start.nextSibling && start.nextSibling !== end) start.nextSibling.remove(); };
const markers = () => {
  const start = document.createComment(''), end = document.createComment(''), fragment = document.createDocumentFragment();
  fragment.append(start, end);
  return { start, end, fragment };
};

export const Fragment = Symbol('Fragment');

/**
 * The JSX factory. Returns a description; mount() builds it.
 * @param {string | symbol | Function} tag @param {Record<string, any> | null} [props] @param {...unknown} children
 * @returns {Description}
 */
export const h = (tag, props, ...children) => ({ _jsx: true, tag, props: props ?? {}, children });

/** @param {any} v @param {Namespace} ns @returns {Node} */
function build(v, ns) {
  if (v == null || typeof v === 'boolean') return document.createDocumentFragment();
  if (v instanceof Node) return v;
  if (isLive(v, 'text')) return region(v, ns);
  if (typeof v === 'object' && v._jsx !== true && Symbol.iterator in v) { const f = document.createDocumentFragment(); for (const c of v) f.append(build(c, ns)); return f; }
  if (v._jsx !== true) return document.createTextNode(String(v));
  const { tag, props, children } = /** @type {Description} */ (v);
  if (tag === Fragment) return build(children, ns);
  if (typeof tag === 'function') return build(tag({ ...props, children }, ns), ns);
  if (tag === 'svg') ns = SVG;
  const el = ns ? document.createElementNS(ns, String(tag)) : document.createElement(String(tag));
  for (const name in props) bind(el, name, props[name]);
  el.append(build(children, tag === 'foreignObject' ? null : ns));
  return el;
}

/** @param {Element} el @param {string} name @param {any} value */
function bind(el, name, value) {
  if (name === 'ref') { const cleanup = bindRef(el, value); if (cleanup) onDispose(cleanup); return; }
  if (name.startsWith('on:')) { onDispose(listen(el, name.slice(3), value)); return; }
  if (/^on[A-Z]/.test(name)) { onDispose(listen(el, name.slice(2).toLowerCase(), value)); return; }
  const [kind, bare] = name.startsWith('prop:') ? ['prop', name.slice(5)] : name.startsWith('bool:') ? ['bool', name.slice(5)] : ['attr', name];
  /** @type {(v: unknown) => void} */
  const write = kind === 'prop' ? (v) => setProperty(el, bare, v) : kind === 'bool' ? (v) => setBoolean(el, bare, v) : (v) => setAttribute(el, bare, v);
  if (isLive(value, /** @type {'prop' | 'bool' | 'attr'} */ (kind))) effect(() => { write(read(value)); }); else write(value);
}

/** A live hole. Only what sits between its two markers ever changes, and a text that stays a text keeps its node. @param {any} source @param {Namespace} ns */
function region(source, ns) {
  const { start, end, fragment } = markers();
  /** @type {import('./signals.js').Scope | null} */
  let inner = null;
  const disposeInner = () => { inner?.dispose(); inner = null; };
  const hole = new Region(start, end, (v, r) => {
    // What a value builds is owned by this hole, not by the effect that happens to be running, and must not subscribe it.
    r.clear(); disposeInner();
    const own = inner = scope('jsx hole');
    end.before(own.run(() => untracked(() => build(v, ns))));
  });
  const clearAll = hole.clear.bind(hole);
  hole.clear = () => { disposeInner(); clearAll(); };
  effect(() => { hole.set(read(source)); });
  onDispose(disposeInner);
  return fragment;
}

/**
 * A keyed list. See the header.
 * @template T
 * @param {{ each: any, key?: (item: T, index: number) => unknown, children: [(item: T, index: import('./signals.js').Signal<number>) => unknown] }} props
 * @param {Namespace} [ns]
 */
export function For({ each, key = (item) => item, children: [row] }, ns = null) {
  const { start, fragment } = markers();
  /** @type {Map<unknown, { own: import('./signals.js').Scope, index: import('./signals.js').Signal<number>, nodes: Node[] }>} */
  let rows = new Map();
  effect(() => {
    /** @type {T[]} */
    const items = read(each);
    const next = new Map();
    // Rows are built and moved untracked: a signal a row reads belongs to that row's own effects, not to the list.
    untracked(() => {
      /** @type {Node} */
      let at = start;
      items.forEach((item, i) => {
        const k = key(item, i);
        let r = rows.get(k);
        if (r) { rows.delete(k); r.index.value = i; }
        else {
          const own = scope('jsx row'), index = signal(i);
          const node = own.run(() => build(row(item, index), ns));
          r = { own, index, nodes: node.nodeType === 11 ? [...node.childNodes] : [node] };
        }
        next.set(k, r);
        for (const n of r.nodes) { if (at.nextSibling !== n) placeKeyed(/** @type {ParentNode} */ (at.parentNode), [n], at.nextSibling); at = n; }
      });
    });
    for (const r of rows.values()) { r.own.dispose(); for (const n of r.nodes) /** @type {ChildNode} */ (n).remove(); }
    rows = next;
  });
  onDispose(() => { for (const r of rows.values()) r.own.dispose(); });
  return fragment;
}

/**
 * Builds jsx in a scope of its own and appends it to host, after what host already holds.
 * @param {unknown} jsx @param {Element | DocumentFragment} host
 * @returns {() => void} Stops every effect and listener it started and removes the nodes it made.
 */
export function mount(jsx, host) {
  const own = scope('jsx mount'), { start, end, fragment } = markers();
  end.before(own.run(() => untracked(() => build(jsx, /** @type {Element} */ (host).namespaceURI === SVG ? SVG : null))));
  host.append(fragment);
  return () => { own.dispose(); clear(start, end); start.remove(); end.remove(); };
}
