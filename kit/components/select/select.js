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
 * SelectContext hands to every option: the pointer and the keys set it, and it starts on the chosen option when the list opens.
 * Keys (the select-only combobox of the WAI-ARIA practices). Closed: Down, Enter, Space and Alt+Down open on the chosen
 * option, Up and Home on the first, End on the last, a printable key on the first match. Open: Up and Down move one option,
 * Page Up and Page Down ten, Home and End to the ends, none wrap and all skip disabled options; Enter, Space and Alt+Up
 * pick and close; Tab picks, closes and lets focus go on; Escape closes. Moving changes no value, only a pick does.
 * Typeahead: typed characters build a string that is cleared 500 ms after the last key (or on blur, disable and
 * disconnect: the timer is stopped each time); the same character again steps through the options that start with it.
 * Focus leaving the select closes the list. The list scrolls itself, never the page, to show the active option.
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
/** How long a typeahead string lives after its last key, in ms. */
const TYPEAHEAD = 500;
/** How many options Page Up and Page Down move. */
const PAGE = 10;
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
  #typed = '';
  #timer = 0;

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

  /** A select that leaves the document is closed when it comes back, and its typeahead timer is stopped. */
  disconnected() { this.#open.value = false; this.#forget(); }

  /** Clears the typeahead string and stops its timer. */
  #forget() { if (this.#timer) clearTimeout(this.#timer); this.#timer = 0; this.#typed = ''; }

  /** The options a key may land on. @returns {HTMLElement[]} */
  #enabled() { return this.options.filter((o) => !this.#off(o)); }

  /** Opens the list with `option` active (undefined: the chosen one, null: none). @param {HTMLElement | null | undefined} option */
  #openAt(option) {
    const start = option === undefined ? this.selected : option;
    this.#active.value = start && !this.#off(start) ? start : null;
    this.open = true;
    if (!this.#open.peek()) this.#active.value = null;
  }

  /** Picks the active option, or just closes when there is none. */
  #finish() {
    const active = this.#active.peek();
    if (active) this.#pick(active); else this.#open.value = false;
  }

  /** Scrolls the list, and only the list, so that `option` lies inside it with the padding kept clear. @param {HTMLElement} option */
  #reveal(option) {
    const list = this.list;
    if (!list) return;
    const pad = parseFloat(getComputedStyle(list).paddingTop) || 0, box = list.getBoundingClientRect(), row = option.getBoundingClientRect();
    const top = box.top + list.clientTop + pad, bottom = box.top + list.clientTop + list.clientHeight - pad;
    if (row.top < top) list.scrollTop += row.top - top;
    else if (row.bottom > bottom) list.scrollTop += row.bottom - bottom;
  }

  /** Makes `option` the active one and shows it. @param {HTMLElement | undefined} option */
  #moveTo(option) {
    if (!option) return;
    this.#active.value = option;
    this.#reveal(option);
  }

  /** One printable key: the string grows, and the first enabled option that starts with it is the target. @param {string} char */
  #type(char) {
    if (this.#timer) clearTimeout(this.#timer);
    this.#typed += char.toLowerCase();
    this.#timer = setTimeout(() => this.#forget(), TYPEAHEAD);
    const typed = this.#typed, enabled = this.#enabled();
    const starts = (/** @type {HTMLElement} */ o, /** @type {string} */ text) => this.#labelOf(o).toLowerCase().startsWith(text);
    let target = enabled.find((o) => starts(o, typed));
    if (!target && typed.length > 1 && [...typed].every((c) => c === typed[0])) {
      // The same character again: the next option that starts with it, after the one the list is on, round to the first.
      const same = enabled.filter((o) => starts(o, typed[0]));
      const here = enabled.indexOf(/** @type {HTMLElement} */ (this.#open.peek() ? this.#active.peek() : this.selected));
      target = same.find((o) => enabled.indexOf(o) > here) ?? same[0];
    }
    if (!target) return;
    if (this.#open.peek()) this.#moveTo(target); else this.#openAt(target);
  }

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
        // A key that opened the list has already named its active option; any other way in starts on the chosen one.
        let chosen = this.#active.peek();
        if (!chosen) { const picked = this.selected; chosen = picked && !this.#off(picked) ? picked : null; this.#active.value = chosen; }
        list.showPopover();
        place(list, this);
        if (chosen) this.#reveal(chosen);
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
      if (event.target !== this || this.isDisabled || event.ctrlKey || event.metaKey) return;
      const open = this.#open.peek(), key = event.key;
      if (event.altKey) {
        // Only Alt+Down (open, without moving) and Alt+Up (pick and close) are the pattern's; other Alt keys are the browser's.
        if (key === 'ArrowDown') { event.preventDefault(); if (!open) this.#openAt(undefined); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); this.#finish(); }
        return;
      }
      if (key === 'Tab') { if (open) this.#finish(); return; }
      if (key === 'Escape') {
        if (!open) return;
        event.preventDefault();
        event.stopPropagation();
        this.#open.value = false;
        return;
      }
      if (key === 'Enter' || (key === ' ' && !this.#typed)) {
        event.preventDefault();
        if (open) this.#finish(); else this.#openAt(undefined);
        return;
      }
      if (key.length === 1) { event.preventDefault(); this.#type(key); return; }
      const enabled = this.#enabled(), last = enabled.length - 1, active = this.#active.peek();
      const at = active ? enabled.indexOf(active) : -1;
      /** @type {HTMLElement | undefined} */
      let to;
      if (key === 'ArrowDown') to = open ? enabled[Math.min(at + 1, last)] : undefined;
      else if (key === 'ArrowUp') to = open ? enabled[Math.max(at - 1, 0)] : enabled[0];
      else if (key === 'Home') to = enabled[0];
      else if (key === 'End') to = enabled[last];
      else if (open && key === 'PageDown') to = enabled[Math.min(Math.max(at, 0) + PAGE, last)];
      else if (open && key === 'PageUp') to = enabled[Math.max(Math.max(at, 0) - PAGE, 0)];
      else return;
      event.preventDefault();
      if (open) this.#moveTo(to);
      else this.#openAt(key === 'ArrowDown' ? undefined : to ?? null);
    });
    // Focus leaving by any route closes the list and drops the typeahead string; a press elsewhere is anchored()'s.
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => {
      if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return;
      this.#open.value = false;
      this.#forget();
    });
    // A select that becomes disabled stops its typeahead timer.
    this.effect(() => { if (this.isDisabled) untracked(() => this.#forget()); });
  }
}
define('ui-select', UISelect);
