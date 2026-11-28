// The beforechange rows of ui-checkbox-group: the shape every rows file copies is in ../beforechange.test.js, an example in listbox.js.
// The group takes over its boxes' own change: key `values`, a frozen array in box order.
import '../../components/checkbox/checkbox.define.js';
import '../../components/checkbox-group/checkbox-group.define.js';
import { drive, mid } from '../harness.js';

export const agents = {
  'ui-checkbox-group': { component: 'checkbox-group', key: 'values', state: ['required', 'min', 'max'], actions: ['setValues'], items: 'items' },
};

const boxes = '<ui-checkbox value="a">Alpha</ui-checkbox><ui-checkbox value="b">Beta</ui-checkbox><ui-checkbox value="c" disabled>Gamma</ui-checkbox>';
const group = (extra = '') => `<ui-checkbox-group aria-label="Letters"${extra}>${boxes}</ui-checkbox-group>`;
const at = (el, value) => el.querySelector(`ui-checkbox[value="${value}"]`);
const state = (el) => [el.values, [...el.querySelectorAll('ui-checkbox')].map((b) => b.checked)];
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-checkbox-group: a real mouse click on a box checks it', markup: group(), key: 'values', state, gesture: async (el) => { await drive([{ click: mid(at(el, 'b')) }]); }, changes: [to(['b'], [], 'item-press', 'mouse')] },
  { name: 'ui-checkbox-group: a click on a checked box unchecks it', markup: group(' value="a b"'), key: 'values', state, gesture: async (el) => { await drive([{ click: mid(at(el, 'a')) }]); }, changes: [to(['b'], ['a', 'b'], 'item-press', 'mouse')] },
  { name: 'ui-checkbox-group: Space on a focused box checks it', markup: group(), key: 'values', state, gesture: async (el) => { at(el, 'a').focus(); await drive([{ press: 'Space' }]); }, changes: [to(['a'], [], 'item-press', 'keyboard')] },
  { name: "ui-checkbox-group: a script's click() on a box", markup: group(), key: 'values', state, gesture: (el) => { at(el, 'b').click(); }, changes: [to(['b'], [], 'item-press', 'virtual')] },
  { name: "ui-checkbox-group: an agent's setValues by value and by label", markup: group(), key: 'values', state, action: ['setValues', ['b', 'alpha']], changes: [to(['a', 'b'], [], 'imperative', 'agent')] },
  { name: 'ui-checkbox-group: setValues to a disabled box is no change', markup: group(), key: 'values', state, action: ['setValues', ['c']], changes: [] },
  { name: 'ui-checkbox-group: setValues to the list it has is no change', markup: group(' value="a"'), key: 'values', state, action: ['setValues', ['a']], changes: [] },
  { name: 'ui-checkbox-group: a press past max is no change', markup: group(' value="a" max="1"'), key: 'values', state, gesture: (el) => { at(el, 'b').click(); }, changes: [] },
  { name: 'ui-checkbox-group: items() lists the boxes', markup: group(), key: 'values', state, action: ['items'], as: null, returns: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma', disabled: true }], changes: [] },
];
