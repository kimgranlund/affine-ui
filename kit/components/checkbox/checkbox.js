// @ts-check
/**
 * <ui-checkbox name="updates" checked>Email me updates</ui-checkbox>
 * The mark is F + 2 and sits in a slot-sized box, so its label lines up with text after an icon.
 */
import { css, define, html } from '../../core/index.js';
import { UIToggleElement } from '../toggle/toggle.js';
import { phosphor } from '../icon/icons-phosphor.js';

export class UICheckbox extends UIToggleElement {
  static role = 'checkbox';
  static styles = css`
    .box { width: var(--slot); }
    .mark { display: flex; align-items: center; justify-content: center; width: var(--mark); height: var(--mark);
      border: var(--border) solid var(--color-ink); border-radius: var(--mark-radius); background: var(--color-paper); color: transparent; }
    :host(:state(checked)) .mark { background: var(--color-accent); border-color: var(--color-accent); color: var(--color-on-accent); }
    svg { width: calc(var(--mark) - 4 * var(--border)); height: calc(var(--mark) - 4 * var(--border)); fill: currentColor; }
  `;
  render() {
    return html`<span class="box"><span class="mark" part="mark"><svg viewBox="0 0 256 256" aria-hidden="true"><path d=${phosphor.check}></path></svg></span></span><slot></slot>`;
  }
}
define('ui-checkbox', UICheckbox);
