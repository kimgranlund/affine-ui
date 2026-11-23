// The beforechange rows of ui-toggle-group: the shape every rows file copies is in ../beforechange.test.js.
// Single mode proposes key `value` (a string), multiple mode key `values` (a frozen array in button order), as ui-listbox does.
import '../../components/toggle-group/toggle-group.define.js';
import { drive, mid } from '../harness.js';

export const agents = {
  'ui-toggle-group': { component: 'toggle-group', key: 'value', state: ['values', 'multiple', 'disabled'], actions: ['setValue', 'setValues'], items: 'items' },
};

const buttons = '<ui-button value="l">Left</ui-button><ui-button value="c">Center</ui-button><ui-button value="r">Right</ui-button><ui-button value="j" disabled>Justify</ui-button>';
const single = (extra = ' value="l"') => `<ui-toggle-group aria-label="Align"${extra}>${buttons}</ui-toggle-group>`;
const multiple = (extra = '') => `<ui-toggle-group aria-label="Align" multiple${extra}>${buttons}</ui-toggle-group>`;
const at = (el, value) => el.querySelector(`ui-button[value="${value}"]`);
// What refusing must leave: both values and every button's aria-pressed.
const state = (el) => [el.value, el.values, [...el.querySelectorAll('ui-button')].map((b) => b.getAttribute('aria-pressed'))];
const keys = (...list) => async (el) => { at(el, 'l').focus(); await drive(list.map((press) => ({ press }))); };
const mouse = (value) => async (el) => { await drive([{ click: mid(at(el, value)) }]); };
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-toggle-group: a real mouse click presses a button alone in single mode', markup: single(), key: 'value', state, gesture: mouse('c'), changes: [to('c', 'l', 'press', 'mouse')] },
  { name: 'ui-toggle-group: a click on the pressed button releases it in single mode', markup: single(), key: 'value', state, gesture: mouse('l'), changes: [to('', 'l', 'press', 'mouse')] },
  { name: 'ui-toggle-group: Right then Space presses the next button', markup: single(), key: 'value', state, gesture: keys('ArrowRight', 'Space'), changes: [to('c', 'l', 'press', 'keyboard')] },
  { name: 'ui-toggle-group: Enter presses the focused button', markup: single(''), key: 'value', state, gesture: keys('Enter'), changes: [to('l', '', 'press', 'keyboard')] },
  { name: "ui-toggle-group: a script's click() on a button", markup: single(), key: 'value', state, gesture: (el) => { at(el, 'r').click(); }, changes: [to('r', 'l', 'press', 'virtual')] },
  { name: 'ui-toggle-group: a click toggles in multiple mode', markup: multiple(' value="l"'), key: 'values', state, gesture: mouse('r'), changes: [to(['l', 'r'], ['l'], 'press', 'mouse')] },
  { name: 'ui-toggle-group: Space releases a pressed button in multiple mode', markup: multiple(' value="l"'), key: 'values', state, gesture: keys('Space'), changes: [to([], ['l'], 'press', 'keyboard')] },
  { name: "ui-toggle-group: an agent's setValue by value", markup: single(), key: 'value', state, action: ['setValue', 'r'], changes: [to('r', 'l', 'imperative', 'agent')] },
  { name: "ui-toggle-group: an agent's setValue by label", markup: single(), key: 'value', state, action: ['setValue', 'center'], changes: [to('c', 'l', 'imperative', 'agent')] },
  { name: "ui-toggle-group: a script's setValue", markup: single(), key: 'value', state, action: ['setValue', 'c'], as: null, changes: [to('c', 'l', 'imperative', 'programmatic')] },
  { name: "ui-toggle-group: an agent's setValues in multiple mode", markup: multiple(), key: 'values', state, action: ['setValues', ['r', 'Left']], changes: [to(['l', 'r'], [], 'imperative', 'agent')] },
  { name: 'ui-toggle-group: setValue to a disabled button is no change', markup: single(), key: 'value', state, action: ['setValue', 'j'], changes: [] },
  { name: 'ui-toggle-group: setValue to the value it has is no change', markup: single(), key: 'value', state, action: ['setValue', 'l'], changes: [] },
  { name: 'ui-toggle-group: items() lists the buttons', markup: single(), key: 'value', state, action: ['items'], as: null, returns: [{ value: 'l', label: 'Left' }, { value: 'c', label: 'Center' }, { value: 'r', label: 'Right' }, { value: 'j', label: 'Justify', disabled: true }], changes: [] },
  { name: 'ui-toggle-group: disabled, a script click and setValue change nothing', markup: single(' value="l" disabled'), key: 'value', state, gesture: (el) => { at(el, 'c').click(); el.setValue('c'); }, changes: [] },
  { name: 'ui-toggle-group: a property write and the value attribute fire nothing', markup: single(), key: 'value', state, gesture: (el) => { el.value = 'c'; el.setAttribute('value', 'r'); }, changes: [] },
];
