// The beforechange rows of ui-otp: the shape every rows file copies is in ../beforechange.test.js. Key `value`, the code typed.
import '../../components/otp/otp.define.js';
import { drive, textOf } from '../harness.js';

export const agents = {
  'ui-otp': { component: 'otp', key: 'value', state: ['length', 'placeholder', 'required', 'digits'], actions: ['setValue', 'clear'] },
};

const box = (extra = '') => `<ui-otp aria-label="Code" length="4"${extra}></ui-otp>`;
// What refusing must leave: the value and the text part's text.
const state = (el) => [el.value, textOf(el).textContent];
const typing = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertText', data });
const replaced = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertReplacementText', data });
const cleared = { ctor: 'InputEvent', composed: true, inputType: 'deleteContentBackward', data: null };
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-otp: typing proposes the code', markup: box(), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ type: '1' }]); }, changes: [to('1', '', 'input-change', 'keyboard')], input: typing('1'), events: ['beforechange', 'input'] },
  { name: "ui-otp: an agent's setValue", markup: box(), key: 'value', state, action: ['setValue', '9876'], changes: [to('9876', '', 'imperative', 'agent')], input: replaced('9876') },
  { name: "ui-otp: a script's setValue", markup: box(), key: 'value', state, action: ['setValue', '55'], as: null, changes: [to('55', '', 'imperative', 'programmatic')], input: replaced('55') },
  { name: "ui-otp: an agent's clear", markup: box(' value="1234"'), key: 'value', state, action: ['clear'], changes: [to('', '1234', 'imperative', 'agent')], input: cleared },
  { name: 'ui-otp: disabled, a key and setValue change nothing', markup: box(' disabled'), key: 'value', state, gesture: async (el) => { textOf(el).focus(); await drive([{ type: '1' }]); el.setValue('x'); }, changes: [] },
  { name: 'ui-otp: a property write and a length change fire nothing', markup: box(), key: 'value', state, gesture: (el) => { el.value = '12'; el.length = 3; }, changes: [] },
  { name: 'ui-otp: a form reset fires nothing', markup: `<form>${box(' value="12"')}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = '99'; el.closest('form').reset(); }, changes: [] },
  { name: 'ui-otp digits: typing a digit after a letter proposes the digit alone', markup: box(' digits'), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ type: 'a1' }]); }, changes: [to('1', '', 'input-change', 'keyboard')], input: typing('1'), events: ['beforechange', 'input'] },
  { name: "ui-otp digits: an agent's setValue keeps the digits", markup: box(' digits'), key: 'value', state, action: ['setValue', '98-76'], changes: [to('9876', '', 'imperative', 'agent')], input: replaced('9876') },
  { name: 'ui-otp digits: a letter, and a write of the property, fire nothing', markup: box(' digits'), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ type: 'x' }]); el.value = '1b2'; }, changes: [] },
];
