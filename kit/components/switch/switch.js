// @ts-check
/**
 * <ui-switch name="public">Public profile</ui-switch>
 * The track is one mark tall; Enter toggles it as well as Space.
 */
import { css, define, html } from '../../core/index.js';
import { UIToggleElement } from '../toggle/toggle.js';

export class UISwitch extends UIToggleElement {
  static role = 'switch';
  static styles = css`
    .track { display: flex; align-items: center; width: var(--switch-width); height: var(--mark); padding: calc(2 * var(--border));
      border-radius: calc(var(--mark) / 2); background: var(--color-track); transition: background 0.12s; }
    .thumb { width: var(--switch-thumb); height: var(--switch-thumb); border-radius: 50%; background: var(--color-bench); transition: translate 0.12s; }
    :host(:state(checked)) .track { background: var(--color-accent); }
    :host(:state(checked)) .thumb { translate: calc(var(--switch-width) - var(--mark)) 0; }
    @media (prefers-reduced-motion: reduce) { .track, .thumb { transition: none; } }
  `;
  render() {
    return html`<span class="box"><span class="track" part="track"><span class="thumb"></span></span></span><slot></slot>`;
  }
}
define('ui-switch', UISwitch);
