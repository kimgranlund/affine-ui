// @ts-check
/**
 * <ui-switch name="public">Public profile</ui-switch>
 * The track is one mark tall; Enter toggles it as well as Space.
 * The element creates the track (data-part="track") before the label the author wrote; the thumb is drawn by the stylesheet.
 */
import { define } from '../../core/index.js';
import { UIToggleElement } from '../toggle/toggle.js';

export class UISwitch extends UIToggleElement {
  static role = 'switch';
  static parts = { track: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  connected() {
    super.connected();
    this.ensurePart('track');
  }
}
define('ui-switch', UISwitch);
