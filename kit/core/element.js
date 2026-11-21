// @ts-check
/**
 * element.js: UIElement, the base every component grows from. It imports signals, html and context.
 *
 * A component is a class with four optional statics and a handful of hooks:
 *
 *   class Counter extends UIElement {
 *     static props = { count: { type: Number, default: 0 } };   // property + attribute, backed by a signal
 *     static styles = css`:host { display: inline-flex }`;       // adopted into the shadow root
 *     connected() { this.listen(this, 'click', () => this.count++); }
 *     render() { return html`<slot></slot> ${this.count}`; }     // re-runs when a signal it read changes
 *   }
 *   define('ui-counter', Counter);
 *
 * Lifecycle, in order:
 *   connected()                 each time the element enters a document. Start effects, listeners, providers here.
 *   render()                    returns a template. Runs once now, then again whenever a signal it read changes.
 *   rendered(first)             after each render() has been written to the DOM.
 *   changed(name, value, old)   synchronously, whenever a prop changes from its property or its attribute.
 *   disconnected()              after the element left the document and everything below was stopped.
 * Everything started through this.effect(), this.listen(), this.provide() or this.consume() stops by itself
 * on disconnect. Nothing needs to be undone by hand.
 */
import { signal, computed, effect, scope, untracked, settled } from './signals.js';
import { render } from './html.js';
import { provide, consume } from './context.js';

/**
 * @typedef {BooleanConstructor | StringConstructor | NumberConstructor | ObjectConstructor | ArrayConstructor} PropType
 * @typedef {{ type: PropType, default?: unknown, values?: readonly string[], attribute?: string | false }} PropOptions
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
 * A stylesheet from a literal, shared by every instance of the component.
 * @param {TemplateStringsArray} strings @param {...(string | number)} values
 */
export const css = (strings, ...values) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(String.raw({ raw: strings }, ...values));
  return sheet;
};

const base = css`
  :host { box-sizing: border-box; }
  :host([hidden]) { display: none !important; }
  *, ::before, ::after { box-sizing: border-box; }
`;

/**
 * Defines an element, unless the tag is already taken.
 * @param {string} tag @param {CustomElementConstructor} ctor @returns {boolean} False if the tag was taken.
 */
export const define = (tag, ctor) => {
  if (customElements.get(tag)) return false;
  customElements.define(tag, ctor);
  return true;
};

/** @type {WeakMap<Function, { props: Record<string, PropOptions>, attributes: Map<string, string>, styles: CSSStyleSheet[] }>} */
const metas = new WeakMap();

/** Collects props and styles down the class chain, so a subclass adds to its base and never has to repeat it. @param {any} ctor */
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
  const styles = [...(inherited?.styles ?? [])];
  if (Object.hasOwn(ctor, 'styles')) styles.push(.../** @type {CSSStyleSheet[]} */ ([ctor.styles].flat()));
  const attributes = new Map();
  for (const [name, p] of Object.entries(props)) {
    if (p.attribute !== false && p.type !== Object && p.type !== Array) attributes.set(p.attribute || kebab(name), name);
  }
  meta = { props, attributes, styles };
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

export class UIElement extends HTMLElement {
  /** @type {Record<string, PropDeclaration>} Merged with the props of every base class. */
  static props = {};
  /** @type {CSSStyleSheet | CSSStyleSheet[]} Added after the styles of every base class. */
  static styles = [];
  /** @type {ShadowRootInit | false} False renders into the element itself (light DOM). */
  static shadow = { mode: 'open' };
  /** @type {string | null} The default ARIA role, set through ElementInternals so an author's role attribute still wins. */
  static role = null;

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

  /** Where render() writes: the shadow root, or the element itself in light DOM. @returns {ShadowRoot | this} */
  get root() { return this.shadowRoot ?? this; }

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
    const meta = metaOf(ctor);
    const self = /** @type {any} */ (this);
    if (ctor.shadow && !this.shadowRoot) {
      this.attachShadow(ctor.shadow).adoptedStyleSheets = [base, ...meta.styles];
    }
    void this.internals;
    const owner = (this.#scope = scope(this.localName));
    this.#abort = new AbortController();
    for (const name of Object.keys(this.#early)) self[name] = this.#early[name];
    this.#early = {};
    owner.run(() => untracked(() => { this.setup(); this.connected(); }));
    if (this.render !== UIElement.prototype.render) {
      let first = true;
      this.effect(() => {
        this.#unrender = render(this.render(), this.root);
        untracked(() => this.rendered(first));
        first = false;
      });
    }
  }

  disconnectedCallback() {
    // A move inside one task (append elsewhere) arrives as disconnect then connect: wait a microtask before tearing down.
    queueMicrotask(() => {
      if (this.isConnected || !this.#scope) return;
      this.#scope.dispose();
      this.#abort?.abort();
      this.#unrender?.();
      this.#scope = this.#abort = this.#unrender = null;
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

  /** Provides a context to everything below this element. @template T @param {import('./context.js').Context<T>} context @param {T | import('./signals.js').Signal<T>} value */
  provide(context, value) {
    return provide(this, context, value, this.#need('provide').abort.signal);
  }

  /** The nearest provider's value above this element, as a computed; the context's fallback when there is none. @template T @param {import('./context.js').Context<T>} context */
  consume(context) {
    return consume(this, context, this.#need('consume').abort.signal);
  }

  /**
   * Dispatches a bubbling, composed, cancelable event. @param {string} type @param {unknown} [detail]
   * @returns {boolean} False if a listener cancelled it.
   */
  emit(type, detail) {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable: true }));
  }

  /** Turns a custom state on or off: style it with :host(:state(name)) inside, ui-x:state(name) outside. @param {string} name @param {unknown} on */
  state(name, on) {
    const states = this.internals.states;
    if (on) states.add(name); else states.delete(name);
  }

  /** Resolves once every pending effect and render has run. */
  get updated() { return settled(); }

  /** @param {string} what */
  #need(what) {
    if (!this.#scope || !this.#abort) throw new Error(`${this.localName}: ${what}() needs a connected element; call it from connected() or later`);
    return { scope: this.#scope, abort: this.#abort };
  }
}
