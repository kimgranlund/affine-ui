// The beforechange rows of ui-combobox: the shape every rows file copies is in ../beforechange.test.js. Key `value`, the text; with `multiple`,
// key `values` for the choice (a frozen array in the order chosen).
import '../../components/combobox/combobox.define.js';
import { drive, mid, textOf } from '../harness.js';

export const agents = {
  'ui-combobox': { component: 'combobox', key: 'value', state: ['open', 'placeholder', 'required', 'values', 'multiple'], actions: ['setValue', 'clear', 'setValues'], items: 'items' },
};

const list = '<div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option><ui-option value="bn">Bern</ui-option><ui-option disabled>Brussels</ui-option></div>';
const box = (extra = '') => `<ui-combobox aria-label="City"${extra}>${list}</ui-combobox>`;
const many = box(' multiple');
// What refusing a choice must leave: the values and the text (the list a gesture opened stays open, as a refused toggle leaves it).
const chosen = (el) => [el.values, el.value];
const chip = (el) => el.querySelector(':scope > [data-part="chips"] > [role="button"]');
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
  { name: 'ui-combobox: Escape on a closed list changes nothing: the text stays', markup: box(' value="Bern"'), key: 'value', state, gesture: keys('Escape'), changes: [] },
  { name: 'ui-combobox: Escape on an open list only closes it', markup: box(' value="B"'), key: 'value', state, gesture: keys('ArrowDown', 'Escape'), changes: [] },
  { name: "ui-combobox: an agent's setValue", markup: box(), key: 'value', state, action: ['setValue', 'Oslo'], changes: [to('Oslo', '', 'imperative', 'agent')], input: replaced('Oslo') },
  { name: "ui-combobox: an agent's clear", markup: box(' value="Bern"'), key: 'value', state, action: ['clear'], changes: [to('', 'Bern', 'imperative', 'agent')], input: cleared },
  { name: 'ui-combobox: items() lists the shown options', markup: box(' value="Be"'), key: 'value', state, action: ['items'], as: null, returns: [{ value: 'Berlin', label: 'Berlin' }, { value: 'bn', label: 'Bern' }], changes: [] },
  { name: 'ui-combobox: Enter on a disabled option is never reached; disabled, a key and setValue change nothing', markup: box(' disabled'), key: 'value', state, gesture: async (el) => { textOf(el).focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); el.setValue('x'); }, changes: [] },
  { name: 'ui-combobox: a property write and the list opening fire nothing', markup: box(), key: 'value', state, gesture: (el) => { el.value = 'Ber'; el.open = true; el.open = false; }, changes: [] },
  { name: 'ui-combobox: a form reset fires nothing', markup: `<form>${box(' value="Bern"')}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = 'q'; el.closest('form').reset(); }, changes: [] },
  { name: 'ui-combobox: multiple, a real mouse click on an option toggles it into the values', markup: many, key: 'values', state: chosen, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }]); await el.settled; await drive([{ click: mid(at(el, 'Bern')) }]); }, changes: [to(['bn'], [], 'item-press', 'mouse')] },
  { name: 'ui-combobox: multiple, Enter on the active option toggles it into the values', markup: many, key: 'values', state: chosen, gesture: keys('ArrowDown', 'Enter'), changes: [to(['Amsterdam'], [], 'item-press', 'keyboard')] },
  { name: 'ui-combobox: multiple, a real mouse click on a chip removes its value', markup: many, key: 'values', state: chosen, setup: async (el) => { el.values = ['Berlin', 'bn']; await el.settled; }, gesture: async (el) => { el.focus(); await drive([{ click: mid(chip(el)) }]); }, changes: [to(['bn'], ['Berlin', 'bn'], 'press', 'mouse')] },
  { name: 'ui-combobox: multiple, Backspace on empty text removes the last value', markup: many, key: 'values', state: chosen, setup: async (el) => { el.values = ['Berlin', 'bn']; await el.settled; }, gesture: keys('Backspace'), changes: [to(['Berlin'], ['Berlin', 'bn'], 'input-change', 'keyboard')] },
  { name: "ui-combobox: multiple, an agent's setValues, by value and by label; a disabled option is left out", markup: many, key: 'values', state: chosen, action: ['setValues', ['Amsterdam', 'bern', 'Brussels']], changes: [to(['Amsterdam', 'bn'], [], 'imperative', 'agent')] },
  { name: 'ui-combobox: setValues in single mode changes nothing', markup: box(), key: 'values', state: chosen, action: ['setValues', ['Amsterdam']], returns: false, changes: [] },
];
