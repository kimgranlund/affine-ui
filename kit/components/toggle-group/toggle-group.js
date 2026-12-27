// @ts-check
/**
 * <ui-toggle-group aria-label="Text style" multiple>
 *   <ui-button value="b" aria-label="Bold"><ui-icon name="text-b"></ui-icon></ui-button><ui-button value="i" aria-label="Italic"><ui-icon name="text-italic"></ui-icon></ui-button>
 * </ui-toggle-group>
 * A set of toggle buttons. The element has role group and holds ui-button elements the author writes, at any depth (not inside a nested
 * ui-toggle-group); nothing is moved or copied. It writes aria-pressed on each of them: "true" when its value is selected, else "false".
 * A button's value is its value attribute, else its trimmed text. It is one tab stop: focus moves among the buttons (roving, focus mode,
 * ../../core/roving.js): Right and Left, wrapping, Home and End, skipping disabled buttons; the tab stop is the button last focused, else the
 * first enabled one. With `orientation="vertical"` it is a column and Down and Up move, in place of Right and Left; role group takes no aria-orientation, so none
 * is written. Roving writes the buttons' tabindex. Inside a ui-toolbar the arrow keys and the tab stop are the toolbar's, shared with its other controls.
 *
 * Selection is by value, as in ui-listbox (../listbox/listbox.js): `values` is the selected values in button order, each once (a frozen array),
 * `value` its first or ''. Both are properties only. A value no button has is kept and not read; two buttons with one value press together.
 * The value attribute (`defaultValue`) names the one value selected until the first write, and again whenever the attribute changes.
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js): key `value` in single mode, `values` with `multiple`.
 *   a press (a click, Enter or Space on a button)  single: selects that button's value alone, or none if it was the one selected; multiple:
 *                                                   toggles it and keeps a kept value whose button is hidden or absent. Reason `press`, with the click. A refusal leaves aria-pressed as it was.
 *   setValue(valueOrLabel), setValues(list)         actions, reason `imperative`; as in ui-listbox.
 * A property write and the value attribute fire nothing. `disabled` makes every button disabled: the group writes `disabled` on each one that
 * has none, follows buttons added meanwhile, and takes off only its own when enabled again. items() lists the buttons for an agent.
 */
import { UIElement } from '../../core/element.js';
import { signal, untracked } from '../../core/signals.js';
import { roving, itemsOf, drawnIn, toolbarOf } from '../../core/roving.js';

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };
/** @param {readonly string[]} a @param {readonly string[]} b */
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export class UIToggleGroup extends UIElement {
  static role = 'group';
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    multiple: Boolean,
    disabled: Boolean,
    orientation: { type: String, values: ['horizontal', 'vertical'], default: 'horizontal' },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). In multiple mode the change key is `values`, listed under state. */
  static agent = Object.freeze({ component: 'toggle-group', key: 'value', state: Object.freeze(['values', 'multiple', 'disabled']), actions: Object.freeze(['setValue', 'setValues']), items: 'items' });

  /** The values written, or undefined to follow the value attribute. @type {import('../../core/signals.js').Signal<readonly string[] | undefined>} */
  #chosen = signal(/** @type {readonly string[] | undefined} */ (undefined));
  /** Bumped when a button is added, removed, relabelled, disabled, hidden or given a value. */
  #tick = signal(0);
  /** Whether it stands in a ui-toolbar, which then moves among its buttons; read at each connect, a move included. */
  #barred = signal(false);

  connectedCallback() { this.#barred.value = !!toolbarOf(this); super.connectedCallback(); }

  /** The buttons that are drawn, in order (not hidden, display: none or visibility: hidden, in no hidden element), in no nested toggle group. Reactive. @returns {HTMLElement[]} */
  get buttons() {
    this.#tick.value;
    return itemsOf(this, 'ui-button', 'ui-toggle-group');
  }

  /** @param {HTMLElement} button An upgraded button reads its value property, one not upgraded its attribute; with neither, its text. */
  #valueOf(button) { const own = /** @type {any} */ (button).value; return typeof own === 'string' && (own !== '' || button.hasAttribute('value')) ? own : button.getAttribute('value') ?? this.#labelOf(button); }
  /** @param {HTMLElement} button The text, else the aria-label. */
  #labelOf(button) { return (button.textContent ?? '').replace(/\s+/g, ' ').trim() || (button.getAttribute('aria-label') ?? ''); }
  /** @param {HTMLElement} button Disabled by its own attribute, a fieldset, or this group. */
  #off(button) { return this.disabled || /** @type {any} */ (button).isDisabled === true || button.hasAttribute('disabled'); }

  #kept() {
    const chosen = this.#chosen.value;
    if (chosen) return chosen;
    return this.defaultValue !== '' || this.hasAttribute('value') ? [this.defaultValue] : [];
  }

  /** The values of the selected buttons, in button order, each once; in single mode at most one. Reactive. @returns {readonly string[]} */
  get values() {
    const kept = this.#kept(), out = [];
    for (const b of this.buttons) { const v = this.#valueOf(b); if (kept.includes(v) && !out.includes(v)) out.push(v); }
    return Object.freeze(this.multiple ? out : out.slice(0, 1));
  }
  set values(list) { this.#store([...(list ?? [])].map(String)); }

  /** Stores a chosen list, keeping the stored one when its contents are equal: a write of what is already chosen notifies nobody, so a signal bound to this property settles (a fresh list each time looped to the 100-round error on a value no child matches). @param {readonly string[]} list */
  #store(list) { const now = this.#chosen.peek(); if (!now || !same(now, list)) this.#chosen.value = Object.freeze(list); }

  /** The first selected value, or ''. Reactive. */
  get value() { return this.values[0] ?? ''; }
  set value(value) { this.#store([value == null ? '' : String(value)]); }

  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute === 'value' && before !== text) this.#chosen.value = undefined;
  }

  /** Proposes a selection, put in button order: key `value` in single mode, `values` with multiple. @param {string[]} list @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] */
  #propose(list, reason, event) {
    if (this.disabled) return false;
    const order = this.buttons.map((b) => this.#valueOf(b)).filter((v, i, all) => all.indexOf(v) === i && list.includes(v));
    if (!this.multiple) {
      const next = order[0], want = next === undefined ? [] : [next];
      if (same(want, this.values)) return false;
      // The value it would read is the one it reads (a button whose value is '', against none): written with no event, as in ui-listbox.
      if ((next ?? '') === this.value) { this.values = want; return false; }
      return this.proposeChange('value', next ?? '', { reason, event, write: () => { this.values = want; } });
    }
    const next = Object.freeze(order);
    if (same(next, this.values)) return false;
    // A press keeps the values it did not touch whose button is hidden or absent; a write by a script or an agent sets the whole selection.
    const write = reason === 'press' ? () => { const drawn = new Set(this.buttons.map((b) => this.#valueOf(b))); this.#chosen.value = Object.freeze([...this.#kept().filter((v) => !drawn.has(v)), ...next]); } : undefined;
    return this.proposeChange('values', next, { reason, event, write });
  }

  /** The button a value or a label names (a value first, a label ignoring case after), or null. @param {string} text */
  #find(text) {
    const buttons = this.buttons, want = String(text).trim().toLowerCase();
    return buttons.find((b) => this.#valueOf(b) === String(text)) ?? buttons.find((b) => this.#labelOf(b).toLowerCase() === want) ?? null;
  }

  /** An action: selects the one button a value or a label names. @param {string} text @returns {boolean} True if the selection changed. */
  setValue(text) {
    const button = this.#find(text);
    if (!button || this.#off(button)) return false;
    return this.#propose([this.#valueOf(button)], 'imperative');
  }

  /** An action: selects the buttons a list of values or labels names; disabled and unknown ones are left out. @param {string[]} list @returns {boolean} */
  setValues(list) {
    const found = [...(list ?? [])].map((t) => this.#find(t)).filter((b) => b && !this.#off(b)).map((b) => this.#valueOf(/** @type {HTMLElement} */ (b)));
    if (!found.length && list?.length) return false;
    return this.#propose(found, 'imperative');
  }

  /** What an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.buttons.map((b) => ({ value: this.#valueOf(b), label: this.#labelOf(b), ...(this.#off(b) && { disabled: true }) })); }

  connected() {
    // aria-pressed on every button, from the selection.
    this.effect(() => {
      const chosen = new Set(this.values);
      for (const b of this.buttons) put(b, 'aria-pressed', String(chosen.has(this.#valueOf(b))));
    });

    // Disabled: every button is, as under a disabled fieldset. Only `disabled` the group wrote is taken off again.
    /** @type {Set<Element>} */
    const mine = new Set();
    const apply = () => {
      for (const b of this.querySelectorAll('ui-button')) if (b.parentElement?.closest('ui-toggle-group') === this && !b.hasAttribute('disabled')) { b.setAttribute('disabled', ''); mine.add(b); }
      for (const b of mine) if (!this.contains(b)) { b.removeAttribute('disabled'); mine.delete(b); }
    };
    this.effect(() => {
      if (!this.disabled) return;
      apply();
      return () => { for (const b of mine) b.removeAttribute('disabled'); mine.clear(); };
    });
    this.observe(this, { childList: true, subtree: true }, () => { if (this.disabled) apply(); });

    this.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled', 'hidden', 'aria-label'] }, undefined, { count: this.#tick });

    // Every button the group owns, an undrawn one named in `disabled`: no move lands on it and its tabindex is -1 (roving.js).
    // Inside a ui-toolbar the toolbar does this for them, with its other controls: a roving here would take the arrows first and wrap inside the group.
    // Which it is follows the group's place: a move within one task keeps the scope, so connected() does not run again (core/element.js).
    // The arrows follow `orientation`, which roving reads once: a change mounts it again.
    this.effect(() => {
      const { orientation } = this;
      if (this.#barred.value) return;
      return untracked(() => roving(this, { items: () => untracked(() => /** @type {HTMLElement[]} */ ([...this.querySelectorAll('ui-button')]).filter((b) => b.closest('ui-toggle-group') === this)), orientation, wrap: true, page: 0, release: true, disabled: (b) => this.#off(b) || !drawnIn(this, b) }));
    });

    // A press on a button: Enter and Space on a ui-button are clicks. A disabled button stops its own click before it bubbles here.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const b = /** @type {Element} */ (event.target).closest?.('ui-button');
      if (!b || this.disabled || !this.buttons.includes(/** @type {HTMLElement} */ (b)) || this.#off(/** @type {HTMLElement} */ (b))) return;
      const v = this.#valueOf(/** @type {HTMLElement} */ (b)), now = this.values;
      if (!this.multiple) this.#propose(now.includes(v) ? [] : [v], 'press', event);
      else this.#propose(now.includes(v) ? now.filter((x) => x !== v) : [...now, v], 'press', event);
    });
  }
}
