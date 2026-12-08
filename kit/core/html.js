// @ts-check
/**
 * html.js: templates as tagged literals, bound to signals. It imports signals.js and bind.js, which writes the DOM.
 *
 *   html`<button class="b ${cls}" ?disabled=${off} .value=${v} @click=${fn} ${ref}>${label}</button>`
 *
 * A hole is one of five kinds, chosen by where it sits:
 *   text or child    ${x}            a string, number, Node, template, array, or nothing (null, undefined, false)
 *   attribute        name=${x}       null, undefined or false removes it; true writes it empty. aria-* is the exception:
 *                                    true and false are written as text
 *   boolean          ?name=${x}      present when truthy
 *   property         .name=${x}      sets el.name
 *   event            @name=${fn}     a function, a { handleEvent } object or [either, options]; the handler can change
 *                                    between renders (the options are read once)
 *   element          <div ${fn}>     fn(el) once; what it returns runs when the template is removed
 *
 * Any hole except an event or an element may hold a signal, and a text, attribute or boolean hole may also
 * hold a function. Such a hole is live: it alone updates when the signal changes, and nothing is rendered again.
 * A template is parsed once per call site and cloned after that. Text holes are written as text, never as HTML.
 */
import { effect, scope, untracked } from './signals.js';
import { setAttribute, setBoolean, setProperty, listen, bindRef, isLive, read, Region, placeKeyed } from './bind.js';

const MARK = `ui-${Math.random().toString(36).slice(2, 8)}-`;
const MARK_RE = new RegExp(`${MARK}(\\d+)-`, 'g');
const ATTR_RE = /([.?@]?[^\s"'<>=/]+)\s*=\s*(?:"[^"]*|'[^']*|[^\s"'<>]*)$/;

/**
 * @typedef {{ strings: TemplateStringsArray, values: unknown[], _t: true }} TemplateResult
 * @typedef {{ index: number, kind: 'child', hole: number } | { index: number, kind: 'element', hole: number }
 *   | { index: number, kind: 'attr' | 'bool' | 'prop' | 'event', name: string, strings: string[], holes: number[] }} Binding
 * @typedef {{ el: HTMLTemplateElement, bindings: Binding[] }} Compiled
 */

/** @param {TemplateStringsArray} strings @param {...unknown} values @returns {TemplateResult} */
export const html = (strings, ...values) => ({ strings, values, _t: true });

/** @param {unknown} v @returns {v is TemplateResult} */
const isTemplate = (v) => typeof v === 'object' && v !== null && /** @type {any} */ (v)._t === true;

/**
 * A keyed list: each item keeps its DOM when the list is reordered.
 * @template T
 * @param {Iterable<T>} items @param {(item: T, index: number) => unknown} key @param {(item: T, index: number) => unknown} template
 */
export const repeat = (items, key, template) => ({ _r: true, items: [...items], key, template });

/** The first truthy case wins: when(cond, () => a, () => b). @param {unknown} cond @param {() => unknown} then @param {() => unknown} [otherwise] */
export const when = (cond, then, otherwise) => (cond ? then() : otherwise ? otherwise() : null);

/** Space-separated class names from an object of flags. @param {Record<string, unknown>} flags */
export const classes = (flags) => Object.keys(flags).filter((k) => flags[k]).join(' ');

/** @type {WeakMap<TemplateStringsArray, Compiled>} */
const cache = new WeakMap();

/** True if the text so far ends inside a tag (after "<name", before ">"). @param {string} text @param {boolean} inTag */
function scanTag(text, inTag) {
  let quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!inTag) {
      if (c === '<' && /[a-zA-Z]/.test(text[i + 1] ?? '')) { inTag = true; quote = ''; }
      else if (text.startsWith('<!--', i)) { const end = text.indexOf('-->', i + 4); if (end < 0) return false; i = end + 2; }
    } else if (quote) { if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '>') inTag = false;
  }
  return inTag;
}

/** @param {TemplateStringsArray} strings @returns {Compiled} */
function compile(strings) {
  let source = '';
  let inTag = false;
  let tagText = '';
  for (let i = 0; i < strings.length; i++) {
    const s = strings[i];
    const wasIn = inTag;
    inTag = scanTag(s, inTag);
    tagText = inTag ? (wasIn && !s.includes('<') ? tagText + s : s.slice(s.lastIndexOf('<'))) : '';
    source += s;
    if (i === strings.length - 1) break;
    if (!inTag) source += `<!--${MARK}${i}-->`;
    else if (ATTR_RE.test(tagText)) { source += `${MARK}${i}-`; tagText += 'x'; }
    else { source += ` ${MARK}${i}-="" `; tagText += ' '; }
  }
  const el = document.createElement('template');
  el.innerHTML = source;
  /** @type {Binding[]} */
  const bindings = [];
  const walker = document.createTreeWalker(el.content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT);
  let index = -1;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    index++;
    if (node.nodeType === Node.COMMENT_NODE) {
      const data = /** @type {Comment} */ (node).data;
      if (data.startsWith(MARK)) { bindings.push({ index, kind: 'child', hole: parseInt(data.slice(MARK.length), 10) }); /** @type {Comment} */ (node).data = ''; }
      continue;
    }
    const element = /** @type {Element} */ (node);
    for (const attribute of [...element.attributes]) {
      if (attribute.name.startsWith(MARK)) {
        bindings.push({ index, kind: 'element', hole: parseInt(attribute.name.slice(MARK.length), 10) });
        element.removeAttribute(attribute.name);
        continue;
      }
      if (!attribute.value.includes(MARK)) continue;
      /** @type {number[]} */
      const holes = [];
      const parts = attribute.value.split(MARK_RE).filter((part, i) => (i % 2 ? (holes.push(+part), false) : true));
      const prefix = attribute.name[0];
      const kind = prefix === '.' ? 'prop' : prefix === '?' ? 'bool' : prefix === '@' ? 'event' : 'attr';
      // The HTML parser lowercases attribute names, so a property name is recovered from the source text.
      let name = kind === 'attr' ? attribute.name : attribute.name.slice(1);
      if (kind === 'prop') {
        const m = new RegExp(`\\.(${name})\\s*=\\s*["']?$`, 'i').exec(strings[holes[0]]);
        if (m) name = m[1];
      }
      bindings.push({ index, kind, name, strings: parts, holes });
      element.removeAttribute(attribute.name);
    }
  }
  return { el, bindings };
}

/** A hole in an element: an attribute, a property, an event or a boolean. */
class AttributePart {
  /** @param {Element} el @param {Extract<Binding, { name: string }>} b @param {import('./signals.js').Scope} owner */
  constructor(el, b, owner) {
    this.el = el; this.b = b; this.owner = owner;
    /** @type {unknown[] | null} */ this.raw = null;
    /** @type {(() => void) | null} */ this.stop = null;
    /** @type {(() => void) | null} */ this.unlisten = null;
    /** @type {unknown} */ this.handler = null;
  }
  /** @param {unknown[]} all */
  set(all) {
    const values = this.b.holes.map((h) => all[h]);
    if (this.raw && values.every((v, i) => Object.is(v, /** @type {unknown[]} */ (this.raw)[i]))) return;
    this.raw = values;
    this.stop?.(); this.stop = null;
    const kind = this.b.kind;
    if (kind === 'event') {
      const v = values[0], pair = Array.isArray(v);
      // One listener for the element's life: a later render swaps the handler, not the listener (its options are the first's).
      this.unlisten ??= listen(this.el, this.b.name, [(/** @type {Event} */ event) => {
        const h = /** @type {any} */ (this.handler);
        if (typeof h === 'function') h.call(this.el, event); else h?.handleEvent?.(event);
      }, pair ? v[1] : undefined]);
      this.handler = pair ? v[0] : v;
      return;
    }
    if (values.some((v) => isLive(v, kind))) this.stop = this.owner.run(() => effect(() => this.commit(values.map(read))));
    else this.commit(values);
  }
  /** @param {unknown[]} values */
  commit(values) {
    const { el, b } = this;
    const whole = b.strings.length === 2 && b.strings[0] === '' && b.strings[1] === '';
    const value = whole ? values[0] : b.strings.reduce((out, s, i) => out + s + (i < values.length ? values[i] ?? '' : ''), '');
    if (b.kind === 'prop') setProperty(el, b.name, value);
    else if (b.kind === 'bool') setBoolean(el, b.name, value);
    else setAttribute(el, b.name, value);
  }
  dispose() { this.stop?.(); this.unlisten?.(); this.unlisten = null; }
}

/** A hole between nodes. It owns everything between its two marker comments. */
class ChildPart extends Region {
  /** @param {Comment} start @param {Comment} end */
  constructor(start, end) {
    super(start, end, (value) => this.other(value));
    /** @type {unknown} */ this.raw = ChildPart;
    /** @type {(() => void) | null} */ this.stop = null;
    /** @type {Instance | null} */ this.instance = null;
    /** @type {ChildPart[] | null} */ this.items = null;
    /** @type {Map<unknown, ChildPart> | null} */ this.keyed = null;
  }
  /** @param {unknown} value @param {import('./signals.js').Scope} owner */
  setValue(value, owner) {
    if (Object.is(value, this.raw) && !isTemplate(value)) return;
    if (isLive(value, 'child')) {
      this.stop?.();
      this.raw = value;
      this.stop = owner.run(() => effect(() => { const v = read(value); untracked(() => this.set(v)); }));
      return;
    }
    this.stop?.(); this.stop = null;
    this.raw = value;
    this.set(value);
  }
  /** What Region does not: a template, a keyed list, a list, and any other object as text. @param {unknown} value */
  other(value) {
    if (isTemplate(value)) {
      if (this.instance?.compiled === compiledOf(value.strings)) return this.instance.update(value.values);
      this.clear();
      this.instance = new Instance(value);
      this.end.before(this.instance.fragment);
      return;
    }
    if (/** @type {any} */ (value)._r) return this.commitKeyed(/** @type {any} */ (value));
    if (typeof value === 'object' && Symbol.iterator in /** @type {object} */ (value)) return this.commitList([.../** @type {Iterable<unknown>} */ (value)]);
    this.set(String(value));
  }
  /** @param {unknown[]} values */
  commitList(values) {
    if (!this.items) { this.clear(); this.items = []; }
    const owner = listScope(this);
    while (this.items.length > values.length) /** @type {ChildPart} */ (this.items.pop()).remove();
    values.forEach((v, i) => {
      const items = /** @type {ChildPart[]} */ (this.items);
      if (!items[i]) items[i] = slot(this.end);
      items[i].setValue(v, owner);
    });
  }
  /** @param {{ items: unknown[], key: (item: unknown, i: number) => unknown, template: (item: unknown, i: number) => unknown }} list */
  commitKeyed(list) {
    if (!this.keyed) { this.clear(); this.keyed = new Map(); }
    const owner = listScope(this);
    const before = this.keyed;
    /** @type {Map<unknown, ChildPart>} */
    const next = new Map();
    /** @type {ChildNode} */
    let cursor = this.start;
    list.items.forEach((item, i) => {
      const key = list.key(item, i);
      let part = before.get(key);
      if (part && !next.has(key)) before.delete(key);
      else part = slot(this.end);
      if (cursor.nextSibling !== part.start) part.move(/** @type {ChildNode} */ (cursor.nextSibling));
      part.setValue(list.template(item, i), owner);
      next.set(key, part);
      cursor = part.end;
    });
    for (const part of before.values()) part.remove();
    this.keyed = next;
  }
  /** Moves this part, markers included, before a node. @param {ChildNode} ref */
  move(ref) {
    /** @type {Node[]} */
    const nodes = [];
    for (let n = /** @type {Node} */ (this.start); ; n = /** @type {Node} */ (n.nextSibling)) { nodes.push(n); if (n === this.end) break; }
    placeKeyed(/** @type {ParentNode} */ (this.end.parentNode), nodes, ref);
  }
  clear() {
    this.instance?.dispose(); this.instance = null;
    this.items?.forEach((p) => p.dispose()); this.items = null;
    this.keyed?.forEach((p) => p.dispose()); this.keyed = null;
    this.listOwner?.dispose(); this.listOwner = null;
    super.clear();
  }
  dispose() { this.stop?.(); this.stop = null; this.clear(); }
  remove() { this.dispose(); this.start.remove(); this.end.remove(); }
}
/** @type {import('./signals.js').Scope | null} */
ChildPart.prototype.listOwner = null;

/** The scope that owns the live holes of a list's items. @param {ChildPart} part */
const listScope = (part) => (part.listOwner ??= scope('list'));

/** A new empty part just before a node. @param {ChildNode} before */
function slot(before) {
  const start = document.createComment(''), end = document.createComment('');
  before.before(start, end);
  return new ChildPart(start, end);
}

/** @param {TemplateStringsArray} strings */
function compiledOf(strings) {
  let c = cache.get(strings);
  if (!c) cache.set(strings, (c = compile(strings)));
  return c;
}

/** One rendered copy of a template. */
class Instance {
  /** @param {TemplateResult} result */
  constructor(result) {
    this.compiled = compiledOf(result.strings);
    this.scope = scope('template');
    this.fragment = /** @type {DocumentFragment} */ (this.compiled.el.content.cloneNode(true));
    /** @type {(AttributePart | ChildPart | Element)[]} One per binding, in binding order. */
    this.parts = [];
    /** @type {(() => void)[]} */
    this.cleanups = [];
    const walker = document.createTreeWalker(this.fragment, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT);
    /** @type {Node[]} */
    const nodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
    for (const b of this.compiled.bindings) {
      const node = nodes[b.index];
      if (b.kind === 'child') {
        const end = document.createComment('');
        /** @type {Comment} */ (node).after(end);
        this.parts.push(new ChildPart(/** @type {Comment} */ (node), end));
      } else if (b.kind === 'element') this.parts.push(/** @type {Element} */ (node));
      else this.parts.push(new AttributePart(/** @type {Element} */ (node), b, this.scope));
    }
    this.first = true;
    this.update(result.values);
  }
  /** @param {unknown[]} values */
  update(values) {
    this.compiled.bindings.forEach((b, i) => {
      const part = this.parts[i];
      if (part instanceof ChildPart) part.setValue(values[/** @type {{ hole: number }} */ (b).hole], this.scope);
      else if (part instanceof AttributePart) part.set(values);
      else if (this.first && b.kind === 'element' && typeof values[b.hole] === 'function') {
        const cleanup = bindRef(/** @type {Element} */ (part), /** @type {any} */ (values[b.hole]));
        if (cleanup) this.cleanups.push(cleanup);
      }
    });
    this.first = false;
  }
  dispose() {
    for (const part of this.parts) if ('dispose' in part) part.dispose();
    for (const fn of this.cleanups.splice(0)) fn();
    this.scope.dispose();
  }
}

/** @type {WeakMap<Node, { part: ChildPart, owner: import('./signals.js').Scope }>} */
const roots = new WeakMap();

/**
 * Renders a value into a container, updating what a previous render put there.
 * @param {unknown} value A template, or anything a text hole accepts.
 * @param {Element | DocumentFragment} container
 * @returns {() => void} Removes what was rendered and stops its live holes.
 */
export function render(value, container) {
  let root = roots.get(container);
  // Markers that something else removed (innerHTML, replaceChildren) cannot be written to: start again.
  if (root && root.part.start.parentNode !== container) { root.part.dispose(); root.owner.dispose(); root = undefined; }
  if (!root) {
    const start = document.createComment(''), end = document.createComment('');
    container.append(start, end);
    root = { part: new ChildPart(start, end), owner: scope('render') };
    roots.set(container, root);
  }
  const { part, owner } = root;
  part.setValue(value, owner);
  return () => { part.remove(); owner.dispose(); roots.delete(container); };
}
