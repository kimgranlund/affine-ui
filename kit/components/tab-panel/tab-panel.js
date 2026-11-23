// @ts-check
/**
 * <ui-tab-panel value="general">…</ui-tab-panel>, a direct child of a <ui-tabs> (../tabs/tabs.js, which writes its id and
 * aria-labelledby, naming the tab with its value). It is shown while it is the tabs element's shown panel (TabsContext), the
 * selected tab's, and `hidden` otherwise: the element writes its hidden attribute. It is a tab stop (tabindex 0, unless the
 * author wrote a tabindex), so Tab from the selected tab reaches it, as the APG pattern asks. Outside a ui-tabs it writes no
 * hidden and reads as shown.
 */
import { UIElement } from '../../core/element.js';
import { TabsContext } from '../tabs/tabs.js';
import { tabStop } from '../shared.js';

export class UITabPanel extends UIElement {
  static role = 'tabpanel';
  static props = { value: String };

  connected() {
    const tabs = this.consume(TabsContext);
    const shown = this.computed(() => !tabs.value || tabs.value.shown.value === this);
    tabStop(this, false);
    this.effect(() => { if (tabs.value && this.hidden !== !shown.value) this.hidden = !shown.value; });
    this.effect(() => { this.state('shown', shown.value); });
  }
}
