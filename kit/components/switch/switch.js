// @ts-check
/**
 * <ui-switch name="public">Public profile</ui-switch>
 * The track is one mark tall; Enter toggles it as well as Space.
 * The element creates the track (data-part="track") before the label the author wrote; the thumb is drawn by the stylesheet.
 */
import { UIToggleElement } from '../toggle/toggle.js';

export class UISwitch extends UIToggleElement {
  static role = 'switch';
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); the actions are UIToggleElement's. */
  static agent = Object.freeze({ component: 'switch', key: 'checked', state: Object.freeze(['required']), actions: Object.freeze(['setChecked', 'toggle']) });
  static parts = { track: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  connected() {
    super.connected();
    this.ensurePart('track');
  }
}
