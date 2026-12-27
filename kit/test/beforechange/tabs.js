// The beforechange rows of ui-tabs: the shape every rows file copies is in ../beforechange.test.js. Key `value`.
// The press or key lands on a ui-tab; the row's control (the root) is what proposes.
import '../../components/tabs/tabs.define.js';
import '../../components/tab/tab.define.js';
import '../../components/tab-panel/tab-panel.define.js';
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-tabs': { component: 'tabs', key: 'value', state: ['disabled'], actions: ['setValue', 'select'], items: 'items' },
};

const T = [['general', 'General'], ['privacy', 'Privacy'], ['billing', 'Billing', ' disabled'], ['team', 'Team']];
const tabs = (extra = '') => `<ui-tabs aria-label="Settings" value="general"${extra}><div data-part="list">${T.map(([v, t, x = '']) => `<ui-tab value="${v}"${x}>${t}</ui-tab>`).join('')}</div>${T.map(([v, t]) => `<ui-tab-panel value="${v}"><p>${t}.</p></ui-tab-panel>`).join('')}</ui-tabs>`;
const at = (root, v) => root.querySelector(`ui-tab[value="${v}"]`);
const click = (v) => (root) => drive([{ click: mid(at(root, v)) }]);
const keys = (...ks) => async (root) => { at(root, 'general').focus(); await drive(ks.map((k) => ({ press: k }))); };
// What refusing must leave as it was: the value, what each tab reads as selected, and which panels are shown.
const state = (root) => [root.value, [...root.querySelectorAll('ui-tab')].map((t) => t.getAttribute('aria-selected')), [...root.querySelectorAll('ui-tab-panel')].map((p) => p.hidden)];
const pick = (value, previous, reason, source) => ({ value, previous, reason, source });
const markup = tabs();

const rows = [
  { name: 'ui-tabs: Right on a tab', markup, key: 'value', state, gesture: keys('ArrowRight'), changes: [pick('privacy', 'general', 'list-navigation', 'keyboard')] },
  { name: 'ui-tabs: Left wraps to the last tab', markup, key: 'value', state, gesture: keys('ArrowLeft'), changes: [pick('team', 'general', 'list-navigation', 'keyboard')] },
  { name: 'ui-tabs: End', markup, key: 'value', state, gesture: keys('End'), changes: [pick('team', 'general', 'list-navigation', 'keyboard')] },
  { name: 'ui-tabs: Right twice passes the disabled tab', markup, key: 'value', state, gesture: keys('ArrowRight', 'ArrowRight'), changes: [pick('privacy', 'general', 'list-navigation', 'keyboard'), pick('team', 'privacy', 'list-navigation', 'keyboard')], refusedEvents: ['beforechange', 'beforechange'] },
  { name: 'ui-tabs vertical: Down on a tab', markup: tabs(' orientation="vertical"'), key: 'value', state, gesture: keys('ArrowDown'), changes: [pick('privacy', 'general', 'list-navigation', 'keyboard')] },
  { name: 'ui-tabs vertical: Up wraps to the last tab', markup: tabs(' orientation="vertical"'), key: 'value', state, gesture: keys('ArrowUp'), changes: [pick('team', 'general', 'list-navigation', 'keyboard')] },
  { name: 'ui-tabs vertical manual: Down, then Enter', markup: tabs(' orientation="vertical" activation="manual"'), key: 'value', state, gesture: keys('ArrowDown', 'Enter'), changes: [pick('privacy', 'general', 'item-press', 'keyboard')] },
  { name: 'ui-tabs manual: Right, Left, Home and End propose nothing', markup: tabs(' activation="manual"'), key: 'value', state, gesture: keys('ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home', 'ArrowLeft'), changes: [] },
  { name: 'ui-tabs manual: Right, then Enter', markup: tabs(' activation="manual"'), key: 'value', state, gesture: keys('ArrowRight', 'Enter'), changes: [pick('privacy', 'general', 'item-press', 'keyboard')] },
  { name: 'ui-tabs manual: End, then Space', markup: tabs(' activation="manual"'), key: 'value', state, gesture: keys('End', 'Space'), changes: [pick('team', 'general', 'item-press', 'keyboard')] },
  { name: 'ui-tabs manual: a real mouse click on a tab', markup: tabs(' activation="manual"'), key: 'value', state, gesture: click('privacy'), changes: [pick('privacy', 'general', 'item-press', 'mouse')] },
  { name: 'ui-tabs: Enter on a focused tab that is not selected', markup, key: 'value', state, gesture: async (root) => { at(root, 'privacy').focus(); await drive([{ press: 'Enter' }]); }, changes: [pick('privacy', 'general', 'item-press', 'keyboard')] },
  { name: 'ui-tabs: Space on a focused tab that is not selected', markup, key: 'value', state, gesture: async (root) => { at(root, 'team').focus(); await drive([{ press: 'Space' }]); }, changes: [pick('team', 'general', 'item-press', 'keyboard')] },
  { name: 'ui-tabs: a real mouse click on a tab', markup, key: 'value', state, gesture: click('privacy'), changes: [pick('privacy', 'general', 'item-press', 'mouse')] },
  { name: "ui-tabs: a script's click() on a tab", markup, key: 'value', state, gesture: (root) => at(root, 'team').click(), changes: [pick('team', 'general', 'item-press', 'virtual')] },
  { name: 'ui-tabs: a click on the selected tab is no change', markup, key: 'value', state, gesture: click('general'), changes: [] },
  { name: 'ui-tabs: a click on a disabled tab is no change', markup, key: 'value', state, gesture: click('billing'), changes: [] },
  { name: 'ui-tabs: disabled, keys, a click and the actions change nothing', markup: tabs(' disabled'), key: 'value', state, gesture: async (root) => { await keys('ArrowRight', 'End')(root); await click('privacy')(root); root.select('team'); root.setValue('Privacy'); }, changes: [] },
  { name: "ui-tabs: an agent's setValue by value", markup, key: 'value', state, action: ['setValue', 'team'], changes: [pick('team', 'general', 'imperative', 'agent')] },
  { name: "ui-tabs: an agent's setValue by label", markup, key: 'value', state, action: ['setValue', 'Privacy'], changes: [pick('privacy', 'general', 'imperative', 'agent')] },
  { name: "ui-tabs: an agent's select", markup, key: 'value', state, action: ['select', 'team'], changes: [pick('team', 'general', 'imperative', 'agent')] },
  { name: "ui-tabs: a script's select()", markup, key: 'value', state, action: ['select', 'privacy'], as: null, changes: [pick('privacy', 'general', 'imperative', 'programmatic')] },
  { name: 'ui-tabs: select of a disabled tab is no change', markup, key: 'value', state, action: ['select', 'billing'], changes: [] },
  { name: 'ui-tabs: items lists value, label and disabled', markup, key: 'value', state, action: ['items'], returns: [{ value: 'general', label: 'General' }, { value: 'privacy', label: 'Privacy' }, { value: 'billing', label: 'Billing', disabled: true }, { value: 'team', label: 'Team' }], changes: [] },
  { name: 'ui-tabs: a property write fires nothing', markup, key: 'value', state, gesture: (root) => { root.value = 'team'; }, changes: [] },
];
export default rows;
