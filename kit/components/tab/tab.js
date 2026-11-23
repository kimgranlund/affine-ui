// @ts-check
/**
 * <ui-tab value="general">General</ui-tab>, inside the [data-part=list] of a <ui-tabs> (../tabs/tabs.js, which handles the
 * keys, the clicks, the tab stop and the ids). It holds no state of its own: selected is whether it is the tabs element's
 * selected tab (TabsContext). It writes aria-selected, and aria-disabled while it or its tabs element is disabled.
 * Enter and Space on it become a click (`press`), which the tabs element turns into a selection: the APG pattern's way to
 * select a focused tab that is not selected (after a refused move, or a script's focus()). Nothing while disabled.
 * Outside a ui-tabs it reads as a tab that is neither selected nor disabled, and writes no aria-selected.
 */
import { UIElement } from '../../core/element.js';
import { TabsContext } from '../tabs/tabs.js';
import { press } from '../shared.js';

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

export class UITab extends UIElement {
  static role = 'tab';
  static props = { value: String, disabled: Boolean };

  connected() {
    const self = /** @type {any} */ (this);
    const tabs = this.consume(TabsContext);
    const selected = this.computed(() => !!tabs.value && tabs.value.selected.value === this);
    this.effect(() => { attr(this, 'aria-selected', tabs.value ? String(selected.value) : null); });
    this.effect(() => { this.state('selected', selected.value); });
    const off = this.computed(() => !!self.disabled || !!tabs.value?.disabled.value);
    this.effect(() => { attr(this, 'aria-disabled', off.value ? 'true' : null); });
    this.effect(() => { this.state('disabled', off.value); });
    this.use(press, { disabled: () => off.value });
  }
}
