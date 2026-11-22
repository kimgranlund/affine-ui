// @ts-check
/**
 * <ui-option value="eu">Europe</ui-option>, inside the list part of a <ui-select>.
 * It holds no state of its own: selected is whether the select's value equals its own, active is whether the select
 * names it as the active option. It has role option, aria-selected and aria-disabled through its internals, and an id
 * if the author wrote none (the select's aria-activedescendant names it). A click asks the select to pick it and the
 * pointer moving over it asks to make it the active one; the select refuses for a disabled option. It never moves or copies its children.
 */
import { UIElement, define } from '../../core/index.js';
import { SelectContext } from '../select/select.js';

let serial = 0;

export class UIOption extends UIElement {
  static role = 'option';
  static props = { value: String, disabled: Boolean };

  connected() {
    const self = /** @type {any} */ (this);
    const select = this.consume(SelectContext);
    if (!this.id) this.id = `ui-option-${++serial}`;
    this.effect(() => {
      const api = select.value;
      const selected = !!api && api.value.value === self.value;
      this.internals.ariaSelected = String(selected);
      this.internals.ariaDisabled = self.disabled ? 'true' : null;
      this.state('selected', selected);
      this.state('active', !!api && api.active.value === this);
      this.state('disabled', self.disabled);
    });
    this.listen(this, 'click', () => { select.peek()?.pick(this); });
    this.listen(this, 'pointermove', () => { select.peek()?.activate(this); });
  }
}
define('ui-option', UIOption);
