// The beforechange rows of ui-combobox: the shape every rows file copies is in ../beforechange.test.js. Key `value`, the text.
import '../../components/combobox/combobox.define.js';
import { drive, mid, textOf } from '../harness.js';

export const agents = {
  'ui-combobox': { component: 'combobox', key: 'value', state: ['open', 'placeholder', 'required'], actions: ['setValue', 'clear'], items: 'items' },
};

const list = '<div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option><ui-option value="bn">Bern</ui-option><ui-option disabled>Brussels</ui-option></div>';
const box = (extra = '') => `<ui-combobox aria-label="City"${extra}>${list}</ui-combobox>`;
const at = (el, label) => [...el.querySelectorAll('ui-option')].find((o) => o.textContent === label);
// What refusing must leave: the text, the part's text, and whether the list is open.
const state = (el) => [el.value, textOf(el).textContent, el.open];
const keys = (...list) => async (el) => { el.focus(); await drive(list.map((press) => ({ press }))); };
const replaced = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertReplacementText', data });
const typing = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertText', data });
const cleared = { ctor: 'InputEvent', composed: true, inputType: 'deleteContentBackward', data: null };
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-combobox: typing proposes the text, and a refused edit leaves the list closed', markup: box(), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ type: 'b' }]); }, changes: [to('b', '', 'input-change', 'keyboard')], input: typing('b'), events: ['beforechange', 'input'] },
  { name: 'ui-combobox: Enter on the active option chooses it', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'ArrowDown', 'Enter'), changes: [to('Berlin', '', 'item-press', 'keyboard')], input: replaced('Berlin') },
  { name: "ui-combobox: Enter chooses an option's value, not its text", markup: box(), key: 'value', state, gesture: keys('ArrowUp', 'Enter'), changes: [to('bn', '', 'item-press', 'keyboard')], input: replaced('bn') },
  { name: 'ui-combobox: a real mouse click on an option chooses it', markup: box(), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }]); await el.settled; await drive([{ click: mid(at(el, 'Amsterdam')) }]); }, changes: [to('Amsterdam', '', 'item-press', 'mouse')], input: replaced('Amsterdam') },
  { name: 'ui-combobox: Escape on a closed list clears the text', markup: box(' value="Bern"'), key: 'value', state, gesture: keys('Escape'), changes: [to('', 'Bern', 'input-change', 'keyboard')], input: cleared, events: ['beforechange', 'input'] },
  { name: 'ui-combobox: Escape on an open list only closes it', markup: box(' value="B"'), key: 'value', state, gesture: keys('ArrowDown', 'Escape'), changes: [] },
  { name: "ui-combobox: an agent's setValue", markup: box(), key: 'value', state, action: ['setValue', 'Oslo'], changes: [to('Oslo', '', 'imperative', 'agent')], input: replaced('Oslo') },
  { name: "ui-combobox: an agent's clear", markup: box(' value="Bern"'), key: 'value', state, action: ['clear'], changes: [to('', 'Bern', 'imperative', 'agent')], input: cleared },
  { name: 'ui-combobox: items() lists the shown options', markup: box(' value="Be"'), key: 'value', state, action: ['items'], as: null, returns: [{ value: 'Berlin', label: 'Berlin' }, { value: 'bn', label: 'Bern' }], changes: [] },
  { name: 'ui-combobox: Enter on a disabled option is never reached; disabled, a key and setValue change nothing', markup: box(' disabled'), key: 'value', state, gesture: async (el) => { textOf(el).focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); el.setValue('x'); }, changes: [] },
  { name: 'ui-combobox: a property write and the list opening fire nothing', markup: box(), key: 'value', state, gesture: (el) => { el.value = 'Ber'; el.open = true; el.open = false; }, changes: [] },
  { name: 'ui-combobox: a form reset fires nothing', markup: `<form>${box(' value="Bern"')}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = 'q'; el.closest('form').reset(); }, changes: [] },
];
