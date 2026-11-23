// The beforechange rows of ui-listbox: the shape every rows file copies is in ../beforechange.test.js, an example in select.js.
// Single mode proposes key `value` (a string), multiple mode key `values` (a frozen array in option order).
import '../../components/listbox/listbox.define.js';
import { drive, mid } from '../harness.js';

export const agents = {
  'ui-listbox': { component: 'listbox', key: 'value', state: ['values', 'multiple', 'required'], actions: ['setValue', 'setValues'], items: 'items' },
};

const options = '<ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option><ui-option value="ca">Canada</ui-option><ui-option value="de" disabled>Germany</ui-option>';
const single = (extra = ' value="eu"') => `<ui-listbox aria-label="Region"${extra}>${options}</ui-listbox>`;
const multiple = (extra = '') => `<ui-listbox aria-label="Region" multiple${extra}>${options}</ui-listbox>`;
const at = (el, value) => el.querySelector(`ui-option[value="${value}"]`);

/** Focus by script (the active option becomes the selected one, else the first), then trusted keys. */
const keys = (...list) => async (el) => { el.focus(); await drive(list.map((press) => ({ press }))); };
const mouse = (value) => async (el) => { await drive([{ click: mid(at(el, value)) }]); };
// What refusing must leave: both values and which options read selected.
const state = (el) => [el.value, el.values, [...el.querySelectorAll('ui-option')].map((o) => o.internals.ariaSelected)];
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-listbox: Down moves and selects in single mode', markup: single(), key: 'value', state, gesture: keys('ArrowDown'), changes: [to('us', 'eu', 'list-navigation', 'keyboard')] },
  { name: 'ui-listbox: a typed letter moves and selects in single mode', markup: single(), key: 'value', state, gesture: keys('c'), changes: [to('ca', 'eu', 'list-navigation', 'keyboard')] },
  { name: 'ui-listbox: Space selects the active option in single mode', markup: single(''), key: 'value', state, gesture: keys('Space'), changes: [to('eu', '', 'item-press', 'keyboard')] },
  { name: 'ui-listbox: a real mouse click selects in single mode', markup: single(), key: 'value', state, gesture: mouse('ca'), changes: [to('ca', 'eu', 'item-press', 'mouse')] },
  { name: "ui-listbox: a script's click() on an option", markup: single(), key: 'value', state, gesture: (el) => { at(el, 'us').click(); }, changes: [to('us', 'eu', 'item-press', 'virtual')] },
  { name: 'ui-listbox: Space toggles in multiple mode', markup: multiple(), key: 'values', state, gesture: keys('Space'), changes: [to(['eu'], [], 'item-press', 'keyboard')] },
  { name: 'ui-listbox: Shift+Down extends in multiple mode', markup: multiple(), key: 'values', state, gesture: keys('Shift+ArrowDown'), changes: [to(['eu', 'us'], [], 'list-navigation', 'keyboard')] },
  { name: 'ui-listbox: Ctrl+A selects every enabled option in multiple mode', markup: multiple(), key: 'values', state, gesture: keys('Control+a'), changes: [to(['eu', 'us', 'ca'], [], 'list-navigation', 'keyboard')] },
  { name: 'ui-listbox: a real mouse click toggles in multiple mode', markup: multiple(), key: 'values', state, gesture: mouse('ca'), changes: [to(['ca'], [], 'item-press', 'mouse')] },
  { name: 'ui-listbox: Down in multiple mode selects nothing', markup: multiple(), key: 'values', state, gesture: keys('ArrowDown'), changes: [] },
  { name: "ui-listbox: an agent's setValue by value", markup: single(), key: 'value', state, action: ['setValue', 'ca'], changes: [to('ca', 'eu', 'imperative', 'agent')] },
  { name: "ui-listbox: an agent's setValue by label", markup: single(), key: 'value', state, action: ['setValue', 'canada'], changes: [to('ca', 'eu', 'imperative', 'agent')] },
  { name: "ui-listbox: a script's setValue", markup: single(), key: 'value', state, action: ['setValue', 'us'], as: null, changes: [to('us', 'eu', 'imperative', 'programmatic')] },
  { name: "ui-listbox: an agent's setValues in multiple mode", markup: multiple(), key: 'values', state, action: ['setValues', ['ca', 'Europe']], changes: [to(['eu', 'ca'], [], 'imperative', 'agent')] },
  { name: 'ui-listbox: setValue to the value it has is no change', markup: single(), key: 'value', state, action: ['setValue', 'eu'], changes: [] },
  { name: 'ui-listbox: setValue to nothing the list names is no change', markup: single(), key: 'value', state, action: ['setValue', 'Mars'], changes: [] },
  { name: 'ui-listbox: setValue to a disabled option is no change', markup: single(), key: 'value', state, action: ['setValue', 'de'], changes: [] },
  { name: 'ui-listbox: items() lists the options', markup: single(), key: 'value', state, action: ['items'], as: null, returns: [{ value: 'eu', label: 'Europe' }, { value: 'us', label: 'United States' }, { value: 'ca', label: 'Canada' }, { value: 'de', label: 'Germany', disabled: true }], changes: [] },
  { name: 'ui-listbox: disabled, a script click on an option and setValue change nothing', markup: single(' value="eu" disabled'), key: 'value', state, gesture: (el) => { at(el, 'us').click(); el.setValue('us'); }, changes: [] },
  { name: 'ui-listbox: in a disabled fieldset, keys and setValue change nothing', markup: `<form><fieldset disabled>${single()}</fieldset></form>`, pick: (root) => root.querySelector('ui-listbox'), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }]); el.setValue('us'); }, changes: [] },
  { name: 'ui-listbox: a property write fires nothing', markup: single(), key: 'value', state, gesture: (el) => { el.value = 'ca'; el.values = ['us']; }, changes: [] },
  { name: 'ui-listbox: a form reset fires nothing', markup: `<form>${single()}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = 'ca'; el.closest('form').reset(); }, changes: [] },
  { name: 'ui-listbox: a change of the value attribute fires nothing', markup: single(), key: 'value', state, gesture: (el) => { el.setAttribute('value', 'us'); }, changes: [] },
  { name: 'ui-listbox: the selected option leaving fires nothing', markup: single(), key: 'value', state, gesture: (el) => { at(el, 'eu').remove(); }, changes: [] },
];
