// @ts-check
/**
 * <ui-listbox name="region" aria-label="Region" value="eu">
 *   <ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option>
 * </ui-listbox>
 * The element is the listbox (the WAI-ARIA listbox pattern): form-associated, role listbox, one tab stop, always shown. The
 * author writes ui-option elements inside it, at any depth (in a div with role group, say), and nothing is moved or copied.
 * A group may start with a label, a child marked data-part="label" (L-440, as ui-menu's D166): set as a kicker, not an option (not in the keys, typeahead, value
 * or items()), and it names its group (aria-labelledby, written here unless the author named the group with aria-label or aria-labelledby, and taken back when the label leaves).
 * Focus stays on the element and the active option is named by aria-activedescendant (roving, active mode, ../../core/roving.js);
 * options take no focus. The options read it through SelectContext (../option/context.js), as they read a ui-select.
 *
 * Selection is by value. `values` is the values of the selected options, in option order, each once (a frozen array); `value` is the
 * first of them, or '' when none is selected. Both are properties only, never written to the DOM. What is kept is a list of values:
 * a value no option has is kept but not read, so an option that arrives later with it is selected, and an option that leaves takes
 * its value out of what `values` reads (it is back if the option comes back). Two options with one value are selected together.
 * The value attribute (`defaultValue`) names the one value selected until the first write, again at a form reset and when the attribute
 * changes; without it nothing is selected. Single mode reads only the first selected value in option order.
 *
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js): key `value` in single mode, `values` (an
 * array) with `multiple`.
 *   single: an arrow, Page, Home, End or a typed key moves the active option and selects it (reason `list-navigation`); Space selects
 *           the active option and a click selects the clicked one (reason `item-press`). A refusal leaves the selection; the active option moves.
 *   multiple: the keys above move the active option only; Space toggles it and a click toggles the clicked one (`item-press`); Shift
 *           with a move selects every enabled option from where it was to where it lands (`list-navigation`); Ctrl+A or Cmd+A selects
 *           every enabled option (`list-navigation`). Each keeps a kept value whose option is hidden or absent, as in ui-toggle-group.
 *   setValue(valueOrLabel)  an action, reason `imperative`: selects that option alone (by value, else by label ignoring case).
 *   setValues(list)         an action, reason `imperative`: selects the options the list names (each by value, else by label); in single
 *                           mode the first, and set the whole selection. Both return true if the selection changed, false when disabled, naming no enabled option, no change or refused.
 * A property write, a form reset, the value attribute and options coming or going fire nothing. `items()` lists the options for an agent.
 * The form gets the value (single), or one entry per selected value under `name` (multiple); nothing when none is selected. Required:
 * an empty `value` in single mode (none, or an option whose value is '', as in ui-select), none selected in multiple mode, is valueMissing.
 * An option whose value is '' is selected by a key, a click or value="" like any other; moving onto it from none fires nothing (the value reads '' either way).
 * An option that is hidden, or in a hidden element inside the listbox, is left out of the keys, the value and items().
 * The active option: on focus, where it was if it is still there and enabled, else the first selected enabled option, else the first
 * enabled one (focus by a key scrolls to it; focus by a press does not, so the click lands on the row pressed); then the keys move it (Down, Up, Page Down
 * and Page Up ten, Home, End, none wrap, all skip disabled options) and a click sets it. It is shown (:state(active) on the option) only
 * while the element has focus; an active option that leaves or becomes disabled is dropped. The list scrolls itself, never the page,
 * to show it. Typeahead: ../../core/typeahead.js. A disabled listbox, its own or a fieldset's, takes no key and no click.
 */
import { UIFormElement } from '../../core/form.js';
import { signal, untracked } from '../../core/signals.js';
import { roving, itemsOf, disabledOf } from '../../core/roving.js';
import { typeahead } from '../../core/typeahead.js';
import { reveal, fit, lengths } from '../../core/fit.js';
import { heldIn } from '../../core/change.js';
import { tabStop } from '../shared.js';
import { SelectContext, optionLabel } from '../option/context.js';

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };
/** @param {readonly string[]} a @param {readonly string[]} b */
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export class UIListbox extends UIFormElement {
  static role = 'listbox';
  static phrases = { selectItem: 'Please select an item in the list.' };
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    multiple: Boolean,
    flush: Boolean,
  };
  static resets = [];
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). In multiple mode the change key is `values`, listed under state. */
  static agent = Object.freeze({ component: 'listbox', key: 'value', state: Object.freeze(['values', 'multiple', 'required']), actions: Object.freeze(['setValue', 'setValues']), items: 'items' });

  /** The values written, or undefined to follow the value attribute. @type {import('../../core/signals.js').Signal<readonly string[] | undefined>} */
  #chosen = signal(/** @type {readonly string[] | undefined} */ (undefined));
  /** @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));
  #focused = signal(false);
  /** Bumped when an option is added, removed, relabelled, disabled, hidden or given a value. */
  #tick = signal(0);
  /** The last click that reached the listbox, heard in capture: an option's click passes no event to pick. @type {Event | undefined} */
  #click;

  /** The options that are drawn, in order: one that is hidden, or in a hidden element inside the listbox, is left out of the keys, the value and items(). Reactive. @returns {HTMLElement[]} */
  get options() { this.#tick.value; return itemsOf(this, 'ui-option'); }

  /** A listbox that leaves the document has no focus: one appended again shows no active option until it is focused. */
  disconnectedCallback() { this.#focused.value = false; super.disconnectedCallback(); }

  /** @param {HTMLElement} option An option not upgraded yet reads its value attribute, else its text. */
  #valueOf(option) { const own = /** @type {any} */ (option).value; return own !== undefined ? own : option.getAttribute('value') ?? this.#labelOf(option); }
  /** @param {HTMLElement} option */
  #labelOf(option) { return optionLabel(option); }
  /** @param {HTMLElement} option */
  #off(option) { return disabledOf(option); }

  /** What is kept: the values written, else the value attribute's one value, else none. Reactive. @returns {readonly string[]} */
  #kept() {
    const chosen = this.#chosen.value;
    if (chosen) return chosen;
    const self = /** @type {any} */ (this);
    return self.defaultValue !== '' || this.hasAttribute('value') ? [self.defaultValue] : [];
  }

  /** The values of the selected options, in option order, each once; in single mode at most one. Reactive. @returns {readonly string[]} */
  get values() {
    const kept = this.#kept(), out = [];
    for (const o of this.options) { const v = this.#valueOf(o); if (kept.includes(v) && !out.includes(v)) out.push(v); }
    return Object.freeze(/** @type {any} */ (this).multiple ? out : out.slice(0, 1));
  }
  set values(list) {
    this.#store([...(list ?? [])].map(String));
    this.publish();
  }

  /** Stores a chosen list, keeping the stored one when its contents are equal: a write of what is already chosen notifies nobody, so a signal bound to this property settles (a fresh list each time looped to the 100-round error on a value no child matches). @param {readonly string[]} list */
  #store(list) { const now = this.#chosen.peek(); if (!now || !same(now, list)) this.#chosen.value = Object.freeze(list); }

  /** The first selected value, or ''. Reactive. */
  get value() { return this.values[0] ?? ''; }
  set value(value) {
    const text = value == null ? '' : String(value);
    // '' is a value like any other, as in ui-select: it selects an option whose value is '', and with none, nothing reads.
    this.#store([text]);
    this.publish();
  }

  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute === 'value' && before !== text) this.#chosen.value = undefined;
  }

  formResetCallback() { this.#chosen.value = undefined; super.formResetCallback(); }

  /** @returns {string | FormData | null} */
  formValue() {
    const self = /** @type {any} */ (this), values = this.values;
    if (!values.length) return null;
    if (!self.multiple) return values[0];
    const data = new FormData();
    if (self.name) for (const v of values) data.append(self.name, v);
    return data;
  }

  problem() {
    // As in ui-select, an empty value is missing in single mode, the selected option whose value is '' included.
    const self = /** @type {any} */ (this);
    return self.required && (self.multiple ? !this.values.length : this.value === '') ? { flags: { valueMissing: true }, message: this.phrase('selectItem') } : null;
  }

  /** @param {string | File | FormData | null} state */
  restore(state) {
    if (typeof state === 'string') this.value = state;
    else if (state instanceof FormData) this.values = /** @type {string[]} */ (state.getAll(/** @type {any} */ (this).name).filter((v) => typeof v === 'string'));
  }

  /** Proposes a new selection, put in option order: key `value` in single mode, `values` with multiple. @param {string[]} list @param {string} reason @param {Event} [event] */
  #propose(list, reason, event) {
    if (this.isDisabled) return false;
    const order = this.options.map((o) => this.#valueOf(o)).filter((v, i, all) => all.indexOf(v) === i && list.includes(v));
    if (!/** @type {any} */ (this).multiple) {
      const next = order[0];
      // The value it would read is the one it reads ('' for none, and an option whose value is ''): the write still makes the
      // selection, as a ui-select's pick of the same option does, and nothing is proposed.
      if (next === undefined ? this.value === '' : next === this.value) {
        const want = next === undefined ? [] : [next];
        if (!same(want, this.values)) this.values = want;
        return false;
      }
      return this.proposeChange('value', next ?? '', { reason: /** @type {any} */ (reason), event, write: (v) => { this.values = next === undefined ? [] : [v]; } });
    }
    const next = Object.freeze(order);
    if (same(next, this.values)) return false;
    // A person's change (a click, a key) keeps the values it did not touch whose option is hidden or absent, as in ui-toggle-group; a write
    // by a script or an agent sets the whole selection.
    const write = reason === 'imperative' ? undefined : () => { const drawn = new Set(this.options.map((o) => this.#valueOf(o))); this.#chosen.value = Object.freeze([...this.#kept().filter((v) => !drawn.has(v)), ...next]); };
    return this.proposeChange('values', next, { reason: /** @type {any} */ (reason), event, write });
  }

  /** The option a value or a label names (a value first, a label ignoring case after), or null. @param {string} text */
  #find(text) {
    const options = this.options, want = String(text).trim().toLowerCase();
    return options.find((o) => this.#valueOf(o) === String(text)) ?? options.find((o) => this.#labelOf(o).toLowerCase() === want) ?? null;
  }

  /** An action: selects the one option a value or a label names. @param {string} text @returns {boolean} True if the selection changed. */
  setValue(text) {
    const option = this.#find(text);
    if (!option || this.#off(option)) return false;
    return this.#propose([this.#valueOf(option)], 'imperative');
  }

  /** An action: selects the options a list of values or labels names; disabled and unknown ones are left out. @param {string[]} list @returns {boolean} */
  setValues(list) {
    const found = [...(list ?? [])].map((t) => this.#find(t)).filter((o) => o && !this.#off(o)).map((o) => this.#valueOf(/** @type {HTMLElement} */ (o)));
    if (!found.length && list?.length) return false;
    return this.#propose(found, 'imperative');
  }

  /** What an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.options.map((o) => ({ value: this.#valueOf(o), label: this.#labelOf(o), ...(this.#off(o) && { disabled: true }) })); }

  /** A click on an option: single mode selects it, multiple toggles it. @param {HTMLElement} option @param {Event} [event] */
  #pick(option, event) {
    if (this.isDisabled || this.#off(option)) return;
    this.#active.value = option;
    this.#reveal(option);
    const v = this.#valueOf(option), now = this.values;
    if (!/** @type {any} */ (this).multiple) { this.#propose([v], 'item-press', event); return; }
    this.#propose(now.includes(v) ? now.filter((x) => x !== v) : [...now, v], 'item-press', event);
  }

  /** The active option moved by a key: shown, and in single mode selected; with Shift in multiple mode the range from `from` is added. @param {HTMLElement} to @param {KeyboardEvent} event @param {boolean} [extend] */
  #moveTo(to, event, extend = false) {
    const from = this.#active.peek();
    this.#active.value = to;
    this.#reveal(to);
    const self = /** @type {any} */ (this);
    if (!self.multiple) { this.#propose([this.#valueOf(to)], 'list-navigation', event); return; }
    if (!extend || !event.shiftKey) return;
    const all = this.options, a = from ? all.indexOf(from) : all.indexOf(to), b = all.indexOf(to);
    const range = all.slice(Math.min(a, b), Math.max(a, b) + 1).filter((o) => !this.#off(o)).map((o) => this.#valueOf(o));
    this.#propose([...this.values, ...range], 'list-navigation', event);
  }

  /** Scrolls the list, and only the list, by the least that shows `option` with the list's padding kept clear (core/fit.js reveal). @param {HTMLElement} option */
  #reveal(option) { reveal(option, { box: this, axis: 'y', clear: 'padding' }); }

  connected() {
    const self = /** @type {any} */ (this);
    const chosen = this.computed(() => new Set(this.values));
    const shown = this.computed(() => (this.#focused.value && !this.isDisabled ? this.#active.value : null));
    this.provide(SelectContext, {
      isSelected: (option) => chosen.value.has(this.#valueOf(option)),
      active: shown,
      disabled: this.computed(() => this.isDisabled),
      pick: (option) => { const e = this.#click; this.#pick(option, e && e.eventPhase !== Event.NONE ? e : undefined); },
      // A listbox's active option follows the keys and clicks only: hovering moves nothing.
      activate: () => {},
    });

    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => { this.internals.ariaMultiSelectable = self.multiple ? 'true' : null; });
    this.effect(() => { this.internals.ariaRequired = self.required ? 'true' : null; });
    this.effect(() => this.publish());
    this.effect(() => { const a = shown.value; put(this, 'aria-activedescendant', a?.id ? a.id : null); });
    // An active option that left, was hidden or became disabled is dropped.
    this.effect(() => {
      const active = this.#active.value, options = this.options;
      if (active && (!options.includes(active) || this.#off(active))) this.#active.value = null;
    });

    this.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled', 'hidden', 'class', 'style'] }, undefined, { count: this.#tick });

    // A group's label names it (L-440, as ui-menu's D166), unless the author named the group; the name is taken back when the label leaves.
    const named = new WeakMap();
    const nameGroups = () => {
      for (const group of this.querySelectorAll('[role="group"]')) {
        if (group.closest('ui-listbox') !== this) continue;
        const label = group.querySelector(':scope > [data-part="label"]'), ours = named.get(group);
        if (label && !group.hasAttribute('aria-label') && (!group.hasAttribute('aria-labelledby') || ours)) {
          if (!label.id) label.id = `ui-listbox-label-${++serial}`;
          put(group, 'aria-labelledby', label.id); named.set(group, label.id);
        } else if (ours && !label) { if (group.getAttribute('aria-labelledby') === ours) group.removeAttribute('aria-labelledby'); named.delete(group); }
      }
    };
    this.effect(() => { nameGroups(); });
    this.observe(this, { childList: true, subtree: true }, nameGroups);

    // Its width is its widest row's at the selected weight, selected or not, so a pick never widens it: read at width max-content, uncapped, with
    // every row at that weight (the listbox's own font-weight, which an unselected row inherits), the declarations put back before the read
    // returns, so the width it writes never feeds the read. Written inline as its private --_listbox-width, which listbox.css makes its width (max-width still
    // caps it); not a channel, which an ancestor popup's value would reach by inheritance. A page's --listbox-width wins: then nothing is written.
    // fit (../../core/fit.js): no verdict while it has no box; read again on a row added, removed, retexted or hidden, `flush` set or taken away, a size change and a font load.
    // A style attribute below it counts as a signal, not as fit's mutation: its own style attribute is the read's declarations, which would read again forever.
    // Its own style attribute counts only when a page changed --listbox-width in it.
    const restyle = signal(0);
    let pageWidth = this.style.getPropertyValue('--listbox-width');
    this.observe(this, { attributes: true, subtree: true, attributeFilter: ['style'] }, (records) => {
      const own = this.style.getPropertyValue('--listbox-width'), mine = own !== pageWidth;
      pageWidth = own;
      if (mine || records.some((r) => r.target !== this)) restyle.value++;
    });
    this.use(fit, {
      mutations: { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'value', 'disabled', 'flush'] },
      when: () => restyle.value,
      read: () => {
        const style = this.style, option = this.querySelector('ui-option');
        const weight = option ? getComputedStyle(option).getPropertyValue('--_option-selected-font-weight').trim() : '';
        const keep = ['width', 'min-width', 'max-width', 'font-weight'].map((p) => /** @type {const} */ ([p, style.getPropertyValue(p), style.getPropertyPriority(p)]));
        style.setProperty('width', 'max-content', 'important');
        style.setProperty('min-width', '0px', 'important');
        style.setProperty('max-width', 'none', 'important');
        if (weight) style.setProperty('font-weight', weight, 'important');
        // The verdict: the width, or none where a page's --listbox-width sets it (read here, so a change of it is a new verdict).
        const page = getComputedStyle(this).getPropertyValue('--listbox-width').trim() !== '';
        try { const width = lengths(this)?.width; return width === undefined ? undefined : page ? 'page' : width; } finally { for (const [p, value, priority] of keep) { if (value) style.setProperty(p, value, priority); else style.removeProperty(p); } }
      },
      write: (/** @type {number | 'page'} */ width) => {
        const text = width === 'page' ? '' : `${width}px`;
        if (this.style.getPropertyValue('--_listbox-width') !== text) { if (text) this.style.setProperty('--_listbox-width', text); else this.style.removeProperty('--_listbox-width'); }
      },
    });

    const off = (/** @type {HTMLElement} */ o) => this.isDisabled || this.#off(o);
    this.use(roving, { items: () => untracked(() => this.options), mode: 'active', disabled: off,
      active: { get: () => this.#active.peek(), set: (to, event) => this.#moveTo(to, event, true) } });
    this.use(typeahead, { items: () => untracked(() => this.options), disabled: off, current: () => this.#active.peek(),
      label: (o) => this.#labelOf(o), onMatch: (o, event) => this.#moveTo(o, event) });

    this.listen(this, 'click', (event) => { this.#click = event; }, { capture: true });
    // Disabled, a press does not focus it (its tabindex is -1, which a click would still focus).
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.isDisabled) event.preventDefault(); });
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => {
      if (event.target !== this) return;
      this.#focused.value = true;
      if (this.isDisabled) return;
      const active = this.#active.peek(), options = this.options, on = options.filter((o) => !this.#off(o));
      if (active && on.includes(active)) return;
      const kept = this.values, start = on.find((o) => kept.includes(this.#valueOf(o))) ?? on[0] ?? null;
      this.#active.value = start;
      // Focus from a press leaves the scroll where it is: the click that follows lands on the row the press was on, and makes it active.
      if (start && !heldIn(this)) this.#reveal(start);
    });
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => { if (event.target === this) this.#focused.value = false; });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== this || event.defaultPrevented || event.altKey) return;
      const key = event.key;
      if (key === ' ' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (this.isDisabled || event.repeat) return;
        const active = this.#active.peek();
        if (active) this.#pick(active, event);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && key.toLowerCase() === 'a' && self.multiple) {
        event.preventDefault();
        if (this.isDisabled) return;
        this.#propose([...this.values, ...this.options.filter((o) => !this.#off(o)).map((o) => this.#valueOf(o))], 'list-navigation', event);
      }
    });
  }
}
