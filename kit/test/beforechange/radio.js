// The beforechange rows of ui-radio-group (a radio's click, Space and the arrow keys, setValue and select) and ui-button (press): the shape every rows file copies is in ../beforechange.test.js.
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. ui-button has `press` and no value, so no `key`. */
export const agents = {
  'ui-radio-group': { component: 'radio-group', key: 'value', state: ['required'], actions: ['setValue', 'select'], items: 'items' },
  'ui-button': { component: 'button', state: ['disabled'], actions: ['press'] },
};

const radios = '<ui-radio value="free">Free</ui-radio><ui-radio value="team">Team</ui-radio><ui-radio value="org">Org</ui-radio>';
const group = (value = 'team', extra = '', inner = radios) => `<ui-radio-group aria-label="Plan" value="${value}"${extra}>${inner}</ui-radio-group>`;
const at = (root, value) => root.querySelector(`ui-radio[value="${value}"]`);

const click = (value) => (root) => drive([{ click: mid(at(root, value)) }]);
const key = (from, k) => async (root) => { at(root, from).focus(); await drive([{ press: k }]); };
// A dispatched click on a radio, then the actions: what a disabled group and a disabled radio must ignore.
const scriptPick = (value) => (root) => { at(root, value).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); root.setValue(value); root.select(value); };
// What refusing must leave as it was: the value, what each radio reads, and which radio holds focus.
const state = (root) => { const all = [...root.querySelectorAll('ui-radio')]; return [root.value, all.map((r) => r.internals.ariaChecked), all.findIndex((r) => r === document.activeElement)]; };
const held = (value, index) => [value, ['free', 'team', 'org'].map((v) => String(v === value)), index];
const pick = (value, previous, reason, source) => ({ value, previous, reason, source });

const rows = [
  { name: 'ui-radio-group: a real mouse click on a radio', markup: group(), key: 'value', state, gesture: click('free'), changes: [pick('free', 'team', 'item-press', 'mouse')], refused: held('team', 0) },
  { name: 'ui-radio-group: Space on a radio', markup: group(), key: 'value', state, gesture: key('org', 'Space'), changes: [pick('org', 'team', 'item-press', 'keyboard')], refused: held('team', 2) },
  { name: "ui-radio-group: a script's click() on a radio", markup: group(), key: 'value', state, gesture: (root) => at(root, 'free').click(), changes: [pick('free', 'team', 'item-press', 'virtual')] },
  { name: 'ui-radio-group: a click on the checked radio is no change', markup: group(), key: 'value', state, gesture: click('team'), changes: [] },
  // The arrow keys move focus to the next enabled radio and propose it; a refusal leaves focus where the key moved it.
  { name: 'ui-radio-group: ArrowDown', markup: group(), key: 'value', state, gesture: key('team', 'ArrowDown'), changes: [pick('org', 'team', 'list-navigation', 'keyboard')], refused: held('team', 2) },
  { name: 'ui-radio-group: ArrowRight', markup: group('free'), key: 'value', state, gesture: key('free', 'ArrowRight'), changes: [pick('team', 'free', 'list-navigation', 'keyboard')], refused: held('free', 1) },
  { name: 'ui-radio-group: ArrowUp from the first radio wraps to the last', markup: group('free'), key: 'value', state, gesture: key('free', 'ArrowUp'), changes: [pick('org', 'free', 'list-navigation', 'keyboard')], refused: held('free', 2) },
  { name: 'ui-radio-group: ArrowLeft', markup: group(), key: 'value', state, gesture: key('team', 'ArrowLeft'), changes: [pick('free', 'team', 'list-navigation', 'keyboard')], refused: held('team', 0) },
  { name: 'ui-radio-group: an arrow key skips a disabled radio', markup: group('team', '', '<ui-radio value="free">Free</ui-radio><ui-radio value="team">Team</ui-radio><ui-radio value="org" disabled>Org</ui-radio>'), key: 'value', state, gesture: key('team', 'ArrowDown'), changes: [pick('free', 'team', 'list-navigation', 'keyboard')], refused: ['team', ['false', 'true', 'false'], 0] },
  // An arrow key focuses the next radio and dispatches a click on it, as before the change path: a page that stops that click stops the selection.
  { name: 'ui-radio-group: an arrow key dispatches a click on the radio it selects', markup: group(), key: 'value', state, log: ['click'], gesture: key('team', 'ArrowDown'), changes: [pick('org', 'team', 'list-navigation', 'keyboard')], events: ['click', 'beforechange', 'input', 'change'], refused: held('team', 2) },
  { name: 'ui-radio-group: a capture listener that stops the arrow key\'s click stops the selection', markup: group(), key: 'value', state, log: ['click'], setup: (root) => root.addEventListener('click', (e) => { if (e.target !== root) e.stopPropagation(); }, { capture: true }), gesture: key('team', 'ArrowDown'), changes: [], events: ['click'], after: { of: state, is: held('team', 2) } },
  { name: "ui-radio-group: an agent's setValue by value", markup: group(), key: 'value', state, action: ['setValue', 'free'], changes: [pick('free', 'team', 'imperative', 'agent')] },
  { name: "ui-radio-group: an agent's setValue by label", markup: group(), key: 'value', state, action: ['setValue', 'Org'], changes: [pick('org', 'team', 'imperative', 'agent')] },
  { name: "ui-radio-group: an agent's select", markup: group(), key: 'value', state, action: ['select', 'free'], changes: [pick('free', 'team', 'imperative', 'agent')] },
  { name: "ui-radio-group: a script's select()", markup: group(), key: 'value', state, action: ['select', 'org'], as: null, changes: [pick('org', 'team', 'imperative', 'programmatic')] },
  { name: 'ui-radio-group: setValue to the value it has is no change', markup: group(), key: 'value', state, action: ['setValue', 'team'], changes: [] },
  { name: 'ui-radio-group: setValue to a value no radio has is no change', markup: group(), key: 'value', state, action: ['setValue', 'nobody'], changes: [] },
  { name: 'ui-radio-group: setValue to a disabled radio is no change', markup: group('team', '', '<ui-radio value="team">Team</ui-radio><ui-radio value="org" disabled>Org</ui-radio>'), key: 'value', state, action: ['setValue', 'Org'], changes: [] },
  { name: 'ui-radio-group: items lists value, label and disabled', markup: group('team', '', '<ui-radio value="team">Team</ui-radio><ui-radio value="org" disabled>Org</ui-radio>'), key: 'value', state, action: ['items'], returns: [{ value: 'team', label: 'Team' }, { value: 'org', label: 'Org', disabled: true }], changes: [] },
  { name: 'ui-radio-group: disabled, a dispatched click, setValue and select change nothing', markup: group('team', ' disabled'), key: 'value', state, gesture: scriptPick('free'), changes: [] },
  { name: 'ui-radio-group: in a disabled fieldset, a dispatched click, setValue and select change nothing', markup: `<form><fieldset disabled>${group()}</fieldset></form>`, pick: (root) => root.querySelector('ui-radio-group'), key: 'value', state, gesture: scriptPick('free'), changes: [] },
  { name: 'ui-radio-group: a disabled radio ignores a dispatched click', markup: group('team', '', '<ui-radio value="team">Team</ui-radio><ui-radio value="org" disabled>Org</ui-radio>'), key: 'value', state, gesture: (root) => at(root, 'org').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })), changes: [] },
  { name: 'ui-radio-group: a property write fires nothing', markup: group(), key: 'value', state, gesture: (root) => { root.value = 'free'; }, changes: [] },
  { name: 'ui-radio-group: a form reset fires nothing', markup: `<form>${group()}</form>`, pick: (root) => root.querySelector('ui-radio-group'), key: 'value', state, gesture: (root) => { root.value = 'free'; root.closest('form').reset(); }, changes: [] },
  // ui-button: press changes no value. It clicks the button, which `log` hears; a disabled one is silent and returns false.
  { name: "ui-button: an agent's press clicks it", markup: '<ui-button>Save</ui-button>', key: 'press', log: ['click'], events: ['click'], action: ['press'], returns: true, changes: [] },
  { name: "ui-button: a script's press clicks it", markup: '<ui-button>Save</ui-button>', key: 'press', log: ['click'], events: ['click'], action: ['press'], as: null, returns: true, changes: [] },
  { name: 'ui-button: press on a disabled button does nothing', markup: '<ui-button disabled>Save</ui-button>', key: 'press', log: ['click'], events: [], action: ['press'], returns: false, changes: [] },
  { name: 'ui-button: press in a disabled fieldset does nothing', markup: '<form><fieldset disabled><ui-button>Save</ui-button></fieldset></form>', pick: (root) => root.querySelector('ui-button'), key: 'press', log: ['click'], events: [], action: ['press'], returns: false, changes: [] },
];
export default rows;
