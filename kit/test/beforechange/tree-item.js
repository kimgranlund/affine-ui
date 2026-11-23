// The beforechange rows of ui-tree-item's `expanded` (the tree's Right and Left, a click on the toggle part; toggle, expand and collapse):
// the shape every rows file copies is in ../beforechange.test.js.
import '../../components/tree/tree.define.js';
import '../../components/tree-item/tree-item.define.js';
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-tree-item': { component: 'tree-item', key: 'expanded', state: ['disabled'], actions: ['toggle', 'expand', 'collapse'] },
};

const tree = (attrs = '', treeAttrs = '') => `<ui-tree aria-label="Files" value="docs"${treeAttrs}><ui-tree-item value="docs"${attrs}>Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme">Readme</ui-tree-item></ui-tree>`;
const docs = (root) => root.querySelector('ui-tree-item[value="docs"]');
const leaf = (root) => root.querySelector('ui-tree-item[value="readme"]');
const toggleOf = (el) => el.querySelector(':scope > [data-part="toggle"]');
const keys = (...ks) => async (el) => { el.closest('ui-tree').focus(); await drive(ks.map((k) => ({ press: k }))); };
// What refusing must leave as it was: expanded, what aria-expanded says, and the tree's value.
const state = (el) => [el.expanded, el.getAttribute('aria-expanded'), el.closest('ui-tree').value];
const step = (value, previous, reason, source) => ({ value, previous, reason, source });

const rows = [
  { name: 'ui-tree-item: a real mouse click on its toggle part', markup: tree(), pick: docs, key: 'expanded', state, gesture: (el) => drive([{ click: mid(toggleOf(el)) }]), changes: [step(true, false, 'press', 'mouse')] },
  { name: "ui-tree-item: the tree's Right opens it", markup: tree(), pick: docs, key: 'expanded', state, gesture: keys('ArrowRight'), changes: [step(true, false, 'press', 'keyboard')] },
  { name: "ui-tree-item: the tree's Left closes it", markup: tree(' expanded'), pick: docs, key: 'expanded', state, gesture: keys('ArrowLeft'), changes: [step(false, true, 'press', 'keyboard')] },
  { name: 'ui-tree-item: disabled, Right and a click on its toggle part open nothing', markup: tree(' disabled'), pick: docs, key: 'expanded', state, gesture: async (el) => { await drive([{ click: mid(toggleOf(el)) }]); el.expand(); el.toggle(); }, changes: [] },
  { name: 'ui-tree-item: in a disabled tree, its actions open nothing', markup: tree('', ' disabled'), pick: docs, key: 'expanded', state, gesture: (el) => { el.expand(); el.toggle(); }, changes: [] },
  { name: "ui-tree-item: an agent's toggle", markup: tree(), pick: docs, key: 'expanded', state, action: ['toggle'], changes: [step(true, false, 'imperative', 'agent')] },
  { name: "ui-tree-item: an agent's expand", markup: tree(), pick: docs, key: 'expanded', state, action: ['expand'], changes: [step(true, false, 'imperative', 'agent')] },
  { name: "ui-tree-item: an agent's collapse", markup: tree(' expanded'), pick: docs, key: 'expanded', state, action: ['collapse'], changes: [step(false, true, 'imperative', 'agent')] },
  { name: "ui-tree-item: a script's toggle()", markup: tree(), pick: docs, key: 'expanded', state, action: ['toggle'], as: null, changes: [step(true, false, 'imperative', 'programmatic')] },
  { name: 'ui-tree-item: expand on an open item is no change', markup: tree(' expanded'), pick: docs, key: 'expanded', state, action: ['expand'], changes: [] },
  { name: 'ui-tree-item: toggle on a leaf is no change', markup: tree(), pick: leaf, key: 'expanded', state, action: ['toggle'], changes: [] },
  { name: 'ui-tree-item: a property write fires nothing', markup: tree(), pick: docs, key: 'expanded', state, gesture: (el) => { el.expanded = true; }, changes: [] },
];
export default rows;
