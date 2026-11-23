// The beforechange rows of ui-tree (Enter, Space and a click select; setValue and select): the shape every rows file copies is in ../beforechange.test.js.
// An item's `expanded` is the tree-item family (./tree-item.js). Until beforechange.test.js imports ./beforechange/<id>.js, ../tree.test.js runs these rows.
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-tree': { component: 'tree', key: 'value', state: ['disabled'], actions: ['setValue', 'select'], items: 'items' },
};

const leaves = '<ui-tree-item value="readme">Readme</ui-tree-item><ui-tree-item value="license">License</ui-tree-item><ui-tree-item value="notes" disabled>Notes</ui-tree-item>';
const tree = (value = 'docs', extra = '') => `<ui-tree aria-label="Files" value="${value}"${extra}><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item>${leaves}</ui-tree>`;
const at = (root, value) => root.querySelector(`ui-tree-item[value="${value}"]`);
const click = (value) => (root) => drive([{ click: mid(at(root, value)) }]);
const keys = (...ks) => async (root) => { root.focus(); await drive(ks.map((k) => ({ press: k }))); };
// What refusing must leave as it was: the value, and what each item reads as selected.
const state = (root) => [root.value, [...root.querySelectorAll('ui-tree-item')].map((i) => i.getAttribute('aria-selected'))];
const pick = (value, previous, reason, source) => ({ value, previous, reason, source });

const rows = [
  { name: 'ui-tree: a real mouse click on an item', markup: tree(), key: 'value', state, gesture: click('readme'), changes: [pick('readme', 'docs', 'item-press', 'mouse')] },
  { name: 'ui-tree: Enter on the active item', markup: tree(), key: 'value', state, gesture: keys('ArrowDown', 'Enter'), changes: [pick('readme', 'docs', 'item-press', 'keyboard')] },
  { name: 'ui-tree: Space on the active item', markup: tree(), key: 'value', state, gesture: keys('End', 'Space'), changes: [pick('license', 'docs', 'item-press', 'keyboard')] },
  { name: "ui-tree: a script's click() on an item", markup: tree(), key: 'value', state, gesture: (root) => at(root, 'license').click(), changes: [pick('license', 'docs', 'item-press', 'virtual')] },
  { name: 'ui-tree: a click on the selected item is no change', markup: tree(), key: 'value', state, gesture: click('docs'), changes: [] },
  { name: 'ui-tree: the arrow keys move and do not select', markup: tree(), key: 'value', state, gesture: keys('ArrowDown', 'ArrowDown', 'End', 'Home'), changes: [] },
  { name: 'ui-tree: a disabled item ignores a click', markup: tree(), key: 'value', state, gesture: click('notes'), changes: [] },
  { name: 'ui-tree: disabled, a click, Enter and the actions change nothing', markup: tree('docs', ' disabled'), key: 'value', state, gesture: async (root) => { await click('readme')(root); await keys('ArrowDown', 'Enter')(root); root.setValue('license'); root.select('readme'); }, changes: [] },
  { name: "ui-tree: an agent's setValue by value", markup: tree(), key: 'value', state, action: ['setValue', 'guide'], changes: [pick('guide', 'docs', 'imperative', 'agent')] },
  { name: "ui-tree: an agent's setValue by label", markup: tree(), key: 'value', state, action: ['setValue', 'License'], changes: [pick('license', 'docs', 'imperative', 'agent')] },
  { name: "ui-tree: an agent's select", markup: tree(), key: 'value', state, action: ['select', 'readme'], changes: [pick('readme', 'docs', 'imperative', 'agent')] },
  { name: "ui-tree: a script's select()", markup: tree(), key: 'value', state, action: ['select', 'readme'], as: null, changes: [pick('readme', 'docs', 'imperative', 'programmatic')] },
  { name: 'ui-tree: select of a disabled item is no change', markup: tree(), key: 'value', state, action: ['select', 'notes'], changes: [] },
  { name: 'ui-tree: setValue to a value no item has is no change', markup: tree(), key: 'value', state, action: ['setValue', 'nobody'], changes: [] },
  { name: 'ui-tree: items lists value, label and disabled', markup: tree(), key: 'value', state, action: ['items'], returns: [{ value: 'docs', label: 'Docs' }, { value: 'guide', label: 'Guide' }, { value: 'readme', label: 'Readme' }, { value: 'license', label: 'License' }, { value: 'notes', label: 'Notes', disabled: true }], changes: [] },
  { name: 'ui-tree: a property write fires nothing', markup: tree(), key: 'value', state, gesture: (root) => { root.value = 'readme'; }, changes: [] },
];
export default rows;
