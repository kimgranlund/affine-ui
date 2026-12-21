// The beforechange rows of ui-select: the shape every rows file copies is in ../beforechange.test.js, an example in toggle.js.
import { drive, mid, listOf } from '../harness.js';

/** What `static agent` must hold on each tag of this file. setOpen and close change `open`, a key under `state`, and no value: their rows say so with `changesState`. */
export const agents = {
  'ui-select': { component: 'select', key: 'value', state: ['open', 'placeholder', 'required', 'values', 'multiple'], actions: ['setValue', 'setValues', 'setOpen', 'close'], items: 'items' },
};

const options = '<ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option><ui-option value="jp">Japan</ui-option><ui-option value="de" disabled>Germany</ui-option>';
const select = (extra = '', inner = options) => `<ui-select aria-label="Region" value="eu"${extra}><div data-part="list">${inner}</div></ui-select>`;
const at = (el, value) => el.querySelector(`ui-option[value="${value}"]`);

// A pick from the keyboard: focus, open on the chosen option (eu), move down one, then the picking key.
const keys = (...rest) => async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }, { press: 'ArrowDown' }, ...rest.map((press) => ({ press }))]); };
// A real mouse: press the box to open it, then click an option.
const mouse = (value) => async (el) => { await drive([{ click: mid(el) }]); await drive([{ click: mid(at(el, value)) }]); };
// Press on the box, move onto an option and release: the press that opened the list picks.
const release = (value) => async (el) => { await drive([{ down: mid(el) }]); await drive([{ move: mid(at(el, value)) }, { up: mid(at(el, value)) }]); };
// What an option's own click reports with no event of its own to pass: a script's click on one, with the list open.
const optionClick = (value) => (el) => { el.open = true; at(el, value).click(); };
// A script's click on an option and the actions: what a disabled select, or a disabled option, must ignore.
const scriptPick = (value) => (el) => { el.open = true; at(el, value).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); el.setValue(value); };
// What refusing must leave as it was: the value, whether the list shows, the text the box shows and which option reads selected.
const state = (el) => [el.value, el.open, el.querySelector(':scope > [data-part="value"]')?.textContent, [...el.querySelectorAll('ui-option')].map((o) => o.internals.ariaSelected)];
const many = (el) => [[...el.values], ...state(el).slice(1)];
const held = (value, text, selected) => [value, false, text, ['eu', 'us', 'jp', 'de'].map((v) => String(v === selected))];
const to = (value, previous, reason, source) => ({ value, previous, reason, source });

const rows = [
  { name: 'ui-select: Enter on the open list', markup: select(), key: 'value', state, gesture: keys('Enter'), changes: [to('us', 'eu', 'item-press', 'keyboard')] },
  { name: 'ui-select: Space on the open list', markup: select(), key: 'value', state, gesture: keys('Space'), changes: [to('us', 'eu', 'item-press', 'keyboard')] },
  { name: 'ui-select: Tab on the open list', markup: select(), key: 'value', state, gesture: keys('Tab'), changes: [to('us', 'eu', 'item-press', 'keyboard')] },
  { name: 'ui-select: Alt+Up on the open list', markup: select(), key: 'value', state, gesture: keys('Alt+ArrowUp'), changes: [to('us', 'eu', 'item-press', 'keyboard')] },
  { name: 'ui-select: a real mouse click on an option', markup: select(), key: 'value', state, gesture: mouse('jp'), changes: [to('jp', 'eu', 'item-press', 'mouse')] },
  { name: 'ui-select: a mouse release over an option after the press that opened the list', markup: select(), key: 'value', state, gesture: release('us'), changes: [to('us', 'eu', 'item-press', 'mouse')] },
  // A page listener that opens the list again after a pick finds it open: the list closes inside the write, before input and change.
  { name: 'ui-select: a change listener that sets open keeps the list open after a pick', markup: select(), key: 'value', state, setup: (el) => el.addEventListener('change', () => { el.open = true; }), gesture: keys('Enter'), changes: [to('us', 'eu', 'item-press', 'keyboard')], after: { of: (el) => el.open, is: true } },
  { name: 'ui-select: an input listener that sets open keeps the list open after a pick', markup: select(), key: 'value', state, setup: (el) => el.addEventListener('input', () => { el.open = true; }), gesture: mouse('jp'), changes: [to('jp', 'eu', 'item-press', 'mouse')], after: { of: (el) => el.open, is: true } },
  // The option calls pick() with no event: the select hands it the click being dispatched, so a script's click reads virtual and not programmatic.
  { name: "ui-select: a script's click() on an option", markup: select(), key: 'value', state, gesture: optionClick('us'), changes: [to('us', 'eu', 'item-press', 'virtual')] },
  { name: 'ui-select: Enter on the chosen option is no change, and the list closes', markup: select(), key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'ArrowDown' }, { press: 'Enter' }]); }, changes: [] },
  { name: "ui-select: an agent's setValue by value", markup: select(), key: 'value', state, action: ['setValue', 'jp'], changes: [to('jp', 'eu', 'imperative', 'agent')] },
  { name: "ui-select: an agent's setValue by label", markup: select(), key: 'value', state, action: ['setValue', 'Japan'], changes: [to('jp', 'eu', 'imperative', 'agent')] },
  { name: "ui-select: a script's setValue", markup: select(), key: 'value', state, action: ['setValue', 'us'], as: null, changes: [to('us', 'eu', 'imperative', 'programmatic')] },
  { name: 'ui-select: setValue leaves the list as it is', markup: select(), key: 'value', state: (el) => { el.open = true; return state(el); }, action: ['setValue', 'us'], changes: [to('us', 'eu', 'imperative', 'agent')], refused: [ 'eu', true, 'Europe', ['true', 'false', 'false', 'false'] ] },
  { name: 'ui-select: setValue to the value it has is no change', markup: select(), key: 'value', state, action: ['setValue', 'eu'], changes: [] },
  { name: 'ui-select: setValue to nothing the list names is no change', markup: select(), key: 'value', state, action: ['setValue', 'Mars'], changes: [] },
  { name: 'ui-select: setValue to a disabled option is no change', markup: select(), key: 'value', state, action: ['setValue', 'de'], changes: [] },
  { name: 'ui-select: a placeholder select picks its first value', markup: select(' placeholder="Choose" value=""').replace(' value="eu"', ''), key: 'value', state: (el) => [el.value, el.open], action: ['setValue', 'Europe'], changes: [to('eu', '', 'imperative', 'agent')] },
  { name: "ui-select: items() lists the options", markup: select(), key: 'value', state, action: ['items'], as: null, returns: [{ value: 'eu', label: 'Europe' }, { value: 'us', label: 'United States' }, { value: 'jp', label: 'Japan' }, { value: 'de', label: 'Germany', disabled: true }], changes: [] },
  // multiple: the change is of `values`, and a pick, allowed or refused, leaves the list open.
  { name: 'ui-select multiple: Enter on the open list', markup: select(' multiple'), key: 'values', state: many, gesture: keys('Enter'), changes: [to(['eu', 'us'], ['eu'], 'item-press', 'keyboard')], refused: [['eu'], true, 'Europe', ['true', 'false', 'false', 'false']] },
  { name: "ui-select multiple: an agent's setValues", markup: select(' multiple'), key: 'values', state: many, action: ['setValues', ['jp', 'United States']], changes: [to(['us', 'jp'], ['eu'], 'imperative', 'agent')] },
  // The list actions change no value, so no beforechange; they say whether the list changed.
  { name: 'ui-select: setOpen opens the list and fires nothing', markup: select(), key: 'value', state, action: ['setOpen', true], returns: true, changes: [], changesState: 'open' },
  { name: "ui-select: an agent's close closes the open list and fires nothing", markup: select(), key: 'value', state, setup: (el) => { el.open = true; }, action: ['close'], returns: true, changes: [], changesState: 'open' },
  { name: "ui-select: an agent's setOpen(false) closes the open list", markup: select(), key: 'value', state, setup: (el) => { el.open = true; }, action: ['setOpen', false], returns: true, changes: [], changesState: 'open' },
  { name: 'ui-select: close closes the open list and fires nothing', markup: select(), key: 'value', state, gesture: (el) => { el.open = true; if (el.close() !== true || el.open) throw new Error('close() must close the open list and return true'); }, changes: [] },
  // A browser delivers no real click to a disabled form-associated element, so everything here comes from a script.
  { name: 'ui-select: disabled, a dispatched click on an option and setValue change nothing', markup: select(' disabled'), key: 'value', state, gesture: scriptPick('us'), changes: [] },
  { name: 'ui-select: in a disabled fieldset, a dispatched click on an option and setValue change nothing', markup: `<form><fieldset disabled>${select()}</fieldset></form>`, pick: (root) => root.querySelector('ui-select'), key: 'value', state, gesture: scriptPick('us'), changes: [] },
  { name: 'ui-select: a disabled option, a dispatched click on it changes nothing', markup: select(), key: 'value', state, gesture: (el) => { el.open = true; at(el, 'de').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, changes: [] },
  // What fires nothing, as before: a script's write, a reset, the value attribute, and the chosen option leaving.
  { name: 'ui-select: a property write fires nothing', markup: select(), key: 'value', state, gesture: (el) => { el.value = 'jp'; }, changes: [] },
  { name: 'ui-select: a form reset fires nothing', markup: `<form>${select()}</form>`, pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = 'jp'; el.closest('form').reset(); }, changes: [] },
  { name: 'ui-select: a change of the value attribute fires nothing', markup: select(), key: 'value', state, gesture: (el) => { el.setAttribute('value', 'us'); }, changes: [] },
  { name: 'ui-select: the chosen option leaving fires nothing', markup: select(), key: 'value', state, gesture: (el) => { at(el, 'eu').remove(); }, changes: [] },
  { name: 'ui-select: options arriving fire nothing', markup: `<ui-select aria-label="Region"><div data-part="list"></div></ui-select>`, key: 'value', state, gesture: (el) => { listOf(el).innerHTML = options; }, changes: [] },
];

// A refusal leaves the value, the text the box shows and the selected option, and the list closes as after any pick.
for (const row of rows) if (row.gesture && row.changes.length && !('refused' in row)) row.refused = held('eu', 'Europe', 'eu');

export default rows;
