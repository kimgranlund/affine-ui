// @ts-check
/**
 * <ui-option value="eu">Europe</ui-option>, inside the list part of a <ui-select>, or inside a <ui-listbox> (both through SelectContext, ./context.js).
 * It holds no state of its own: selected is whether it is the option the select's value names, active is whether the select
 * names it as the active option. It has role option, aria-selected and aria-disabled through its internals, and an id
 * if the author wrote none (the select's aria-activedescendant names it). A click asks the select to pick it and the
 * pointer moving over it (its position changed and the event carries movement, not just the list under it) asks to make it the active one; the select
 * refuses for a disabled option. It never moves or copies its children.
 * Its value is the value attribute or property; with neither it is its label (its text, trimmed, whitespace collapsed), as a native
 * option's is, and follows the text. To give it an empty value, write value="" (or set the property to '').
 * An end part, a direct child marked data-part="end" (a shortcut in a kbd, a quiet note), sits at the row's end. It is not the label:
 * `label`, the value taken from the text and a combobox's filter leave it out, and the option writes aria-hidden="true" on it unless the
 * author wrote aria-hidden, so the option's accessible name is its label alone. With an end part the author also writes the label in a span marked
 * data-part="label", which ends in an ellipsis before the end part (bare text in a flex row has none); `label` then reads that span's text.
 * :state(icon-start) while it holds a ui-icon and :state(end) while it holds an end part, so its stylesheet lays out the ends as cells (D85).
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { SelectContext, optionLabel } from './context.js';

let serial = 0;

export class UIOption extends UIElement {
  static role = 'option';
  static props = { value: String, disabled: Boolean };

  /** Bumped when the option's text changes, so that a value taken from the text is read again. */
  #text = signal(0);

  /** Its text less an end part's, trimmed and collapsed. Reactive. */
  get label() { this.#text.value; return optionLabel(this); }

  /** The value attribute or property; else the option's label. Reactive. */
  get value() {
    this.#text.value;
    const own = this.prop('value').value;
    return own !== '' || this.hasAttribute('value') ? own : optionLabel(this);
  }
  set value(value) {
    const text = value == null ? '' : String(value);
    this._write('value', text);
    if (text === '' && !this.hasAttribute('value')) this.setAttribute('value', '');
  }

  connected() {
    const self = /** @type {any} */ (this);
    const select = this.consume(SelectContext);
    if (!this.id) this.id = `ui-option-${++serial}`;
    this.effect(() => {
      const api = select.value;
      const selected = !!api && api.isSelected(this);
      this.internals.ariaSelected = String(selected);
      this.internals.ariaDisabled = self.disabled ? 'true' : null;
      this.state('selected', selected);
      this.state('active', !!api && api.active.value === this);
      this.state('disabled', self.disabled);
    });
    this.listen(this, 'click', () => { select.peek()?.pick(this); });
    this.listen(this, 'pointermove', (/** @type {PointerEvent} */ event) => { select.peek()?.activate(this, event.clientX, event.clientY, event.pointerType === 'mouse' && event.movementX === 0 && event.movementY === 0); });
    // The end part is drawn and not named: aria-hidden unless the author wrote one. Looked up at each change of the children.
    this.effect(() => {
      this.#text.value;
      const end = this.querySelector(':scope > [data-part="end"]');
      if (end && !end.hasAttribute('aria-hidden')) end.setAttribute('aria-hidden', 'true');
    });
    // Which ends hold something (D85): :state(icon-start) while a ui-icon is a child, :state(end) while an end part is. One effect, one state each.
    this.effect(() => { this.#text.value; this.state('icon-start', !!this.querySelector(':scope > ui-icon')); });
    this.effect(() => { this.#text.value; this.state('end', !!this.querySelector(':scope > [data-part="end"]')); });
    const watch = new MutationObserver(() => { this.#text.value++; });
    watch.observe(this, { childList: true, subtree: true, characterData: true });
    this.effect(() => () => watch.disconnect());
  }
}
