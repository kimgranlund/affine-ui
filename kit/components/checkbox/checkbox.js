// @ts-check
/**
 * <ui-checkbox name="updates" checked>Email me updates</ui-checkbox>
 * The mark is an icon size (size sm F, md between F and S, the default, lg S) and sits in a slot-sized box, so its label lines up with text after an icon.
 * The element creates the mark (data-part="mark") before the label the author wrote.
 */
import { UIToggleElement } from '../toggle/toggle.js';
import { CHECK } from '../icon/marks.js';

export class UICheckbox extends UIToggleElement {
  static role = 'checkbox';
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); the actions are UIToggleElement's. */
  static agent = Object.freeze({ component: 'checkbox', key: 'checked', state: Object.freeze(['required']), actions: Object.freeze(['setChecked', 'toggle']) });
  static props = { size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' } };
  static parts = { mark: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };

  connected() {
    super.connected();
    const mark = /** @type {HTMLElement} */ (this.ensurePart('mark'));
    if (!mark.firstChild) mark.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CHECK}"></path></svg>`;
  }
}
