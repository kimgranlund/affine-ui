// The beforechange rows of ui-disclosure: the shape every rows file copies is in ../beforechange.test.js. Key `open`.
// The press lands on the summary part; the row's control (the root) is what proposes.
import '../../components/disclosure/disclosure.define.js';
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-disclosure': { component: 'disclosure', key: 'open', actions: ['setOpen', 'toggle'] },
};

const summaryOf = (el) => el.querySelector('[data-part="summary"]');
const click = (el) => drive([{ click: mid(summaryOf(el)) }]);
const key = (k) => async (el) => { summaryOf(el).focus(); await drive([{ press: k }]); };
const on = { value: true, previous: false };
const off = { value: false, previous: true };
// What refusing must leave as it was: the property, what assistive technology reads, the panel and the state.
const state = (el) => [el.open, summaryOf(el).getAttribute('aria-expanded'), el.querySelector('[data-part="panel"]').hidden, el.matches(':state(open)')];
const body = '<span data-part="summary">Shipping</span><div data-part="panel"><p>Two days.</p></div>';
const markup = `<ui-disclosure>${body}</ui-disclosure>`;
const opened = `<ui-disclosure open>${body}</ui-disclosure>`;

const rows = [
  { name: 'ui-disclosure: a real mouse click on the summary', markup, key: 'open', state, gesture: click, changes: [{ ...on, reason: 'press', source: 'mouse' }] },
  { name: 'ui-disclosure: Enter on the summary', markup, key: 'open', state, gesture: key('Enter'), changes: [{ ...on, reason: 'press', source: 'keyboard' }] },
  { name: 'ui-disclosure: Space on the summary', markup, key: 'open', state, gesture: key('Space'), changes: [{ ...on, reason: 'press', source: 'keyboard' }] },
  { name: 'ui-disclosure: a click closes it', markup: opened, key: 'open', state, gesture: click, changes: [{ ...off, reason: 'press', source: 'mouse' }] },
  { name: "ui-disclosure: a script's click() on the summary", markup, key: 'open', state, gesture: (el) => summaryOf(el).click(), changes: [{ ...on, reason: 'press', source: 'virtual' }] },
  { name: 'ui-disclosure: a click on a summary inside a heading', markup: '<ui-disclosure><h3><span data-part="summary">Returns</span></h3><div data-part="panel"><p>Thirty days.</p></div></ui-disclosure>', key: 'open', state, gesture: click, changes: [{ ...on, reason: 'press', source: 'mouse' }] },
  // A native button makes its own click after the key's dispatch, with no pointer: core/change.js reads that click as `virtual`.
  { name: 'ui-disclosure: Enter on a native button summary proposes once', markup: '<ui-disclosure><button type="button" data-part="summary">More</button><div data-part="panel"><p>Advanced.</p></div></ui-disclosure>', key: 'open', state, gesture: key('Enter'), changes: [{ ...on, reason: 'press', source: 'virtual' }] },
  { name: "ui-disclosure: an agent's setOpen(true)", markup, key: 'open', state, action: ['setOpen', true], changes: [{ ...on, reason: 'imperative', source: 'agent' }] },
  { name: "ui-disclosure: an agent's toggle()", markup: opened, key: 'open', state, action: ['toggle'], changes: [{ ...off, reason: 'imperative', source: 'agent' }] },
  { name: "ui-disclosure: a script's toggle()", markup, key: 'open', state, action: ['toggle'], as: null, changes: [{ ...on, reason: 'imperative', source: 'programmatic' }] },
  { name: 'ui-disclosure: setOpen to the value it has is no change', markup, key: 'open', state, action: ['setOpen', false], changes: [] },
  // A span summary is not a form control, so a real click reaches it while disabled: the element's own test is what stops it.
  { name: 'ui-disclosure: disabled, a real click, Space and setOpen change nothing', markup: `<ui-disclosure disabled>${body}</ui-disclosure>`, key: 'open', state, gesture: async (el) => { await click(el); await key('Space')(el); el.setOpen(true); }, changes: [] },
  { name: 'ui-disclosure: a property write fires nothing', markup, key: 'open', state, gesture: (el) => { el.open = true; }, changes: [] },
];

export default rows;
