// The beforechange rows of ui-treegrid (Right on a parent's first cell, Left and Enter on a parent row, a click on its caret; expand, collapse and toggle):
// the shape every rows file copies is in ../beforechange.test.js.
import '../../components/treegrid/treegrid.define.js';
import { drive } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-treegrid': { component: 'treegrid', key: 'expanded', actions: ['expand', 'collapse', 'toggle'], items: 'items' },
};

const body = '<tr data-value="kit"><td>kit</td><td>Folder</td></tr><tr aria-level="2" data-value="core"><td>core</td><td>Folder</td></tr><tr aria-level="3"><td>roving.js</td><td>Module</td></tr><tr aria-level="2"><td>catalog.md</td><td>Text</td></tr><tr data-value="docs"><td>docs</td><td>Folder</td></tr><tr aria-level="2"><td>model.md</td><td>Text</td></tr>';
const grid = (expanded = '') => `<ui-treegrid aria-label="Files"${expanded ? ` expanded="${expanded}"` : ''}><table class="index"><thead><tr><th>Name</th><th>Kind</th></tr></thead><tbody>${body}</tbody></table></ui-treegrid>`;
const first = (root, n) => root.querySelector(`tbody tr:nth-child(${n}) td`);
const keys = (n, ...ks) => async (root) => { first(root, n).focus(); await drive(ks.map((k) => ({ press: k }))); };
/** Keys on a body row itself, which takes focus as a cell does. */
const onRow = (n, ...ks) => async (root) => { root.querySelector(`tbody tr:nth-child(${n})`).focus(); await drive(ks.map((k) => ({ press: k }))); };
/** A real click in a parent's caret box: a few pixels in from the start of its first cell's content. */
const caret = (n) => async (root) => {
  const cell = first(root, n), r = cell.getBoundingClientRect(), s = getComputedStyle(cell), b = getComputedStyle(cell, '::before');
  await drive([{ click: [Math.round(r.left + parseFloat(s.paddingLeft) + parseFloat(b.marginLeft) + parseFloat(b.width) / 2), Math.round(r.top + r.height / 2)] }]);
};
// What refusing must leave as it was: the value, and what each row says.
const state = (root) => [root.expanded, [...root.querySelectorAll('tbody tr')].map((r) => [r.getAttribute('aria-expanded'), r.hasAttribute('data-folded')])];
const ch = (value, previous, reason, source) => ({ value, previous, reason, source });

const rows = [
  { name: 'ui-treegrid: Right on a closed parent\'s first cell', markup: grid(), key: 'expanded', state, gesture: keys(1, 'ArrowRight'), changes: [ch('kit', '', 'press', 'keyboard')] },
  { name: 'ui-treegrid: Left on an open parent row', markup: grid('kit docs'), key: 'expanded', state, gesture: onRow(5, 'ArrowLeft'), changes: [ch('kit', 'kit docs', 'press', 'keyboard')] },
  { name: 'ui-treegrid: Enter on a closed parent row', markup: grid('kit'), key: 'expanded', state, gesture: onRow(5, 'Enter'), changes: [ch('kit docs', 'kit', 'press', 'keyboard')] },
  { name: 'ui-treegrid: Left on an open parent\'s first cell goes to the row and closes nothing', markup: grid('kit docs'), key: 'expanded', state, gesture: keys(5, 'ArrowLeft'), changes: [] },
  { name: 'ui-treegrid: a real mouse click on a parent\'s caret', markup: grid('kit'), key: 'expanded', state, gesture: caret(2), changes: [ch('kit core', 'kit', 'press', 'mouse')] },
  { name: 'ui-treegrid: a click on a parent\'s text opens nothing', markup: grid(), key: 'expanded', state, gesture: (root) => drive([{ click: (() => { const r = first(root, 1).getBoundingClientRect(); return [Math.round(r.right - 4), Math.round(r.top + r.height / 2)]; })() }]), changes: [] },
  { name: "ui-treegrid: a script's click() on a parent opens nothing", markup: grid(), key: 'expanded', state, gesture: (root) => { const cell = first(root, 1), r = cell.getBoundingClientRect(), s = getComputedStyle(cell), b = getComputedStyle(cell, '::before'); cell.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0, clientX: r.left + parseFloat(s.paddingLeft) + parseFloat(b.marginLeft) + parseFloat(b.width) / 2, clientY: r.top + r.height / 2 })); }, changes: [] },
  { name: 'ui-treegrid: Right on a leaf\'s first cell, and Down, open nothing', markup: grid('kit'), key: 'expanded', state, gesture: keys(4, 'ArrowRight', 'ArrowDown'), changes: [] },
  { name: "ui-treegrid: an agent's expand by key", markup: grid(), key: 'expanded', state, action: ['expand', 'docs'], changes: [ch('docs', '', 'imperative', 'agent')] },
  { name: "ui-treegrid: an agent's collapse by the first cell's text", markup: grid('kit docs'), key: 'expanded', state, action: ['collapse', 'kit'], changes: [ch('docs', 'kit docs', 'imperative', 'agent')] },
  { name: "ui-treegrid: an agent's toggle", markup: grid('kit'), key: 'expanded', state, action: ['toggle', 'core'], changes: [ch('kit core', 'kit', 'imperative', 'agent')] },
  { name: "ui-treegrid: a script's expand()", markup: grid(), key: 'expanded', state, action: ['expand', 'kit'], as: null, changes: [ch('kit', '', 'imperative', 'programmatic')] },
  { name: 'ui-treegrid: expand of a leaf is no change', markup: grid(), key: 'expanded', state, action: ['expand', 'catalog.md'], changes: [] },
  { name: 'ui-treegrid: expand of an open parent is no change', markup: grid('kit'), key: 'expanded', state, action: ['expand', 'kit'], changes: [] },
  { name: 'ui-treegrid: items lists the parents', markup: grid(), key: 'expanded', state, action: ['items'], returns: [{ value: 'kit', label: 'kit' }, { value: 'core', label: 'core' }, { value: 'docs', label: 'docs' }], changes: [] },
  { name: 'ui-treegrid: a property write fires nothing', markup: grid(), key: 'expanded', state, gesture: (root) => { root.expanded = 'kit'; }, changes: [] },
];
export default rows;
