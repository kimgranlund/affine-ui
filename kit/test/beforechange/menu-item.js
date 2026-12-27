// The beforechange rows of ui-menu-item (a checkbox or radio item's `checked`) and ui-menu (setOpen and close change `open`, state,
// not a value): the shape every rows file copies is in ../beforechange.test.js, an example in toggle.js.
import '../../components/menu/menu.define.js';
import '../../components/menu-item/menu-item.define.js';
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-menu-item': { component: 'menu-item', key: 'checked', state: ['type', 'indeterminate', 'disabled'], actions: ['setChecked', 'press'] },
  'ui-menu': { component: 'menu', state: ['open'], actions: ['setOpen', 'close'], items: 'items' },
};

const items = '<ui-menu-item type="checkbox" value="grid">Grid</ui-menu-item><ui-menu-item type="radio" value="s">Small</ui-menu-item><ui-menu-item type="radio" value="m" checked>Medium</ui-menu-item><ui-menu-item type="radio" value="l">Large</ui-menu-item><ui-menu-item value="off" type="checkbox" disabled>Off</ui-menu-item><ui-menu-item value="bold" type="checkbox" indeterminate>Bold</ui-menu-item><ui-menu-item value="wide" type="checkbox" checked indeterminate>Wide</ui-menu-item>';
const markup = `<div><ui-button id="bc-menu">View</ui-button><ui-menu for="bc-menu">${items}</ui-menu></div>`;
const item = (v) => (root) => root.querySelector(`ui-menu-item[value="${v}"]`);
const menuOf = (el) => el.closest('ui-menu');
const opened = async (el) => { const m = menuOf(el); m.open = true; await m.settled; };
// A real mouse click on the item, the menu open first.
const click = async (el) => { await opened(el); await drive([{ click: mid(el) }]); };
// The menu open, focus on the item, then a key.
const key = (k) => async (el) => { await opened(el); el.focus(); await drive([{ press: k }]); };
// What refusing must leave as it was: every item's checked, what assistive technology reads, and the mark.
const state = (el) => [...menuOf(el).querySelectorAll('ui-menu-item')].map((i) => [i.checked, i.indeterminate, i.internals.ariaChecked, i.matches(':state(checked)'), i.matches(':state(indeterminate)')]);
const on = (reason, source) => ({ value: true, previous: false, reason, source });

const rows = [
  { name: 'ui-menu-item: a real mouse click on a checkbox item', markup, pick: item('grid'), key: 'checked', state, gesture: click, changes: [on('item-press', 'mouse')] },
  { name: 'ui-menu-item: Space on a checkbox item', markup, pick: item('grid'), key: 'checked', state, gesture: key('Space'), changes: [on('item-press', 'keyboard')] },
  { name: 'ui-menu-item: Enter on a checkbox item', markup, pick: item('grid'), key: 'checked', state, gesture: key('Enter'), changes: [on('item-press', 'keyboard')] },
  { name: 'ui-menu-item: a real mouse click on a radio item, which unchecks the checked one', markup, pick: item('l'), key: 'checked', state, gesture: click, changes: [on('item-press', 'mouse')] },
  { name: 'ui-menu-item: Space on a radio item', markup, pick: item('s'), key: 'checked', state, gesture: key('Space'), changes: [on('item-press', 'keyboard')] },
  { name: 'ui-menu-item: a real mouse click on a mixed item checks it and ends the mixed state', markup, pick: item('bold'), key: 'checked', state, gesture: click, changes: [on('item-press', 'mouse')], after: { of: (el) => [el.checked, el.indeterminate, el.internals.ariaChecked], is: [true, false, 'true'] } },
  { name: 'ui-menu-item: Space on a mixed item that is checked unchecks it and ends the mixed state', markup, pick: item('wide'), key: 'checked', state, gesture: key('Space'), changes: [{ value: false, previous: true, reason: 'item-press', source: 'keyboard' }], after: { of: (el) => [el.checked, el.indeterminate, el.internals.ariaChecked], is: [false, false, 'false'] } },
  { name: "ui-menu-item: an agent's setChecked(true) on a mixed item", markup, pick: item('bold'), key: 'checked', state, action: ['setChecked', true], changes: [on('imperative', 'agent')], after: { of: (el) => [el.checked, el.indeterminate], is: [true, false] } },
  { name: 'ui-menu-item: setChecked to the value a mixed item has ends the mixed state alone', markup, pick: item('wide'), key: 'checked', state, action: ['setChecked', true], returns: true, changes: [], after: { of: (el) => [el.checked, el.indeterminate], is: [true, false] } },
  { name: 'ui-menu-item: a click on the checked radio item is no change', markup, pick: item('m'), key: 'checked', state, gesture: click, changes: [] },
  { name: "ui-menu-item: an agent's setChecked(true) on a checkbox item", markup, pick: item('grid'), key: 'checked', state, action: ['setChecked', true], changes: [on('imperative', 'agent')] },
  { name: "ui-menu-item: an agent's setChecked(true) on a radio item", markup, pick: item('l'), key: 'checked', state, action: ['setChecked', true], changes: [on('imperative', 'agent')] },
  { name: "ui-menu-item: a script's setChecked(true)", markup, pick: item('grid'), key: 'checked', state, action: ['setChecked', true], as: null, changes: [on('imperative', 'programmatic')] },
  { name: 'ui-menu-item: setChecked(false) on a radio item is refused before any event', markup, pick: item('m'), key: 'checked', state, action: ['setChecked', false], changes: [] },
  { name: 'ui-menu-item: disabled, a dispatched click and setChecked change nothing', markup, pick: item('off'), key: 'checked', state, gesture: async (el) => { await opened(el); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); el.setChecked(true); }, changes: [] },
  { name: "ui-menu-item: an agent's press on a checkbox item clicks it as a person does", markup, pick: item('grid'), key: 'checked', state, action: ['press'], withEvent: true, changes: [on('item-press', 'agent')] },
  { name: "ui-menu-item: an agent's press on a disabled item does nothing", markup, pick: item('off'), key: 'checked', state, action: ['press'], returns: false, changes: [] },
  { name: 'ui-menu-item: a property write fires nothing', markup, pick: item('grid'), key: 'checked', state, gesture: (el) => { el.checked = true; }, changes: [] },
  { name: "ui-menu: an agent's setOpen(true) opens it and proposes nothing", markup, pick: (root) => root.querySelector('ui-menu'), key: 'open', state: (el) => [el.open], action: ['setOpen', true], returns: true, changesState: 'open', changes: [] },
  { name: "ui-menu: an agent's close() closes it and proposes nothing", markup, pick: (root) => root.querySelector('ui-menu'), key: 'open', state: (el) => [el.open], setup: async (el) => { el.open = true; }, action: ['close'], returns: true, changesState: 'open', changes: [] },
];

export default rows;
