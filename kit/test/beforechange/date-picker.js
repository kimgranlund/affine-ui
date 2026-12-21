// The beforechange rows of ui-date-picker: the shape every rows file copies is in ../beforechange.test.js. Key `value`, the text.
import '../../components/calendar/calendar.define.js';
import '../../components/date-picker/date-picker.define.js';
import '../../components/locale/locale.define.js';
import { drive, mid, textOf } from '../harness.js';

export const agents = {
  'ui-date-picker': { component: 'date-picker', key: 'value', state: ['open', 'min', 'max', 'placeholder', 'required'], actions: ['setValue', 'clear'] },
};

const box = (extra = ' value="2026-11-18"') => `<ui-date-picker lang="en" aria-label="Departure"${extra}></ui-date-picker>`;
const day = (el, iso) => el.querySelector(`[data-part="day"][data-date="${iso}"]`);
// What refusing must leave: the text, the part's text, and whether the calendar is open.
const state = (el) => [el.value, textOf(el).textContent, el.open];
const keys = (...list) => async (el) => { el.focus(); await drive(list.map((press) => ({ press }))); };
const replaced = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertReplacementText', data });
const typing = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertText', data });
const cleared = { ctor: 'InputEvent', composed: true, inputType: 'deleteContentBackward', data: null };
const locale = (extra = ' value="2026-11-18"') => `<ui-locale dates="locale">${box(extra)}</ui-locale>`;
const inner = (root) => root.querySelector('ui-date-picker');
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-date-picker: typing proposes the text', markup: box(''), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ type: '2' }]); }, changes: [to('2', '', 'input-change', 'keyboard')], input: typing('2'), events: ['beforechange', 'input'] },
  { name: 'ui-date-picker: Enter on a day chooses it', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'ArrowRight', 'Enter'), changes: [to('2026-11-19', '2026-11-18', 'item-press', 'keyboard')], input: replaced('2026-11-19') },
  { name: 'ui-date-picker: Space on a day chooses it', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'ArrowDown', 'Space'), changes: [to('2026-11-25', '2026-11-18', 'item-press', 'keyboard')], input: replaced('2026-11-25') },
  { name: 'ui-date-picker: a real mouse click on a day chooses it', markup: box(), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }]); await el.settled; await drive([{ click: mid(day(el, '2026-11-24')) }]); }, changes: [to('2026-11-24', '2026-11-18', 'item-press', 'mouse')], input: replaced('2026-11-24') },
  { name: 'ui-date-picker: Enter on the chosen day is no change', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'Enter'), changes: [] },
  { name: 'ui-date-picker: Escape and Down only open and close the calendar', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'ArrowRight', 'Escape'), changes: [] },
  { name: "ui-date-picker: an agent's setValue", markup: box(), key: 'value', state, action: ['setValue', '2026-12-25'], changes: [to('2026-12-25', '2026-11-18', 'imperative', 'agent')], input: replaced('2026-12-25') },
  { name: "ui-date-picker: an agent's clear", markup: box(), key: 'value', state, action: ['clear'], changes: [to('', '2026-11-18', 'imperative', 'agent')], input: cleared },
  { name: 'ui-date-picker: disabled, a key and setValue change nothing', markup: box(' disabled'), key: 'value', state, gesture: async (el) => { textOf(el).focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); el.setValue('x'); }, changes: [] },
  { name: 'ui-date-picker: a property write and the calendar opening fire nothing', markup: box(), key: 'value', state, gesture: (el) => { el.value = '2026-12-01'; el.open = true; el.open = false; }, changes: [] },
  { name: 'ui-date-picker: a form reset fires nothing', markup: `<form>${box()}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = '2026-01-01'; el.closest('form').reset(); }, changes: [] },
  // Under the locale's dates (D130, P12): the text is the language's form; the detail, the value and the input are canonical.
  { name: 'ui-date-picker: under the locale\'s dates, Enter on a day proposes ISO and the event carries the text shown', markup: locale(), pick: inner, key: 'value', state, gesture: keys('ArrowDown', 'ArrowRight', 'Enter'), changes: [to('2026-11-19', '2026-11-18', 'item-press', 'keyboard')], input: replaced('11/19/2026') },
  { name: "ui-date-picker: under the locale's dates, an agent's setValue of ISO shows the language's text", markup: locale(), pick: inner, key: 'value', state, action: ['setValue', '2026-12-25'], changes: [to('2026-12-25', '2026-11-18', 'imperative', 'agent')], input: replaced('2026-12-25') },
  { name: "ui-date-picker: under the locale's dates, an agent's setValue of the language's text is bad input and still proposes it as written", markup: locale(), pick: inner, key: 'value', state, action: ['setValue', '12/25/2026'], changes: [to('12/25/2026', '2026-11-18', 'imperative', 'agent')], input: replaced('12/25/2026') },
];
