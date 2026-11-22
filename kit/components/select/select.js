// @ts-check
/**
 * <ui-select name="region" placeholder="Choose a region">
 *   <ui-icon name="globe"></ui-icon>
 *   <div data-part="list"><ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option></div>
 * </ui-select>
 * The element is the select: form-associated, role combobox, with its own tab stop. It creates a value part (the
 * chosen option's text, or the placeholder, muted) and a chevron part after what the author wrote. The author writes
 * the list part with the options in it and nothing is moved or copied: the element gives the list role listbox, an id
 * and popover="manual", shows it under the box while open, and puts it away again.
 *
 * `value` is a property only, never written to the DOM: what a pick or a script wrote, else the `value` attribute
 * (`defaultValue`), else '' when there is a placeholder, else the first enabled option's value. A form reset returns
 * to that. A pick fires input and change when it changed the value; a script write fires nothing.
 * Open: a press on the box toggles the list, Enter or Space on the closed box opens it, Escape closes it, a press
 * outside closes it, a click on an enabled option picks it. `open` is a property too. The list is placed by place()
 * and kept placed by anchored() (shared.js) only while it is open: both stop when it closes or the element leaves.
 * The active option (the one aria-activedescendant names, shown as :state(active)) is held in a signal that the
 * SelectContext hands to every option: the pointer sets it, and it starts on the chosen option when the list opens.
 */
import { UIFormElement, define, signal, untracked, createContext } from '../../core/index.js';
import { commit, tabStop, place, anchored } from '../shared.js';
import { CARET_UP_DOWN } from '../icon/marks.js';

/**
 * What a ui-option reads from the select it sits in.
 * @typedef {{ value: { readonly value: string }, active: import('../../core/signals.js').Signal<HTMLElement | null>, disabled: { readonly value: boolean }, pick: (option: HTMLElement) => void, activate: (option: HTMLElement) => void }} SelectApi
 * @type {import('../../core/context.js').Context<SelectApi | null>}
 */
export const SelectContext = createContext('select', null);

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UISelect extends UIFormElement {
  static role = 'combobox';
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    placeholder: String,
  };
  static resets = [];
  static parts = {
    value: { tag: 'span', at: /** @type {const} */ ('end') },
    chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
  };

  /** @type {import('../../core/signals.js').Signal<string | null>} What a pick or a script wrote; null while nothing was. */
  #written = signal(/** @type {string | null} */ (null));
  #open = signal(false);
  /** @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));
  /** Bumped when an option is added, removed, relabelled, disabled or given a value. */
  #tick = signal(0);

  /** The author's list part. @returns {HTMLElement | null} */
  get list() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="list"]')); }
  /** The options, in order. Reactive: it reads what changes them. @returns {HTMLElement[]} */
  get options() { this.#tick.value; return [...this.list?.querySelectorAll('ui-option') ?? []].map((o) => /** @type {HTMLElement} */ (o)); }

  /** @param {HTMLElement} option An option that is not upgraded yet is read from its attributes. */
  #valueOf(option) { return /** @type {any} */ (option).value ?? option.getAttribute('value') ?? ''; }
  /** @param {HTMLElement} option */
  #off(option) { return /** @type {any} */ (option).disabled ?? option.hasAttribute('disabled'); }
  /** @param {HTMLElement} option */
  #labelOf(option) { return (option.textContent ?? '').replace(/\s+/g, ' ').trim(); }

  /** The value as a string. Reactive. */
  get value() {
    const self = /** @type {any} */ (this);
    const written = this.#written.value, given = self.defaultValue, options = this.options;
    if (written !== null) return written;
    if (this.hasAttribute('value')) return given;
    if (self.placeholder) return '';
    const first = options.find((o) => !this.#off(o));
    return first ? this.#valueOf(first) : '';
  }
  set value(value) {
    this.#written.value = value == null ? '' : String(value);
    this.publish();
  }

  /** The option the value names, or null. Reactive. @returns {HTMLElement | null} */
  get selected() { const value = this.value; return this.options.find((o) => this.#valueOf(o) === value) ?? null; }

  /** Whether the list is open. Setting it does nothing while disabled or with no list. */
  get open() { return this.#open.value; }
  set open(open) { this.#open.value = !!open && !this.isDisabled && !!this.list; }

  /** @param {string | File | FormData | null} state */
  restore(state) { if (typeof state === 'string') this.value = state; }

  formResetCallback() {
    this.#written.value = null;
    super.formResetCallback();
  }

  /** @param {HTMLElement} option */
  #pick(option) {
    if (this.isDisabled || this.#off(option)) return;
    const before = this.value;
    this.value = this.#valueOf(option);
    this.#open.value = false;
    if (this.value !== before) commit(this);
  }

  /** A select that leaves the document is closed when it comes back. */
  disconnected() { this.#open.value = false; }

  connected() {
    const self = /** @type {any} */ (this);
    const valuePart = /** @type {HTMLElement} */ (this.ensurePart('value'));
    const chevron = /** @type {HTMLElement} */ (this.ensurePart('chevron'));
    if (!chevron.firstChild) chevron.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CARET_UP_DOWN}"></path></svg>`;
    valuePart.setAttribute('aria-hidden', 'true');

    this.provide(SelectContext, {
      value: this.computed(() => this.value),
      active: this.#active,
      disabled: this.computed(() => this.isDisabled),
      pick: (option) => this.#pick(option),
      activate: (option) => { if (!this.isDisabled && !this.#off(option) && this.#active.peek() !== option) this.#active.value = option; },
    });

    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      const chosen = this.selected, text = chosen ? this.#labelOf(chosen) : self.placeholder;
      if (valuePart.textContent !== text) valuePart.textContent = text;
      this.state('placeholder', !chosen);
    });
    this.effect(() => this.publish());

    // The list's role, id and popover, and the combobox's pointers to it.
    this.effect(() => {
      this.#tick.value;
      const list = this.list;
      if (list) {
        put(list, 'role', 'listbox');
        put(list, 'popover', 'manual');
        if (!list.id) list.id = `ui-select-list-${++serial}`;
      }
      put(this, 'aria-haspopup', 'listbox');
      put(this, 'aria-controls', list ? list.id : null);
    });
    this.effect(() => {
      put(this, 'aria-expanded', String(this.#open.value));
      this.state('open', this.#open.value);
    });
    this.effect(() => {
      const active = this.#active.value;
      put(this, 'aria-activedescendant', this.#open.value && active?.id ? active.id : null);
    });
    // Closed while disabled, and an active option that left or became disabled is dropped.
    this.effect(() => { if (this.isDisabled) this.#open.value = false; });
    this.effect(() => {
      const active = this.#active.value, options = this.options;
      if (active && (!options.includes(active) || this.#off(active))) this.#active.value = null;
    });

    // Options come, go, change their text, value or disabled at any time; one that is defined later is read again.
    const observer = new MutationObserver((records) => {
      const own = (/** @type {Node} */ node) => { const el = node.nodeType === 1 ? /** @type {Element} */ (node) : node.parentElement; return !!el?.closest('[data-part="value"], [data-part="chevron"]'); };
      if (records.some((r) => !own(r.target))) this.#tick.value++;
    });
    observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled'] });
    let alive = true;
    this.effect(() => () => { alive = false; observer.disconnect(); });
    if (!customElements.get('ui-option')) customElements.whenDefined('ui-option').then(() => { if (alive) this.#tick.value++; });

    // Open: show the list in the top layer, place it, keep it placed. All of it stops when it closes or on disconnect.
    this.effect(() => {
      if (!this.#open.value) return;
      return untracked(() => {
        const list = this.list;
        if (!list) { this.#open.value = false; return; }
        const chosen = this.selected;
        this.#active.value = chosen && !this.#off(chosen) ? chosen : null;
        list.showPopover();
        place(list, this);
        chosen?.scrollIntoView({ block: 'nearest' });
        const stop = anchored(list, { anchor: this, close: () => { this.#open.value = false; } });
        return () => {
          stop();
          this.#active.value = null;
          if (list.matches(':popover-open')) list.hidePopover();
        };
      });
    });
    // The list's size follows its options while it is open.
    this.effect(() => {
      this.#tick.value;
      if (!this.#open.value) return;
      const list = this.list;
      if (list?.matches(':popover-open')) place(list, this);
    });

    // A press on the box toggles the list; one inside the list is the options' own.
    /** @param {Event} event */
    const inList = (event) => event.target instanceof Node && !!this.list?.contains(event.target);
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.isDisabled) event.preventDefault(); });
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      if (event.button !== 0 || !event.isPrimary || inList(event)) return;
      this.open = !this.#open.peek();
    });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== this || this.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const open = this.#open.peek();
      if (event.key === 'Escape') {
        if (!open) return;
        event.preventDefault();
        event.stopPropagation();
        this.#open.value = false;
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!open) this.open = true;
        else if (this.#active.peek()) this.#pick(/** @type {HTMLElement} */ (this.#active.peek()));
        else this.#open.value = false;
      }
    });
  }
}
define('ui-select', UISelect);
