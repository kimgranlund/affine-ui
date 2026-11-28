// @ts-check
/**
 * <ui-combobox name="city" aria-label="City" placeholder="Type a city">
 *   <div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option><ui-option>Bern</ui-option></div>
 * </ui-combobox>
 * The WAI-ARIA combobox with list autocomplete and manual selection, grown from UITextElement (read text/text.js for the value, the
 * editing, the events and the validity). The element is the form control and the box; its created text part is typed into and carries
 * role combobox, aria-autocomplete="list", aria-expanded, aria-controls and aria-activedescendant. The author writes the list part,
 * <div data-part="list">, holding ui-option elements at any depth; the element gives it role listbox, an id, a name (the element's own) and
 * popover="manual", anchors it under the box by CSS (anchorPopup, ../../core/popup.js) and shows it while open. Nothing is moved or copied.
 * The options read it through SelectContext (../option/context.js), as they read a ui-select or a ui-listbox.
 *
 * The value is the text, as in ui-input: free text, submitted under `name`. Choosing an option writes the option's value into the text,
 * which is its text unless it has a value attribute, as a native <datalist> does; an option whose value is '' clears the text. An option is
 * :state(selected) while its value is the text. The filter: an option is shown when its text or its value contains the text anywhere, ignoring
 * case and the spaces around it; with no text every option is shown. The element writes `hidden` on the options the filter leaves out, and
 * takes off only what it wrote: an option the author hid, or one inside a hidden element in the list, stays hidden and is never active,
 * chosen by a key or listed by items(). While a composition runs the filter keeps the text it had at compositionstart.
 *
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   typing, paste, drop, composition, setValue(), clear()   as in ui-input (reason `input-change` or `imperative`).
 *   choosing an option     a click on it, or Enter while it is active: the list closes, then beforechange with reason `item-press` and the
 *                          event, then input and change. A refusal leaves the text; the list stays closed.
 * Keys, on the text part (focus never leaves it; the active option is named by aria-activedescendant):
 *   typing                 filters, opens the list when an option is shown and closes it when none is, and makes the first shown enabled
 *                          option active (none when the text is empty), so Enter then chooses it.
 *   Down, Up               closed: open on the first, or the last, shown enabled option. Open: the next, or the previous, wrapping.
 *   Alt+Down               opens with no option active. Alt+Up closes.
 *   Enter                  open with an active option: chooses it. Open with none: only closes the list. Either way the keydown is prevented
 *                          (no commit, no submit) and its repeats are swallowed until it is released. Closed: as in ui-input.
 *   Escape                 open: closes (dismissable, ../../core/dismiss.js, so it is taken before any layer outside). Closed: nothing.
 *   Left, Right, Home, End move the caret, as in a text field, and leave no option active.
 * A press in the box opens the list; a press on the created chevron part (role button, out of the tab order, named and pointing at the list
 * as the APG example's button) opens or closes it; a press on an option chooses it and keeps the focus in the text. A press outside or focus
 * leaving closes it. Disabled or readonly, it never opens. The active option is shown (:state(active)) only while the list is open; one that leaves,
 * is hidden or becomes disabled is dropped. Each move scrolls the list, never the page, to show it.
 * `open` is a property and state, not a change key: writing it opens or closes the list (it opens only with a shown option). The list
 * follows the browser's live :popover-open: a list hidden by the page or by leaving the document is closed. items() lists the shown options.
 * An option's label is its text less an end part's (optionLabel, ../option/context.js): the filter and items() read it.
 *
 * `embedded` (a boolean property, no attribute; :state(embedded)): the list is not a popup. It gets no popover attribute (one this element wrote is taken off), is not anchored,
 * stepped or put in the top layer, and is drawn where the page's CSS puts it (block-command lays it out in its dialog), shown while open.
 * It is no layer of the dismiss stack: a press outside or focus leaving does not close it; Escape on the text closes it, unless a handler
 * before the element's own prevented it; Alt+Up closes it too. A pointer moving over an enabled row makes it active (the event's word that
 * nothing moved, a list scrolled under a still mouse, does not), so Enter runs what is under the pointer, as in a select.
 * A drawn embedded list also takes focus (tabindex="-1", unless the author wrote one; a layer moves focus to it, block-command by Tab). With focus
 * on it, it is a listbox with its own aria-activedescendant (the text part's is taken off): focus arriving makes the first shown enabled option
 * active when none is; Down and Up move the active option, wrapping; Home and End go to the first and the last; Enter chooses it, as on the
 * text; Escape closes the list and focus goes back to the text; a printable character (no Ctrl, Meta or Alt) sends focus to the text, caret
 * at the end, and the browser types it there.
 */
import { UITextElement } from '../text/text.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup, stepWidth } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { SelectContext, optionLabel } from '../option/context.js';
import { CARET_UP_DOWN } from '../icon/marks.js';

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UICombobox extends UITextElement {
  static props = { embedded: { type: Boolean, attribute: false } };
  static parts = {
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'combobox' } },
    chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', tabindex: '-1' } },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. `open` is state. */
  static agent = Object.freeze({ component: 'combobox', key: 'value', state: Object.freeze(['open', 'placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']), items: 'items' });

  #open = signal(false);
  /** @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));
  /** Bumped when an option is added, removed, relabelled, disabled, hidden or given a value. */
  #tick = signal(0);
  #composing = signal(false);
  /** Where the pointer last moved over an option: a move to the same point is none. */
  #px = NaN;
  #py = NaN;
  /** Focus is on an embedded list. */
  #listFocused = signal(false);
  /** The text at compositionstart: the filter keeps it until compositionend. */
  #frozen = signal('');
  /** The lists this element named: their name follows the element's; any other list keeps the author's. @type {WeakSet<Element>} */
  #named = new WeakSet();
  /** The options this element hid: only these are shown again. @type {WeakSet<Element>} */
  #mine = new WeakSet();
  /** The last click that reached the element, heard in capture: an option's click passes no event to pick. @type {Event | undefined} */
  #click;
  /** An Enter chose an option and has not been released: its repeats are swallowed (they would commit and submit on a closed list). */
  #held = false;

  /** The author's list part, or null. @returns {HTMLElement | null} */
  get list() { this.#tick.value; return this.querySelector(':scope > [data-part="list"]'); }

  /** Whether the list is showing. Writing it opens (only with a shown option, never disabled or readonly) or closes the list; it fires no event. */
  get open() { return this.#open.value; }
  set open(value) {
    if (!value) { this.#open.value = false; return; }
    if (this.editable && this.options.length) this.#open.value = true;
  }

  /** The text the filter reads: the value, or what it was at compositionstart while a composition runs. Reactive. */
  #query() { return (this.#composing.value ? this.#frozen.value : /** @type {any} */ (this).value).trim().toLowerCase(); }

  /** @param {HTMLElement} option An option not upgraded yet reads its value attribute, else its text. */
  #valueOf(option) { const own = /** @type {any} */ (option).value; return own !== undefined ? own : option.getAttribute('value') ?? this.#labelOf(option); }
  /** @param {HTMLElement} option */
  #labelOf(option) { return optionLabel(option); }
  /** @param {HTMLElement} option */
  #off(option) { return /** @type {any} */ (option).disabled ?? option.hasAttribute('disabled'); }
  /** @param {HTMLElement} option @param {string} q */
  #matches(option, q) { return !q || this.#labelOf(option).toLowerCase().includes(q) || this.#valueOf(option).toLowerCase().includes(q); }
  /** Hidden by the author: the option itself (not by this element), or an element between it and the list. @param {HTMLElement} option @param {HTMLElement} list */
  #hiddenByAuthor(option, list) {
    if (option.hidden && !this.#mine.has(option)) return true;
    for (let el = option.parentElement; el && el !== list; el = el.parentElement) if (/** @type {HTMLElement} */ (el).hidden) return true;
    return false;
  }

  /** Every option in the list, drawn or not. @returns {HTMLElement[]} */
  #all() { const list = this.list; return list ? /** @type {HTMLElement[]} */ ([...list.querySelectorAll('ui-option')]) : []; }

  /** The options shown, in order: not hidden by the author and kept by the filter. Reactive. @returns {HTMLElement[]} */
  get options() {
    const list = this.list, q = this.#query();
    if (!list) return [];
    return this.#all().filter((o) => !this.#hiddenByAuthor(o, list) && this.#matches(o, q));
  }

  /** The shown options a key may land on. */
  #enabled() { return this.options.filter((o) => !this.#off(o)); }

  /** What an agent may choose among: the options shown. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.options.map((o) => ({ value: this.#valueOf(o), label: this.#labelOf(o), ...(this.#off(o) && { disabled: true }) })); }

  /** A combobox that leaves the document is closed: the browser hides a removed popover with no toggle event. */
  disconnectedCallback() { this.#open.value = false; this.#composing.value = false; super.disconnectedCallback(); }

  /** Whether the list is drawn in the page, not as a popup. */
  get #embedded() { return !!(/** @type {any} */ (this).embedded); }

  /** Whether the list is showing: an embedded one while open, a popup while the browser shows it. @param {HTMLElement} list */
  #showing(list) { return this.#embedded ? this.#open.peek() : list.matches(':popover-open'); }

  /** The record follows the live state: a list hidden by the page or the browser (removed, hidePopover()) is closed here too. */
  #live() { if (this.#open.peek() && !this.#embedded && !this.list?.matches(':popover-open')) this.#open.value = false; }

  /** Opens with `option` active, or none, when an option is shown; never disabled or readonly. @param {HTMLElement | null} option */
  #openAt(option) {
    if (!this.editable || !this.options.length) return;
    this.#active.value = option;
    if (this.#open.peek()) { if (option) this.#reveal(option); return; }
    this.#open.value = true;
  }

  /** Makes `option` the active one and scrolls the list to show it. @param {HTMLElement} option */
  #moveTo(option) { this.#active.value = option; this.#reveal(option); }

  /** Scrolls the list, and only the list, so that `option` lies inside it with the padding kept clear. @param {HTMLElement} option */
  #reveal(option) {
    const list = this.list;
    if (!list || !this.#showing(list)) return;
    const pad = parseFloat(getComputedStyle(list).paddingTop) || 0, box = list.getBoundingClientRect(), row = option.getBoundingClientRect();
    const top = box.top + list.clientTop + pad, bottom = box.top + list.clientTop + list.clientHeight - pad;
    if (row.top < top) list.scrollTop += row.top - top;
    else if (row.bottom > bottom) list.scrollTop += row.bottom - bottom;
  }

  /** Chooses an option: the list closes, then its value is proposed as the text (not when readonly). @param {HTMLElement} option @param {Event} [event] */
  #choose(option, event) {
    if (this.isDisabled || this.#off(option)) return;
    const v = this.#valueOf(option);
    this.#open.value = false;
    if (!this.editable) return;
    this.proposeText(v, { reason: 'item-press', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: v } });
  }

  /** Names the list, or the chevron, from the element's own name, as the text part has it: aria-labelledby, else aria-label (the APG example names
   *  its button with the combobox's label). A name the author wrote on it stays. @param {HTMLElement} list */
  #nameList(list) {
    if (!this.#named.has(list) && (list.hasAttribute('aria-label') || list.hasAttribute('aria-labelledby'))) return;
    const part = this.textPart;
    const by = part.getAttribute('aria-labelledby') || null, text = by ? null : part.getAttribute('aria-label') || null;
    put(list, 'aria-labelledby', by);
    put(list, 'aria-label', text);
    this.#named.add(list);
  }

  /** The text part's input event whose edit the change path refused: its text is put back, so the list does not open. @type {Event | null} */
  #refused = null;

  /** @param {string} value @param {Parameters<UITextElement['proposeText']>[1]} options */
  proposeText(value, options) {
    const done = super.proposeText(value, options);
    this.#refused = !done && options.event?.type === 'input' && value !== /** @type {any} */ (this).value ? options.event : null;
    return done;
  }

  /** After a user edit or a composition: the first shown enabled option is active (none with empty text), and the list is open exactly when an
   *  option is shown. A refused edit changes nothing. @param {Event} event */
  #edited(event) {
    if (event === this.#refused) { this.#refused = null; return; }
    if (!this.editable || this.#composing.peek()) return;
    const first = this.#query() ? this.#enabled()[0] ?? null : null;
    this.#active.value = first;
    this.#open.value = this.options.length > 0 && this.ownerDocument.activeElement === this.textPart;
    if (first) this.#reveal(first);
  }

  connected() {
    const self = /** @type {any} */ (this);
    const part = this.textPart;
    put(part, 'aria-autocomplete', 'list');
    const chevron = /** @type {HTMLElement} */ (this.ensurePart('chevron'));
    if (!chevron.firstChild) chevron.innerHTML = `<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="${CARET_UP_DOWN}"></path></svg>`;
    this.#nameList(chevron);
    const shown = this.computed(() => (this.#open.value && !this.isDisabled ? this.#active.value : null));
    this.provide(SelectContext, {
      isSelected: (option) => this.#valueOf(option) === self.value,
      active: shown,
      disabled: this.computed(() => this.isDisabled),
      pick: (option) => { const e = this.#click; this.#choose(option, e && e.eventPhase !== Event.NONE ? e : undefined); },
      // A popup's active option follows the keys only: a pointer moving over a row changes nothing. An embedded list's follows the pointer too.
      activate: (option, x, y, still) => {
        // As the select's: only a pointer that moved, to another point than the last it reported (a list drawn or scrolled under a still mouse is not a move).
        const moved = !still && (x !== this.#px || y !== this.#py);
        this.#px = x;
        this.#py = y;
        if (!moved || !this.#embedded || !this.#open.peek() || this.isDisabled || this.#off(option) || !this.options.includes(option)) return;
        if (this.#active.peek() !== option) this.#active.value = option;
      },
    });

    // The list's role, id, popover and name, and the text part's pointers to it.
    this.effect(() => {
      const list = this.list;
      if (list) {
        put(list, 'role', 'listbox');
        // An embedded list is no popover: the one this element wrote comes off (it upgraded before the embedded attribute was written).
        put(list, 'popover', this.#embedded ? (list.getAttribute('popover') === 'manual' ? null : list.getAttribute('popover')) : 'manual');
        if (!list.id) list.id = `ui-combobox-list-${++serial}`;
        this.#nameList(list);
      }
      put(part, 'aria-controls', list ? list.id : null);
      put(chevron, 'aria-controls', list ? list.id : null);
    });
    this.effect(() => { this.state('embedded', this.#embedded); });
    this.effect(() => { put(part, 'aria-expanded', String(this.#open.value)); put(chevron, 'aria-expanded', String(this.#open.value)); this.state('open', this.#open.value); });
    this.effect(() => { const a = shown.value, onList = this.#listFocused.value; put(part, 'aria-activedescendant', a?.id && !onList ? a.id : null); });
    // An embedded list takes focus (by script, or by a layer's Tab): its own aria-activedescendant names the active option while it has focus.
    this.effect(() => {
      const list = this.list, embedded = this.#embedded, a = shown.value, onList = this.#listFocused.value;
      if (!list) return;
      if (embedded && !list.hasAttribute('tabindex')) list.setAttribute('tabindex', '-1');
      put(list, 'aria-activedescendant', embedded && onList && a?.id ? a.id : null);
    });

    // The filter, written as `hidden` on the options it leaves out; only what this element hid is shown again.
    this.effect(() => {
      const list = this.list, q = this.#query();
      if (!list) return;
      for (const o of this.#all()) {
        const keep = this.#matches(o, q);
        if (keep && this.#mine.has(o)) { this.#mine.delete(o); o.hidden = false; }
        else if (!keep && !o.hidden) { this.#mine.add(o); o.hidden = true; }
      }
    });
    this.effect(() => () => { for (const o of this.#all()) if (this.#mine.has(o)) { this.#mine.delete(o); o.hidden = false; } });

    // Closed while disabled or readonly, or when no option is shown; an active option that left, was hidden or became disabled is dropped.
    // An embedded list that has focus when it goes (every option hidden, or the field made read-only) would take focus to the body with it
    // (it is display: none once closed): focus goes back to the text part, which the list had it from.
    this.effect(() => {
      if (!this.#open.value || (this.editable && this.options.length)) return;
      this.#open.value = false;
      untracked(() => { const list = this.list; if (this.#embedded && list && list.contains(this.ownerDocument.activeElement)) part.focus(); });
    });
    this.effect(() => {
      const active = this.#active.value, options = this.options;
      if (active && (!options.includes(active) || this.#off(active))) this.#active.value = null;
    });

    const observer = new MutationObserver((records) => { if (records.some((r) => r.target !== part && !part.contains(r.target))) this.#tick.value++; });
    observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled', 'hidden', 'data-part'] });
    const names = new MutationObserver(() => { const list = this.list; if (list) this.#nameList(list); this.#nameList(chevron); });
    names.observe(part, { attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] });
    this.effect(() => () => { observer.disconnect(); names.disconnect(); });

    // Open: the list in the top layer, anchored under the box, and one layer of the document's stack (Escape, a press outside, focus leaving).
    // Embedded: the list is drawn where it is (CSS shows it by the state open), and the element only shows the active option.
    this.effect(() => {
      if (!this.#open.value) return;
      const embedded = this.#embedded;
      return untracked(() => {
        const list = this.list;
        if (!list) { this.#open.value = false; return; }
        this.#nameList(list);
        if (embedded) {
          const active = this.#active.peek();
          if (active) this.#reveal(active);
          return () => { this.#active.value = null; };
        }
        const release = anchorPopup(list, this);
        this.hold(showPopup(list).catch(() => {}));
        if (!list.matches(':popover-open')) { release(); this.#open.value = false; return; }
        stepWidth(list);
        const active = this.#active.peek();
        if (active) this.#reveal(active);
        const undismiss = dismissable(list, { anchor: this, onDismiss: () => { this.#open.value = false; } });
        return () => {
          undismiss();
          this.#active.value = null;
          if (list.matches(':popover-open')) list.hidePopover();
          release();
        };
      });
    });
    // The browser or the page hid the list: the record follows the live state, never event.newState.
    this.listen(this, 'toggle', (/** @type {Event} */ event) => { if (event.target === this.list) this.#live(); }, { capture: true });

    this.listen(this, 'click', (event) => { this.#click = event; }, { capture: true });
    // Focus on an embedded list: the first shown enabled option is active when none is.
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => {
      if (!this.#embedded || event.target !== this.list) return;
      this.#listFocused.value = true;
      if (!this.#open.peek()) this.#openAt(null);
      // A microtask later, and only if focus stayed: a dialog's showModal() focuses the list on its way to the text (it is the first focusable child), which is no arrival.
      const list = this.list;
      queueMicrotask(() => {
        if (this.ownerDocument.activeElement !== list || this.#active.peek()) return;
        const first = this.#enabled()[0];
        if (first) this.#moveTo(first);
      });
    });
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => { if (event.target === this.list) this.#listFocused.value = false; });
    // The keys of an embedded list with focus.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const list = this.list;
      if (!this.#embedded || !list || event.target !== list || event.defaultPrevented || this.isDisabled || event.isComposing) return;
      const key = event.key, on = this.#enabled(), active = this.#active.peek();
      if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        // Printable: focus goes to the text, caret at the end, before the browser's default inserts the character there.
        if (this.editable) this.focus();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
        event.preventDefault();
        if (!on.length) return;
        if (!this.#open.peek()) this.#openAt(null);
        const at = active ? on.indexOf(active) : -1;
        const next = key === 'Home' ? on[0] : key === 'End' ? on[on.length - 1] : key === 'ArrowDown' ? on[(at + 1) % on.length] : on[at <= 0 ? on.length - 1 : at - 1];
        this.#moveTo(next);
        return;
      }
      if (key === 'Enter') { event.preventDefault(); if (active && this.#open.peek()) { this.#choose(active, event); this.focus(); } return; }
      if (key === 'Escape') { event.preventDefault(); this.#open.value = false; this.focus(); }
    });

    // A press in the list keeps the focus in the text; a press elsewhere in the box focuses the text and opens the list.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.button !== 0) return;
      const target = /** @type {Node} */ (event.target);
      if (this.list?.contains(target)) { event.preventDefault(); return; }
      if (this.isDisabled) return;
      if (target !== part) { event.preventDefault(); this.focus(); }
    });
    // A press on the chevron opens or closes the list; anywhere else in the box it opens it.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (this.isDisabled || this.list?.contains(/** @type {Node} */ (event.target))) return;
      this.#live();
      if (chevron.contains(/** @type {Node} */ (event.target)) && this.#open.peek()) { this.#open.value = false; return; }
      if (!this.#open.peek()) this.#openAt(null);
    });

    // Typing: the text part's own input is the user's edits only (the base stops it from leaving the part, not from this listener).
    this.listen(part, 'input', (/** @type {Event} */ event) => this.#edited(event));
    this.listen(part, 'compositionstart', () => { this.#frozen.value = self.value; this.#composing.value = true; });
    // After the base's own compositionend, which has written what was composed.
    this.listen(part, 'compositionend', (/** @type {Event} */ event) => { this.#composing.value = false; this.#edited(event); });

    this.listen(part, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') this.#held = false; });
    this.listen(part, 'blur', () => { this.#held = false; });
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || this.isDisabled || event.isComposing || event.keyCode === 229 || this.#composing.peek()) return;
      if (event.ctrlKey || event.metaKey) return;
      this.#live();
      const open = this.#open.peek(), key = event.key, active = this.#active.peek();
      if (key === 'Enter' && this.#held) { event.preventDefault(); return; }
      if (event.altKey) {
        if (key === 'ArrowDown') { event.preventDefault(); if (!open) this.#openAt(null); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); this.#open.value = false; }
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        const on = this.#enabled();
        if (!on.length) return;
        const down = key === 'ArrowDown';
        if (!open) { this.#openAt(down ? on[0] : on[on.length - 1]); return; }
        const at = active ? on.indexOf(active) : -1;
        this.#moveTo(down ? on[(at + 1) % on.length] : on[at <= 0 ? on.length - 1 : at - 1]);
        return;
      }
      if (key === 'Enter') {
        if (!open) return;
        // Open: Enter is the list's. It chooses the active option, or with none only closes the list: no commit, no submit, and its repeats are swallowed.
        event.preventDefault();
        this.#held = true;
        if (active) this.#choose(active, event);
        else this.#open.value = false;
        return;
      }
      // Escape: an open popup took it already (dismissable, in the capture phase). An open embedded list closes here. Closed, it is left alone: the text stays.
      if (key === 'Escape' && open && this.#embedded) { event.preventDefault(); this.#open.value = false; return; }
      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') this.#active.value = null;
    });
  }
}
