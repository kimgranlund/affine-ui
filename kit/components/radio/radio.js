// @ts-check
/**
 * <ui-radio value="team">Team</ui-radio>, inside a <ui-radio-group>.
 * It holds no state of its own: checked is whether the group's value equals its own.
 */
import { UIElement, css, define, html } from '../../core/index.js';
import { focusable } from '../shared.js';
import { RadioContext } from '../radio-group/radio-group.js';

export class UIRadio extends UIElement {
  static role = 'radio';
  static props = { value: String, disabled: Boolean };
  static styles = [focusable, css`
    :host { display: inline-flex; align-items: center; gap: var(--gutter); min-height: var(--slot); cursor: pointer; border-radius: var(--nested-radius); -webkit-user-select: none; user-select: none; }
    :host([disabled]) { opacity: 0.45; pointer-events: none; }
    .box { display: flex; align-items: center; justify-content: center; flex: none; width: var(--slot); height: var(--slot); }
    .mark { display: flex; align-items: center; justify-content: center; width: var(--mark); height: var(--mark); border: var(--border) solid var(--color-ink); border-radius: 50%; background: var(--color-paper); }
    .dot { width: calc(var(--mark) / 2 - var(--border)); height: calc(var(--mark) / 2 - var(--border)); border-radius: 50%; background: transparent; }
    :host(:state(checked)) .mark { background: var(--color-accent); border-color: var(--color-accent); }
    :host(:state(checked)) .dot { background: var(--color-on-accent); }
  `];

  connected() {
    const self = /** @type {any} */ (this);
    const group = this.consume(RadioContext);
    this.effect(() => {
      const checked = !!group.value && group.value.value.value === self.value;
      this.internals.ariaChecked = String(checked);
      this.state('checked', checked);
      this.state('disabled', !!group.value?.disabled.value);
    });
    this.listen(this, 'click', () => { if (!self.disabled) group.value?.select(self.value); });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => { if (e.key === ' ') { e.preventDefault(); this.click(); } });
  }

  render() { return html`<span class="box"><span class="mark" part="mark"><span class="dot"></span></span></span><slot></slot>`; }
}
define('ui-radio', UIRadio);
