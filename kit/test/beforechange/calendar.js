// The beforechange rows of ui-calendar: the shape every rows file copies is in ../beforechange.test.js. Key `value`, an ISO date.
import '../../components/calendar/calendar.define.js';
import { drive, mid } from '../harness.js';

export const agents = {
  'ui-calendar': { component: 'calendar', key: 'value', state: ['min', 'max', 'weekStart', 'disabled', 'range'], actions: ['setValue', 'clear'] },
};

const box = (extra = ' value="2026-11-18"') => `<ui-calendar lang="en" aria-label="Departure"${extra}></ui-calendar>`;
const at = (el, iso) => el.querySelector(`[data-part="day"][data-date="${iso}"]`);
// What refusing must leave: the value and each day's aria-selected.
const state = (el) => [el.value, [...el.querySelectorAll('[data-part="day"]')].map((d) => d.getAttribute('aria-selected'))];
const keys = (...list) => async (el) => { el.focus(); await drive(list.map((press) => ({ press }))); };
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

export default [
  { name: 'ui-calendar: Enter on a day chooses it', markup: box(), key: 'value', state, gesture: keys('ArrowRight', 'Enter'), changes: [to('2026-11-19', '2026-11-18', 'item-press', 'keyboard')] },
  { name: 'ui-calendar: Space on a day chooses it', markup: box(), key: 'value', state, gesture: keys('ArrowDown', 'Space'), changes: [to('2026-11-25', '2026-11-18', 'item-press', 'keyboard')] },
  { name: 'ui-calendar: a real mouse click on a day chooses it', markup: box(), key: 'value', state, gesture: async (el) => { await drive([{ click: mid(at(el, '2026-11-24')) }]); }, changes: [to('2026-11-24', '2026-11-18', 'item-press', 'mouse')] },
  { name: 'ui-calendar: Enter on the chosen day is no change', markup: box(), key: 'value', state, gesture: keys('Enter'), changes: [] },
  { name: 'ui-calendar: moving by keys proposes nothing', markup: box(), key: 'value', state, gesture: keys('ArrowRight', 'PageDown', 'Shift+PageUp', 'Home'), changes: [] },
  { name: "ui-calendar: an agent's setValue", markup: box(), key: 'value', state, action: ['setValue', '2026-12-01'], changes: [to('2026-12-01', '2026-11-18', 'imperative', 'agent')] },
  { name: "ui-calendar: a script's setValue", markup: box(), key: 'value', state, action: ['setValue', '2026-11-02'], as: null, changes: [to('2026-11-02', '2026-11-18', 'imperative', 'programmatic')] },
  { name: "ui-calendar: an agent's clear", markup: box(), key: 'value', state, action: ['clear'], changes: [to('', '2026-11-18', 'imperative', 'agent')] },
  { name: 'ui-calendar: setValue outside min and max, or of no date, is no change', markup: box(' value="2026-11-18" min="2026-11-10" max="2026-11-20"'), key: 'value', state, action: ['setValue', '2026-11-25'], changes: [], returns: false },
  { name: 'ui-calendar: Enter on a day outside min and max is no change', markup: box(' value="2026-11-18" max="2026-11-19"'), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowRight' }]); at(el, '2026-11-21').focus(); await drive([{ press: 'Enter' }]); }, changes: [] },
  { name: 'ui-calendar: disabled, a key, a click and setValue change nothing', markup: box(' value="2026-11-18" disabled'), key: 'value', state, gesture: async (el) => { at(el, '2026-11-19').click(); el.setValue('2026-11-20'); }, changes: [] },
  { name: 'ui-calendar range: the second day proposes both, in order', markup: box(' range value="2026-11-18/2026-11-18"'), key: 'value', state, gesture: keys('Enter', 'ArrowLeft', 'Enter'), changes: [to('2026-11-17/2026-11-18', '2026-11-18/2026-11-18', 'item-press', 'keyboard')] },
  { name: 'ui-calendar range: the first day alone proposes nothing', markup: box(' range value="2026-11-18/2026-11-18"'), key: 'value', state, gesture: keys('ArrowRight', 'Enter', 'Escape'), changes: [] },
  { name: "ui-calendar range: an agent's setValue", markup: box(' range'), key: 'value', state, action: ['setValue', '2026-11-30/2026-12-02'], changes: [to('2026-11-30/2026-12-02', '', 'imperative', 'agent')] },
  { name: 'ui-calendar range: setValue out of order, or of one date, is no change', markup: box(' range'), key: 'value', state, gesture: (el) => { el.setValue('2026-12-02/2026-11-30'); el.setValue('2026-12-02'); }, changes: [] },
  { name: 'ui-calendar: a property write and the value attribute fire nothing', markup: box(), key: 'value', state, gesture: (el) => { el.value = '2026-11-22'; el.setAttribute('value', '2026-11-23'); }, changes: [] },
];
