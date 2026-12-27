// @ts-check
/**
 * element.js: UIElement, the base every component grows from. It imports signals.js, html.js, context.js, change.js and locale.js.
 *
 * A component is a light-DOM custom element: the element itself is the control, and its children are the
 * author's. There is no shadow root and no stylesheet in script: a component's CSS is the file beside it.
 *
 *   class Counter extends UIElement {
 *     static props = { count: { type: Number, default: 0 } };       // property + attribute, backed by a signal
 *     static parts = { total: { tag: 'output', at: 'end' } };        // a child it creates when the author wrote none
 *     connected() {
 *       this.listen(this, 'click', () => this.count++);
 *       this.effect(() => { this.ensurePart('total').textContent = this.count; });   // a binding: one effect, one write
 *     }
 *   }
 *   define('ui-counter', Counter);
 *
 * Parts: a child marked data-part="name". The author may write it; ensurePart(name) returns theirs, or creates
 * the one declared in `static parts` at the start or the end of the element, marked data-created. A part declared `in` another
 * part (`{ in: 'head' }`) is looked for and created among that part's children, the container ensured first. A component never
 * moves, wraps or removes a child the author wrote.
 * render() is optional, for an element whose content is all its own: it writes after any children already there.
 *
 * Lifecycle, in order:
 *   connected()                 each time the element enters a document. Start effects, listeners, providers here.
 *   render()                    returns a template. Runs once now, then again whenever a signal it read changes.
 *   rendered(first)             after each render() has been written to the DOM.
 *   changed(name, value, old)   synchronously, whenever a prop changes from its property or its attribute.
 *   disconnected()              after the element left the document and everything below was stopped.
 * Everything started through this.effect(), this.listen(), this.observe(), this.use(), this.provide() or this.consume() stops by itself
 * on disconnect. Nothing needs to be undone by hand. A cleanup that throws is reported, and teardown goes on: every other
 * effect stops, the listeners and behaviours go, the render is undone unless one of its own cleanups throws, and disconnected() runs.
 *
 * this.observe(target, init, fn?, { count?, shared? }) → Signal<number>: a MutationObserver owned by the connection, the signal counting its deliveries
 * (full contract on the method). A component never makes a MutationObserver of its own.
 *
 * `await el.settled` resolves, to undefined, once the effects, the observers' deliveries and the holds the element
 * knows of (hold(promise), for a component) are done; see the getter. It never waits for the network.
 *
 * The change path (core/change.js has the event's name, the reasons and the sources). A control changes its value
 * only through it, never by firing input or change itself:
 *   proposeChange(key, value, { reason, event?, announce = 'commit', input?, cancelable = true, write? }) → boolean
 *     1. Nothing happens, and it returns false, when `value` equals what this[key] reads: a declared prop's value is
 *        coerced to its type first. Where the class overrides the accessor (ui-slider, ui-select), the caller passes the
 *        value the property will read, snapped or resolved: proposeChange does not normalise it, and compares it as given.
 *     2. Fires `beforechange` on the element: a CustomEvent, bubbling and composed, cancelable unless `cancelable` is false.
 *        Its detail is frozen: { key, value, previous, reason, source, event }, with source = resolveSource(reason, event).
 *        During the dispatch this[key] still reads `previous`. preventDefault() refuses: it returns false, and nothing
 *        is written or fired. With `cancelable: false` (a composition step, a drag's restore) it cannot be refused.
 *     3. Writes: write(value) if given, else this[key] = value.
 *     4. Announces: 'commit' fires input then change, 'input' fires input, 'none' fires nothing. input is
 *        new InputEvent('input', { bubbles: true, composed: true, ...input }) when `input` (an InputEventInit) is given,
 *        else new Event('input', { bubbles: true }); change is new Event('change', { bubbles: true }).
 *     Re-entry: a beforechange listener that proposes a value for the same key, and has it written, supersedes this call.
 *     The listener's value is written and announced once, with its own previous (listeners of this beforechange that
 *     run after it read that value); this call then writes and fires nothing
 *     more, and returns true only if that value is the one it proposed. So a listener that proposes the same value fires
 *     one input and one change, and one that proposes another value acts as if it had refused and proposed. A change
 *     proposed from an input or change listener is not re-entry: it runs in full. A chain from input listeners fires
 *     each input in turn and then each change, every change reading the last value; one from change listeners fires
 *     input and change for each value in turn.
 *     The dispatch, the write and the announcements run inside withSource(source): a change their listeners cause with no
 *     event of its own reads that source too, unless its reason is `imperative` (then `programmatic`, or `agent` in an agent scope).
 *   announce(type, input?)   type 'input', 'change' or 'commit' (both): re-announces a value already approved, with the
 *     same constructors, and no beforechange: a text's change at blur or Enter, a slider's change at release.
 *   A property write, a form reset and a restore do not go through the path and fire nothing.
 *
 * `static agent`: what an agent may see and do with the element, or null (UIElement's) for nothing. Inherited by a
 * subclass like any static field. Every entry names a member of the element, so it can move into a manifest as data.
 */
import { signal, computed, effect, scope, untracked, settled, scheduled } from './signals.js';
import { render } from './html.js';
import { provide, consume } from './context.js';
import { BEFORECHANGE, resolveSource, withSource } from './change.js';
import { LocaleContext, localeAt, langOf, phraseIn } from './locale.js';

/**
 * @typedef {object} AgentDescriptor
 * @property {string} component  Its kind, as an agent sees it: UI SDK's tag name without `ui-` (`number-input` for ui-number).
 * @property {string} [key]  The property that holds its value, the one proposeChange changes (`value`, `checked`).
 * @property {readonly string[]} [state]  Further properties an agent reads (`min`, `max`, `required`, `open`).
 * @property {readonly string[]} actions  The methods an agent may call by name (`setValue`, `toggle`); each goes through the change path.
 * @property {string} [items]  A method that returns its items, for a list control: [{ value, label, disabled? }].
 * @property {readonly string[]} [commits]  Keys reported once per interaction, at its change, not at every step (a slider's `value`).
 */

/**
 * @typedef {BooleanConstructor | StringConstructor | NumberConstructor | ObjectConstructor | ArrayConstructor} PropType
 * @typedef {{ type: PropType, default?: unknown, values?: readonly string[], attribute?: string | boolean }} PropOptions
 *   `values` makes a String prop an enum: anything else reads as the default.
 *   `attribute: false`, or a type of Object or Array, makes a prop property-only.
 * @typedef {PropType | PropOptions} PropDeclaration
 */

/** @param {string} name */
const kebab = (name) => name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** @param {PropOptions} p */
const defaultOf = (p) => ('default' in p ? p.default : p.type === Boolean ? false : p.type === Number ? 0 : p.type === String ? '' : undefined);

/** From an attribute's text to a value. @param {PropOptions} p @param {string | null} text */
const parse = (p, text) => {
  if (p.type === Boolean) return text !== null;
  if (text === null) return defaultOf(p);
  if (p.type === Number) return text.trim() === '' || Number.isNaN(+text) ? defaultOf(p) : +text;
  if (p.values) return p.values.includes(text) ? text : defaultOf(p);
  return text;
};

/** From a property write to a value of the prop's type. @param {PropOptions} p @param {unknown} value */
const coerce = (p, value) => {
  if (p.type === Object || p.type === Array) return value;
  if (p.type === Boolean) return !!value;
  return parse(p, value == null ? null : String(value));
};

/**
 * @typedef {{ tag?: string, at?: 'start' | 'end', attrs?: Record<string, string>, in?: string }} PartDefinition
 *   A child the element creates when the author wrote none: a plain element, never another component. `in`: the part it sits in.
 * @typedef {(root: HTMLElement, options?: any) => () => void} Behaviour A plain function that returns its cleanup.
 */

/**
 * Defines an element, unless the tag is already taken.
 * @param {string} tag @param {CustomElementConstructor} ctor @returns {boolean} False if the tag was taken.
 */
export const define = (tag, ctor) => {
  if (customElements.get(tag)) return false;
  customElements.define(tag, ctor);
  return true;
};

/**
 * The observers `observe(…, true)` shares: one MutationObserver per target and per init, however many elements ask for it.
 * @type {WeakMap<Node, Map<string, { observer: MutationObserver, members: Set<(records: MutationRecord[]) => void> }>>}
 */
const sharedObservers = new WeakMap();

/** @param {MutationObserverInit} init The same init, whatever the order of its filter. */
const initKey = (init) => JSON.stringify([!!init.childList, !!init.subtree, !!init.attributes, !!init.characterData, !!init.attributeOldValue, !!init.characterDataOldValue, [...(init.attributeFilter ?? [])].sort()]);

/**
 * Hands `member` the records of the one observer for this target and init, making it the first time. @param {Node} target @param {MutationObserverInit} init
 * @param {(records: MutationRecord[]) => void} member @returns {{ observer: MutationObserver, stop: () => void }}
 */
function joinObserver(target, init, member) {
  let byInit = sharedObservers.get(target);
  if (!byInit) sharedObservers.set(target, (byInit = new Map()));
  const key = initKey(init);
  let shared = byInit.get(key);
  if (!shared) {
    /** @type {Set<(records: MutationRecord[]) => void>} */
    const members = new Set();
    const observer = new MutationObserver((records) => { for (const run of [...members]) run(records); });
    observer.observe(target, init);
    byInit.set(key, (shared = { observer, members }));
  }
  const held = shared;
  held.members.add(member);
  return {
    observer: held.observer,
    stop: () => {
      held.members.delete(member);
      if (held.members.size || byInit.get(key) !== held) return;
      held.observer.disconnect();
      byInit.delete(key);
    },
  };
}

/** @type {WeakMap<Function, { props: Record<string, PropOptions>, attributes: Map<string, string> }>} */
const metas = new WeakMap();

/** Collects props down the class chain, so a subclass adds to its base and never has to repeat it. @param {any} ctor */
function metaOf(ctor) {
  let meta = metas.get(ctor);
  if (meta) return meta;
  const parent = Object.getPrototypeOf(ctor);
  const inherited = parent && parent !== HTMLElement && parent.prototype instanceof HTMLElement || parent === UIElement ? metaOf(parent) : null;
  /** @type {Record<string, PropOptions>} */
  const props = { ...(inherited?.props ?? {}) };
  if (Object.hasOwn(ctor, 'props')) {
    for (const [name, declared] of Object.entries(/** @type {Record<string, PropDeclaration>} */ (ctor.props))) {
      props[name] = typeof declared === 'function' ? { type: declared } : declared;
    }
  }
  const attributes = new Map();
  for (const [name, p] of Object.entries(props)) {
    if (p.attribute !== false && p.type !== Object && p.type !== Array) attributes.set((typeof p.attribute === 'string' && p.attribute) || kebab(name), name);
  }
  meta = { props, attributes };
  metas.set(ctor, meta);
  for (const name of Object.keys(props)) {
    if (Object.getOwnPropertyDescriptor(ctor.prototype, name)) continue;
    Object.defineProperty(ctor.prototype, name, {
      configurable: true,
      enumerable: true,
      /** @this {UIElement} */ get() { return this.prop(name).value; },
      /** @this {UIElement} @param {unknown} value */ set(value) { this._write(name, value); },
    });
  }
  return meta;
}

/** @type {WeakMap<Promise<undefined>, UIElement>} The element each pending period of `settled` belongs to. */
const periods = new WeakMap();

/** @type {WeakMap<Function, Record<string, import('./locale.js').PhraseDeclaration>>} */
const phraseTables = new WeakMap();
/** The phrases of a class and every base class, the nearest class winning. @param {typeof UIElement} ctor */
function phrasesOf(ctor) {
  let table = phraseTables.get(ctor);
  if (!table) {
    const parent = Object.getPrototypeOf(ctor);
    table = { ...(parent && parent !== HTMLElement && 'phrases' in parent ? phrasesOf(parent) : {}), ...(Object.hasOwn(ctor, 'phrases') ? ctor.phrases : {}) };
    phraseTables.set(ctor, table);
  }
  return table;
}

export class UIElement extends HTMLElement {
  /** @type {Record<string, PropDeclaration>} Merged with the props of every base class. */
  static props = {};
  /** @type {Record<string, PartDefinition>} The parts ensurePart() may create. */
  static parts = {};
  /** @type {string | null} The default ARIA role, set through ElementInternals so an author's role attribute still wins. */
  static role = null;
  /** @type {AgentDescriptor | null} What an agent may see and do; null: the element is not offered to one. */
  static agent = null;
  /** @type {Record<string, import('./locale.js').PhraseDeclaration>} The words the element says: a key and its English default, merged with every base class's (locale.js). */
  static phrases = {};

  static get observedAttributes() { return [...metaOf(this).attributes.keys()]; }

  /** @type {Record<string, import('./signals.js').Signal<any>>} */
  #signals = {};
  /** @type {Record<string, unknown>} Properties set before the element was defined. */
  #early = {};
  /** @type {import('./signals.js').Scope | null} */
  #scope = null;
  /** @type {AbortController | null} */
  #abort = null;
  /** @type {ElementInternals | null} */
  #internals = null;
  /** @type {(() => void) | null} */
  #unrender = null;
  #reflecting = false;
  /** @type {Promise<undefined> | null} The period of `settled` that is pending. */
  #period = null;
  /** @type {Set<Promise<unknown>>} Promises `settled` also waits for; cleared on disconnect. */
  #holds = new Set();
  /** @type {(() => void) | null} Ends the pending period: called on teardown. */
  #wake = null;
  /** @type {Map<string, number>} How many times the change path has written each key: a nested proposal shows as a new count. */
  #written = new Map();
  /** @type {import('./signals.js').Computed<import('./locale.js').Locale> | null} The locale, consumed on first use and owned by this connection. */
  #locale = null;
  /** Reads of `settled` while its period was pending: a period that was read during a round goes round again. */
  #reads = 0;

  constructor() {
    super();
    const meta = metaOf(this.constructor);
    const self = /** @type {any} */ (this);
    for (const name of Object.keys(meta.props)) {
      if (Object.hasOwn(this, name)) { this.#early[name] = self[name]; delete self[name]; }
    }
  }

  /** The element's ElementInternals: role and ARIA defaults, custom states, and for a form element its form. */
  get internals() {
    if (!this.#internals) {
      this.#internals = this.attachInternals();
      const role = /** @type {typeof UIElement} */ (this.constructor).role;
      if (role) this.#internals.role = role;
    }
    return this.#internals;
  }

  /**
   * The part of that name: a child the author marked data-part, or one created from `static parts` when there is
   * none. Look it up each time; do not keep the result. (The name `part` is the browser's own, for shadow parts.)
   * @param {string} name @returns {HTMLElement | null}
   */
  ensurePart(name) {
    const definition = /** @type {typeof UIElement} */ (this.constructor).parts[name];
    const holder = definition?.in ? this.ensurePart(definition.in) : this;
    if (!holder) return null;
    for (const child of holder.children) if (child.getAttribute('data-part') === name) return /** @type {HTMLElement} */ (child);
    if (!definition) return null;
    const tag = definition.tag ?? 'span';
    if (tag.includes('-')) throw new Error(`${this.localName}: the part "${name}" must be a plain element, not <${tag}>`);
    const created = document.createElement(tag);
    created.setAttribute('data-part', name);
    created.setAttribute('data-created', '');
    for (const [attribute, value] of Object.entries(definition.attrs ?? {})) created.setAttribute(attribute, value);
    if (definition.at === 'start') holder.prepend(created); else holder.append(created);
    return created;
  }

  /** The signal behind a prop, for passing straight into a template hole or a computed. @param {string} name @returns {import('./signals.js').Signal<any>} */
  prop(name) {
    const p = metaOf(this.constructor).props[name];
    if (!p) throw new Error(`${this.localName}: no prop named "${name}"`);
    return (this.#signals[name] ??= signal(defaultOf(p)));
  }

  /** @param {string} name @param {unknown} value */
  _write(name, value) {
    const meta = metaOf(this.constructor);
    const p = meta.props[name];
    const s = this.prop(name);
    const before = s.peek();
    const next = coerce(p, value);
    if (Object.is(before, next)) return;
    s.value = next;
    // The attribute follows the property, and is absent while the prop holds its default.
    const attribute = [...meta.attributes].find(([, prop]) => prop === name)?.[0];
    if (attribute) {
      const text = Object.is(next, defaultOf(p)) ? null : next === true ? '' : String(next);
      if (this.getAttribute(attribute) !== text) {
        this.#reflecting = true;
        try { if (text === null) this.removeAttribute(attribute); else this.setAttribute(attribute, text); } finally { this.#reflecting = false; }
      }
    }
    this.changed(name, next, before);
  }

  /** @param {string} attribute @param {string | null} _before @param {string | null} text */
  attributeChangedCallback(attribute, _before, text) {
    if (this.#reflecting) return;
    const meta = metaOf(this.constructor);
    const name = meta.attributes.get(attribute);
    if (!name) return;
    const s = this.prop(name);
    const before = s.peek();
    const next = parse(meta.props[name], text);
    if (Object.is(before, next)) return;
    s.value = next;
    this.changed(name, next, before);
  }

  connectedCallback() {
    if (this.#scope) return;
    const ctor = /** @type {typeof UIElement} */ (this.constructor);
    metaOf(ctor);
    const self = /** @type {any} */ (this);
    void this.internals;
    const owner = (this.#scope = scope(this.localName));
    this.#abort = new AbortController();
    for (const name of Object.keys(this.#early)) self[name] = this.#early[name];
    this.#early = {};
    owner.run(() => untracked(() => { this.setup(); this.connected(); }));
    if (this.render !== UIElement.prototype.render) {
      let first = true;
      this.effect(() => {
        this.#unrender = render(this.render(), this);
        untracked(() => this.rendered(first));
        first = false;
      });
    }
  }

  disconnectedCallback() {
    // A move inside one task (append elsewhere) arrives as disconnect then connect: wait a microtask before tearing down.
    queueMicrotask(() => {
      if (this.isConnected || !this.#scope) return;
      // Each step is guarded on its own: one that throws is reported, and the rest still run.
      const steps = [() => this.#scope?.dispose(), () => this.#abort?.abort(), () => this.#unrender?.()];
      for (const step of steps) { try { step(); } catch (error) { reportError(error); } }
      this.#scope = this.#abort = this.#unrender = this.#locale = null;
      this.#holds.clear();
      this.#wake?.();
      this.disconnected();
    });
  }

  /** Present so that Element.moveBefore() moves the element without a disconnect and a connect. */
  connectedMoveCallback() {}

  // ---- hooks ----

  /** For base classes: runs just before connected(). */
  setup() {}
  /** Each time the element enters a document. */
  connected() {}
  /** After the element left the document. */
  disconnected() {}
  /** @returns {unknown} A template, or nothing for a component with no template of its own. */
  render() { return undefined; }
  /** After each render. @param {boolean} _first */
  rendered(_first) {}
  /** After a prop changed. @param {string} _name @param {unknown} _value @param {unknown} _before */
  changed(_name, _value, _before) {}

  // ---- helpers: each one stops by itself on disconnect ----

  /** Runs fn now and again when a signal it read changes. fn may return a cleanup. @param {() => void | (() => void)} fn */
  effect(fn) {
    return this.#need('effect').scope.run(() => effect(fn));
  }

  /** A derived value owned by this connection. @template T @param {() => T} fn */
  computed(fn) {
    return this.#need('computed').scope.run(() => computed(fn));
  }

  /** @param {EventTarget} target @param {string} type @param {(event: any) => void} handler @param {AddEventListenerOptions} [options] */
  listen(target, type, handler, options) {
    target.addEventListener(type, handler, { ...options, signal: this.#need('listen').abort.signal });
  }

  /**
   * A MutationObserver owned by this connection: it watches `target` with `init`, and stops with the element. It returns a signal that
   * counts the deliveries, for an effect or a computed to read (`this.observe(this, { childList: true })` and read `.value` where the
   * items are read); `.observer` is the MutationObserver itself, for `takeRecords()` or to watch another target (carousel).
   * `fn(records)` runs inside each delivery, in the order the observers were made, before the count moves, so the same `settled`
   * that waits for a mutation observer waits for it; returning `false` leaves that delivery out of the count. A signal in `fn`'s place
   * `{ count }` names the signal to count in, for a class that reads its own before it connects (a getter). With `{ shared: true }`
   * the observer is one per `target` and `init` for every element that asks (a root a page's controls all watch for one attribute):
   * each member's `fn` gets every record and picks its own, and the last to stop disconnects it; never disconnect `.observer` of a
   * shared one. It needs a connected element.
   * @param {Node} target @param {MutationObserverInit} init
   * @param {(records: MutationRecord[]) => unknown} [fn] @param {{ count?: import('./signals.js').Signal<number>, shared?: boolean }} [options]
   * `.stop()` ends it before the element does: an observer an effect makes returns it as the effect's cleanup.
   * @returns {import('./signals.js').Signal<number> & { observer: MutationObserver, stop: () => void }}
   */
  observe(target, init, fn, { count = signal(0), shared = false } = {}) {
    const { abort } = this.#need('observe');
    /** @param {MutationRecord[]} records */
    const heard = (records) => { if (fn?.(records) !== false) count.value++; };
    let observer, end;
    if (shared) ({ observer, stop: end } = joinObserver(target, init, heard));
    else {
      observer = new MutationObserver(heard);
      observer.observe(target, init);
      end = () => observer.disconnect();
    }
    let over = false;
    const stop = () => { if (over) return; over = true; abort.signal.removeEventListener('abort', stop); end(); };
    abort.signal.addEventListener('abort', stop);
    return Object.assign(count, { observer, stop });
  }

  /** Mounts a behaviour on this element; it is removed on disconnect. @param {Behaviour} behaviour @param {unknown} [options] */
  use(behaviour, options) {
    this.#need('use').abort.signal.addEventListener('abort', behaviour(this, options), { once: true });
  }

  /** Provides a context to everything below this element. @template T @param {import('./context.js').Context<T>} context @param {T | import('./signals.js').Signal<T>} value */
  provide(context, value) {
    return provide(this, context, value, this.#need('provide').abort.signal);
  }

  /** The nearest provider's value above this element, as a computed owned by this connection; the context's fallback when there is none. @template T @param {import('./context.js').Context<T>} context */
  consume(context) {
    const { scope, abort } = this.#need('consume');
    return scope.run(() => consume(this, context, abort.signal));
  }

  /** The locale in force here, as a computed owned by this connection (read `.value` in an effect to follow it). Needs a connected element. */
  get locale() {
    return (this.#locale ??= this.consume(LocaleContext));
  }

  /**
   * One of the element's phrases (`static phrases`, locale.js): the page's table for the nearest `lang`, else the class's English.
   * Read in an effect or a template it follows a change of the locale; unconnected it is a one-time read. An unknown key throws.
   * @param {string} key @param {Record<string, unknown>} [params]
   */
  phrase(key, params) {
    const locale = this.#scope ? this.locale.value : localeAt(this);
    return phraseIn(locale, langOf(this), key, params, phrasesOf(/** @type {typeof UIElement} */ (this.constructor)));
  }

  /**
   * Dispatches a bubbling, composed, cancelable event. @param {string} type @param {unknown} [detail]
   * @returns {boolean} False if a listener cancelled it.
   */
  emit(type, detail) {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable: true }));
  }

  /**
   * Proposes a new value for `key` through the change path (see the header): beforechange, then the write, then input
   * and change. @param {string} key @param {unknown} value
   * @param {{ reason: import('./change.js').ChangeReason, event?: Event, announce?: 'commit' | 'input' | 'none', input?: InputEventInit, cancelable?: boolean, write?: (value: any) => void }} options
   * @returns {boolean} True if the value was written; false if it was unchanged or refused.
   */
  proposeChange(key, value, { reason, event, announce = 'commit', input, cancelable = true, write }) {
    const self = /** @type {any} */ (this);
    const p = metaOf(this.constructor).props[key];
    const next = p ? coerce(p, value) : value;
    const previous = self[key];
    if (Object.is(previous, next)) return false;
    const source = resolveSource(reason, event);
    const detail = Object.freeze({ key, value: next, previous, reason, source, event });
    return withSource(source, () => {
      const proposal = new CustomEvent(BEFORECHANGE, { detail, bubbles: true, composed: true, cancelable });
      const count = this.#written.get(key) ?? 0;
      this.dispatchEvent(proposal);
      if (proposal.defaultPrevented) return false;
      // A listener's own proposal was written during the dispatch: it stands, announced, and this one ends here.
      if ((this.#written.get(key) ?? 0) !== count) return Object.is(self[key], next);
      this.#written.set(key, count + 1);
      if (write) write(next); else self[key] = next;
      if (announce !== 'none') this.announce(announce, input);
      return true;
    });
  }

  /**
   * Re-announces a value already approved: no beforechange. @param {'input' | 'change' | 'commit'} type 'commit' fires input then change.
   * @param {InputEventInit} [input] Makes input an InputEvent with this init, bubbling and composed.
   */
  announce(type, input) {
    if (type !== 'change') this.dispatchEvent(input ? new InputEvent('input', { bubbles: true, composed: true, ...input }) : new Event('input', { bubbles: true }));
    if (type !== 'input') this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Turns a custom state on or off: style it with ui-x:state(name). @param {string} name @param {unknown} on */
  state(name, on) {
    const states = this.internals.states;
    if (on) states.add(name); else states.delete(name);
  }

  /** Resolves once every pending effect and render has run, and nothing else: no observer, no hold. */
  get updated() { return settled(); }

  /**
   * Resolves, to undefined, when what the element is waiting for is done: a round is the effect flush, then one more microtask so
   * that the observer deliveries (mutation observers) queued by then run first; the period goes round again while a flush is
   * scheduled or a hold is open, and after a round during which it was read again. One promise per pending period: the same
   * object until it resolves, a new one after. With nothing pending it resolves a few microtasks on (four, as built).
   * A read while the period is pending counts: it makes the period run one more full round from that read, so the promise it
   * hands out never resolves before the effects and observers started by what came before the read have run. Reads stop, rounds
   * stop. A period ends when the element is torn down after leaving (holds are cleared then), never by a reconnect: a read on
   * the element once it is back starts a new period. A disconnected element is settled at once. It never waits for the network.
   * Limits: a loop that awaits `settled` until something a task makes true (`while (!cond) await el.settled`, or `.then(again)`)
   * never yields to that task, because the period is made of microtasks: wait for a task or a frame there. It waits for no
   * observer but a MutationObserver (ui-select's IntersectionObserver is not waited for). A promise derived from it
   * (`el.settled.then(f)`) is not told from any other promise, so hold() cannot refuse it.
   * @returns {Promise<undefined>}
   */
  get settled() {
    if (!this.isConnected) return Promise.resolve(undefined);
    if (this.#period) { this.#reads++; return this.#period; }
    this.#reads = 0;
    let over = false;
    const gone = Promise.withResolvers();
    const wake = () => { over = true; gone.resolve(undefined); if (this.#period === period) this.#period = null; if (this.#wake === wake) this.#wake = null; };
    this.#wake = wake;
    /** @type {Promise<undefined>} */
    const period = (this.#period = (async () => {
      try {
        let seen;
        do {
          seen = this.#reads;
          await Promise.race([Promise.allSettled([...this.#holds]), gone.promise]);
          await settled();
          await undefined;
        } while (!over && this.isConnected && (scheduled() || this.#holds.size || this.#reads !== seen));
      } finally {
        if (this.#wake === wake) this.#wake = null;
        if (this.#period === period) this.#period = null;
      }
      return undefined;
    })());
    periods.set(period, this);
    return period;
  }

  /**
   * For a component: `settled` also waits for this promise, whether it resolves or rejects. It needs a connected element and throws
   * as effect() and listen() do, and it throws a TypeError for anything that is not a promise (nothing is added then). A thenable is adopted once, as Promise.resolve does: one that throws is a rejection, released and reported. Holds clear on
   * disconnect. The release holds the element weakly, so a promise that outlives a removed element does not keep it. A rejection is
   * released and then reported again as unhandled: hold cannot tell whether the author handled it, and does not hide it.
   * It throws a TypeError, and adds nothing, for this element's own pending `settled` and for any element's `settled` whose holds
   * lead back to this element (a wait that would never end); holding another element's `settled` one way is allowed. A promise
   * derived from `settled` is not detected.
   * @param {Promise<unknown>} promise
   */
  hold(promise) {
    this.#need('hold');
    if (typeof /** @type {any} */ (promise)?.then !== 'function') throw new TypeError(`${this.localName}: hold() needs a promise`);
    const held = Promise.resolve(promise);
    if (this.#leadsBack(held, new Set())) throw new TypeError(`${this.localName}: hold() would wait for its own settled`);
    this.#holds.add(held);
    const ref = new WeakRef(this);
    const release = () => { const host = ref.deref(); if (host) host.#holds.delete(held); };
    held.then(release, (reason) => { release(); throw reason; });
  }

  /**
   * Whether `promise` is a pending period of this element, or of one whose holds lead back to this element.
   * @param {Promise<unknown>} promise @param {Set<UIElement>} seen
   * @returns {boolean}
   */
  #leadsBack(promise, seen) {
    const owner = periods.get(/** @type {Promise<undefined>} */ (promise));
    if (!owner || owner.#period !== promise) return false;
    if (owner === this) return true;
    if (seen.has(owner)) return false;
    seen.add(owner);
    for (const next of owner.#holds) if (this.#leadsBack(next, seen)) return true;
    return false;
  }

  /** @param {string} what */
  #need(what) {
    if (!this.#scope || !this.#abort) throw new Error(`${this.localName}: ${what}() needs a connected element; call it from connected() or later`);
    return { scope: this.#scope, abort: this.#abort };
  }
}
