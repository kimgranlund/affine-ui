// @ts-check
/**
 * <ui-option value="eu">Europe</ui-option>, inside the list part of a <ui-select>, or inside a <ui-listbox> (both through SelectContext, ./context.js).
 * It holds no state of its own: selected is whether it is the option the select's value names, active is whether the select
 * names it as the active option. It has role option, aria-selected and aria-disabled through its internals, and an id
 * if the author wrote none (the select's aria-activedescendant names it). A click asks the select to pick it and the
 * pointer moving over it (its position changed and the event carries movement, not just the list under it) asks to make it the active one; the select
 * refuses for a disabled option. It never moves or copies its children.
 * Its value is the value attribute or property; with neither it is its text (trimmed, whitespace collapsed), as a native
 * option's is, and follows the text. To give it an empty value, write value="" (or set the property to '').
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { SelectContext } from './context.js';

let serial = 0;

export class UIOption extends UIElement {
  static role = 'option';
  static props = { value: String, disabled: Boolean };

  /** Bumped when the option's text changes, so that a value taken from the text is read again. */
  #text = signal(0);

  /** The value attribute or property; else the option's text. Reactive. */
  get value() {
    this.#text.value;
    const own = this.prop('value').value;
    return own !== '' || this.hasAttribute('value') ? own : (this.textContent ?? '').replace(/\s+/g, ' ').trim();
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
    const watch = new MutationObserver(() => { this.#text.value++; });
    watch.observe(this, { childList: true, subtree: true, characterData: true });
    this.effect(() => () => watch.disconnect());
  }
}
