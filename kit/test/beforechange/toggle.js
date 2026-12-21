// The beforechange rows of ui-checkbox and ui-switch (UIToggleElement): the shape every rows file copies is in ../beforechange.test.js.
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-checkbox': { component: 'checkbox', key: 'checked', state: ['indeterminate', 'required'], actions: ['setChecked', 'toggle'] },
  'ui-switch': { component: 'switch', key: 'checked', state: ['required'], actions: ['setChecked', 'toggle'] },
};

// A press: a real mouse click, Space and (switch only) Enter, each from the keyboard while focused.
const click = (el) => drive([{ click: mid(el) }]);
const key = (k) => async (el) => { el.focus(); await drive([{ press: k }]); };
const scriptClick = (el) => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); el.setChecked(true); };
const on = { value: true, previous: false };
const off = { value: false, previous: true };
// What refusing must leave as it was: the property and what assistive technology reads.
const state = (el) => [el.checked, el.internals.ariaChecked, el.matches(':state(checked)')];

const rows = [];
for (const tag of ['ui-checkbox', 'ui-switch']) {
  const markup = `<${tag}>Updates</${tag}>`;
  rows.push(
    { name: `${tag}: a real mouse click`, markup, key: 'checked', state, gesture: click, changes: [{ ...on, reason: 'press', source: 'mouse' }] },
    { name: `${tag}: Space`, markup, key: 'checked', state, gesture: key('Space'), changes: [{ ...on, reason: 'press', source: 'keyboard' }] },
    { name: `${tag}: a script's click()`, markup, key: 'checked', state, gesture: (el) => el.click(), changes: [{ ...on, reason: 'press', source: 'virtual' }] },
    { name: `${tag}: a click turns it off`, markup: `<${tag} checked>Updates</${tag}>`, key: 'checked', state, gesture: click, changes: [{ ...off, reason: 'press', source: 'mouse' }] },
    { name: `${tag}: an agent's setChecked(true)`, markup, key: 'checked', state, action: ['setChecked', true], changes: [{ ...on, reason: 'imperative', source: 'agent' }] },
    { name: `${tag}: an agent's toggle()`, markup: `<${tag} checked>Updates</${tag}>`, key: 'checked', state, action: ['toggle'], changes: [{ ...off, reason: 'imperative', source: 'agent' }] },
    { name: `${tag}: a script's toggle()`, markup, key: 'checked', state, action: ['toggle'], as: null, changes: [{ ...on, reason: 'imperative', source: 'programmatic' }] },
    { name: `${tag}: setChecked to the value it has is no change`, markup, key: 'checked', state, action: ['setChecked', false], changes: [] },
    // A browser delivers no real click to a disabled form-associated element, so the click comes from a script: the handler's own isDisabled test is what stops it.
    { name: `${tag}: disabled, a dispatched click and setChecked change nothing`, markup: `<${tag} disabled>Updates</${tag}>`, key: 'checked', state, gesture: scriptClick, changes: [] },
    { name: `${tag}: in a disabled fieldset, a dispatched click and setChecked change nothing`, markup: `<form><fieldset disabled><${tag}>Updates</${tag}></fieldset></form>`, pick: (root) => root.querySelector(tag), key: 'checked', state, gesture: scriptClick, changes: [] },
    { name: `${tag}: a property write fires nothing`, markup, key: 'checked', state, gesture: (el) => { el.checked = true; }, changes: [] },
    { name: `${tag}: a form reset fires nothing`, markup: `<form><${tag} checked>Updates</${tag}></form>`, pick: (root) => root.firstElementChild, key: 'checked', state, gesture: (el) => { el.checked = false; el.closest('form').reset(); }, changes: [] },
  );
}
rows.push(
  { name: 'ui-switch: Enter', markup: '<ui-switch>Updates</ui-switch>', key: 'checked', state, gesture: key('Enter'), changes: [{ ...on, reason: 'press', source: 'keyboard' }] },
  // `log` hears one more event type, here the click a press proposes from; refusing leaves the click heard.
  { name: 'ui-checkbox: the click comes before its beforechange', markup: '<ui-checkbox>Updates</ui-checkbox>', key: 'checked', state, log: ['click'], gesture: click, changes: [{ ...on, reason: 'press', source: 'mouse' }], events: ['click', 'beforechange', 'input', 'change'] },
  { name: 'ui-checkbox: Enter is no press', markup: '<ui-checkbox>Updates</ui-checkbox>', key: 'checked', state, gesture: key('Enter'), changes: [] },
  {
    // A known gap (docs/STATE.md): an allowed change marks the box user-invalid. Refusing must leave it, and its value, alone.
    name: 'ui-switch inside a required ui-input: only the switch proposes, and refusing leaves the input as it was',
    markup: '<form><ui-input aria-label="Search" required><ui-switch aria-label="Exact"></ui-switch></ui-input></form>',
    pick: (root) => root.querySelector('ui-switch'),
    key: 'checked',
    state: (el) => { const box = el.closest('ui-input'); return [...state(el), box.value, box.matches(':state(user-invalid)')]; },
    gesture: click,
    changes: [{ ...on, reason: 'press', source: 'mouse' }],
  },
);

export default rows;
