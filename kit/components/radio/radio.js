// @ts-check
/**
 * <ui-radio value="team">Team</ui-radio>, inside a <ui-radio-group>.
 * It holds no state of its own: checked is whether the group's value equals its own.
 * The element creates the mark (data-part="mark") before the label the author wrote.
 */
import { UIElement, define } from '../../core/index.js';
import { press } from '../shared.js';
import { RadioContext } from '../radio-group/radio-group.js';

export class UIRadio extends UIElement {
  static role = 'radio';
  static props = { value: String, disabled: Boolean };
  static parts = { mark: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  connected() {
    const self = /** @type {any} */ (this);
    const group = this.consume(RadioContext);
    this.ensurePart('mark');
    this.use(press, { disabled: () => self.disabled || !!group.value?.disabled.value, enter: false });
    this.effect(() => {
      const checked = !!group.value && group.value.value.value === self.value;
      this.internals.ariaChecked = String(checked);
      this.state('checked', checked);
      this.state('disabled', self.disabled || !!group.value?.disabled.value);
    });
    this.listen(this, 'click', () => { if (!self.disabled) group.value?.select(self.value); });
  }
}
define('ui-radio', UIRadio);
