// @ts-check
/**
 * <ui-checkbox name="updates" checked>Email me updates</ui-checkbox>
 * The mark is F + 2 and sits in a slot-sized box, so its label lines up with text after an icon.
 * The element creates the mark (data-part="mark") before the label the author wrote.
 */
import { define } from '../../core/index.js';
import { UIToggleElement } from '../toggle/toggle.js';
import { phosphor } from '../icon/icons-phosphor.js';

export class UICheckbox extends UIToggleElement {
  static role = 'checkbox';
  static parts = { mark: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  connected() {
    super.connected();
    const mark = /** @type {HTMLElement} */ (this.ensurePart('mark'));
    if (!mark.firstChild) mark.innerHTML = `<svg viewBox="0 0 256 256"><path d="${phosphor.check}"></path></svg>`;
  }
}
define('ui-checkbox', UICheckbox);
