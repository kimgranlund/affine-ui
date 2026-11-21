// @ts-check
/**
 * <ui-join> <ui-input …></ui-input> <ui-button>Invite</ui-button> </ui-join>
 * Joined controls: they overlap by the border, and only the outer corners keep the control radius.
 */
import { UIElement, css, define, html } from '../../core/index.js';

export class UIJoin extends UIElement {
  static styles = css`
    :host { display: flex; min-width: 0; }
    ::slotted(*) { --radius-start: 0px; --radius-end: 0px; }
    ::slotted(:first-child) { --radius-start: var(--control-radius); }
    ::slotted(:last-child) { --radius-end: var(--control-radius); }
    ::slotted(:not(:first-child)) { margin-inline-start: calc(-1 * var(--border)); }
    ::slotted(ui-input), ::slotted(ui-number) { flex: 1 1 auto; }
  `;
  render() { return html`<slot></slot>`; }
}
define('ui-join', UIJoin);
