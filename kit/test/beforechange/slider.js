// The beforechange rows of ui-slider: the shape every rows file copies is in ../beforechange.test.js, the example in toggle.js.
// A press at the box's left edge reads 0 and one at its right edge reads 100 (the share is held inside the range), whatever the thumb's width.
import { drive } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-slider': { component: 'slider', key: 'value', state: ['min', 'max', 'step', 'range', 'gap', 'origin', 'orientation'], actions: ['setValue', 'increment', 'decrement'], commits: ['value'] },
};

const markup = '<ui-slider aria-label="Size"></ui-slider>';
// What refusing must leave as it was: the property, what assistive technology reads, and where the thumb is drawn.
const state = (el) => [el.value, el.internals.ariaValueNow, el.style.getPropertyValue('--pn')];
const left = (el) => { el.scrollIntoView(); const b = el.getBoundingClientRect(); return [Math.round(b.left + 1), Math.round(b.top + b.height / 2)]; };
const right = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.right - 1), Math.round(b.top + b.height / 2)]; };
const key = (k) => async (el) => { el.focus(); await drive([{ press: k }]); };
const step = (value, k) => ({ name: `ui-slider: ${k}`, markup, key: 'value', state, gesture: key(k), changes: [{ value, previous: '50', reason: 'step-key', source: 'keyboard' }] });
// A pointer of a given type, from a script: a drag cannot hold a capture for an id the browser never made, so these are a press and a release or a cancel.
const send = (el, type, pointerType, init = {}) => el.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, pointerType, button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: left(el)[0], clientY: left(el)[1], ...init }));
const tap = (pointerType) => (el) => { send(el, 'pointerdown', pointerType); send(el, 'pointerup', pointerType); };
const cancelled = (pointerType) => (el) => { send(el, 'pointerdown', pointerType); send(el, 'pointercancel', pointerType); };
const scriptInput = (el) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  send(el, 'pointerdown', 'mouse');
  el.setValue(80); el.increment(); el.decrement();
};
const events = ['beforechange', 'input', 'beforechange', 'input', 'change'];

const rows = [
  step('51', 'ArrowRight'), step('49', 'ArrowDown'), step('0', 'Home'), step('100', 'End'), step('60', 'PageUp'),
  { name: 'ui-slider: a key at the end of the range proposes nothing', markup: '<ui-slider aria-label="Size" value="100"></ui-slider>', key: 'value', state, gesture: key('ArrowRight'), changes: [] },
  { name: 'ui-slider: a key with Ctrl held proposes nothing', markup, key: 'value', state, gesture: async (el) => { el.focus(); await drive([{ press: 'Control+ArrowRight' }]); }, changes: [] },
  // A real mouse click: the press jumps the thumb (track-press, input), the release announces change with no beforechange of its own.
  { name: 'ui-slider: a mouse press on the track, and its release', markup, key: 'value', state, gesture: (el) => drive([{ click: left(el) }]), changes: [{ value: '0', previous: '50', reason: 'track-press', source: 'mouse' }] },
  {
    // The press and one move of a real drag. Refused, both are proposed and nothing moves: the drag carried on past the refused press.
    name: 'ui-slider: a mouse drag, press then move, and its release fires change once',
    markup, key: 'value', state,
    gesture: (el) => drive([{ down: left(el) }, { move: right(el) }, { up: right(el) }]),
    changes: [{ value: '0', previous: '50', reason: 'track-press', source: 'mouse' }, { value: '100', previous: '0', reason: 'drag', source: 'mouse' }],
    events, refusedEvents: ['beforechange', 'beforechange', 'beforechange'], // the press, the move, and the move that drive makes to the release point: each refused move proposes again
  },
  {
    // A page that refuses the press and allows the move: the thumb stays at the press, moves with the drag, and the release fires change,
    // since the value is no longer what it was at the press.
    name: 'ui-slider: a refused press, then an allowed move, and the release fires change',
    markup, key: 'value', state,
    setup: (el) => el.addEventListener('beforechange', (e) => { if (e.detail.reason === 'track-press') e.preventDefault(); }),
    gesture: (el) => drive([{ down: left(el) }, { move: right(el) }, { up: right(el) }]),
    changes: [{ value: '0', previous: '50', reason: 'track-press', source: 'mouse' }, { value: '100', previous: '50', reason: 'drag', source: 'mouse' }],
    events: ['beforechange', 'beforechange', 'input', 'change'], refusedEvents: ['beforechange', 'beforechange', 'beforechange'],
    after: { of: state, is: ['100', '100', '1'] },
  },
  { name: 'ui-slider: a touch press, and its release', markup, key: 'value', state, gesture: tap('touch'), changes: [{ value: '0', previous: '50', reason: 'track-press', source: 'touch' }] },
  { name: 'ui-slider: a pen press, and its release', markup, key: 'value', state, gesture: tap('pen'), changes: [{ value: '0', previous: '50', reason: 'track-press', source: 'pen' }] },
  ...['touch', 'pen'].map((type) => ({
    // The browser took the touch for a scroll: the value goes back with one input, reason drag, and it cannot be refused. Refused, the press moved nothing and the cancel proposes nothing.
    name: `ui-slider: a ${type} pointercancel restores the value, and the restore is not cancelable`,
    markup, key: 'value', state, gesture: cancelled(type),
    changes: [{ value: '0', previous: '50', reason: 'track-press', source: type }, { value: '50', previous: '0', reason: 'drag', source: type, cancelable: false }],
    events: ['beforechange', 'input', 'beforechange', 'input'],
  })),
  { name: "ui-slider: an agent's setValue snaps the value it proposes", markup: '<ui-slider aria-label="Size" min="0" max="10" step="3" value="0"></ui-slider>', key: 'value', state, action: ['setValue', 5], changes: [{ value: '6', previous: '0', reason: 'imperative', source: 'agent' }] },
  { name: "ui-slider: an agent's setValue as text", markup, key: 'value', state, action: ['setValue', '30'], changes: [{ value: '30', previous: '50', reason: 'imperative', source: 'agent' }] },
  { name: "ui-slider: an agent's increment()", markup, key: 'value', state, action: ['increment'], changes: [{ value: '51', previous: '50', reason: 'imperative', source: 'agent' }] },
  { name: "ui-slider: an agent's decrement()", markup, key: 'value', state, action: ['decrement'], changes: [{ value: '49', previous: '50', reason: 'imperative', source: 'agent' }] },
  { name: "ui-slider: a script's decrement()", markup, key: 'value', state, action: ['decrement'], as: null, changes: [{ value: '49', previous: '50', reason: 'imperative', source: 'programmatic' }] },
  { name: 'ui-slider range: a key on the low handle', markup: '<ui-slider range aria-label="Price" value="20/80"></ui-slider>', key: 'value', state: (el) => [el.value, el.style.getPropertyValue('--pl'), el.style.getPropertyValue('--pn')], gesture: key('ArrowRight'), changes: [{ value: '21/80', previous: '20/80', reason: 'step-key', source: 'keyboard' }] },
  { name: 'ui-slider vertical: a mouse press at the top', markup: '<ui-slider orientation="vertical" aria-label="Size"></ui-slider>', key: 'value', state, gesture: (el) => { el.scrollIntoView(); const b = el.getBoundingClientRect(); return drive([{ click: [Math.round(b.left + b.width / 2), Math.round(b.top + 1)] }]); }, changes: [{ value: '100', previous: '50', reason: 'track-press', source: 'mouse' }] },
  { name: "ui-slider range: an agent's setValue", markup: '<ui-slider range aria-label="Price" value="20/80"></ui-slider>', key: 'value', state, action: ['setValue', '30/60'], changes: [{ value: '30/60', previous: '20/80', reason: 'imperative', source: 'agent' }] },
  { name: 'ui-slider range gap: End on the low handle stops a gap before the high one', markup: '<ui-slider range gap="15" step="10" aria-label="Price" value="20/80"></ui-slider>', key: 'value', state: (el) => [el.value, el.style.getPropertyValue('--pl')], gesture: key('End'), changes: [{ value: '60/80', previous: '20/80', reason: 'step-key', source: 'keyboard' }] },
  { name: 'ui-slider range gap: a key against the gap proposes nothing', markup: '<ui-slider range gap="20" aria-label="Price" value="60/80"></ui-slider>', key: 'value', state, gesture: key('ArrowRight'), changes: [] },
  { name: "ui-slider range gap: an agent's setValue closer than the gap", markup: '<ui-slider range gap="20" aria-label="Price" value="20/80"></ui-slider>', key: 'value', state, action: ['setValue', '95/97'], changes: [{ value: '80/100', previous: '20/80', reason: 'imperative', source: 'agent' }] },
  { name: 'ui-slider range gap: decrement against the gap is no change', markup: '<ui-slider range gap="20" aria-label="Price" value="60/80"></ui-slider>', key: 'value', state, action: ['decrement'], changes: [] },
  { name: 'ui-slider: setValue to a value that snaps to the one it has is no change', markup, key: 'value', state, action: ['setValue', 50.2], changes: [] },
  { name: 'ui-slider: increment at max is no change', markup: '<ui-slider aria-label="Size" value="100"></ui-slider>', key: 'value', state, action: ['increment'], changes: [] },
  // A browser delivers no key or press to a disabled custom element's handlers as a user would; a script's own events and actions must change nothing.
  { name: 'ui-slider: disabled, a dispatched key and press and every action change nothing', markup: '<ui-slider aria-label="Size" disabled></ui-slider>', key: 'value', state, gesture: scriptInput, changes: [] },
  { name: 'ui-slider: in a disabled fieldset, a dispatched key and press and every action change nothing', markup: '<form><fieldset disabled><ui-slider aria-label="Size"></ui-slider></fieldset></form>', pick: (root) => root.querySelector('ui-slider'), key: 'value', state, gesture: scriptInput, changes: [] },
  { name: 'ui-slider: a property write fires nothing', markup, key: 'value', state, gesture: (el) => { el.value = '80'; }, changes: [] },
  { name: 'ui-slider: a form reset fires nothing', markup: '<form><ui-slider aria-label="Size" value="20"></ui-slider></form>', pick: (root) => root.firstElementChild, key: 'value', state, gesture: (el) => { el.value = '80'; el.closest('form').reset(); }, changes: [] },
];

export default rows;
