// The beforechange rows of ui-splitter: the shape every rows file copies is in ../beforechange.test.js. Key `value`, a number.
// Keys and the mouse go to the handle, a part; the row's control (the root) is what proposes. Touch is synthetic PointerEvents
// (drive has no touch step): the splitter follows the pressed pointer's id, so a synthetic drag needs no capture.
import '../../components/splitter/splitter.define.js';
import { drive } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-splitter': { component: 'splitter', key: 'value', state: ['min', 'max', 'step', 'orientation'], actions: ['setValue', 'increment', 'decrement'], commits: ['value'] },
};

const panes = '<div data-part="start">Navigation</div><div data-part="end">Content</div>';
const markup = `<ui-splitter aria-label="Sidebar" style="width:400px;height:80px">${panes}</ui-splitter>`;
const handleOf = (el) => el.querySelector(':scope > [data-part="handle"]');
// What refusing must leave as it was: the property, what assistive technology reads, and the share the panes are drawn from.
const state = (el) => [el.value, handleOf(el).getAttribute('aria-valuenow'), el.style.getPropertyValue('--pn')];
const centre = (el) => { el.scrollIntoView(); const r = handleOf(el).getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
const key = (k) => async (el) => { handleOf(el).focus(); await drive([{ press: k }]); };
const step = (value, k, m = markup) => ({ name: `ui-splitter: ${k}`, markup: m, key: 'value', state, gesture: key(k), changes: [{ value, previous: 50, reason: 'step-key', source: 'keyboard' }] });
// A drag past the end: the value is max whatever the gutter.
const far = (el) => Math.round(el.getBoundingClientRect().right + 10);
const drag = async (el) => { const [x, y] = centre(el); await drive([{ down: [x, y] }, { move: [far(el), y] }, { up: [far(el), y] }]); };
const send = (el, type, init = {}) => handleOf(el).dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, pointerType: 'touch', button: 0, buttons: ['pointerdown', 'pointermove'].includes(type) ? 1 : 0, clientX: centre(el)[0], clientY: centre(el)[1], ...init }));
const touchDrag = (el) => { send(el, 'pointerdown'); send(el, 'pointermove', { clientX: far(el) }); send(el, 'pointerup', { clientX: far(el) }); };
const touchCancel = (el) => { send(el, 'pointerdown'); send(el, 'pointermove', { clientX: far(el) }); send(el, 'pointercancel'); };

const rows = [
  step(51, 'ArrowRight'), step(49, 'ArrowLeft'), step(0, 'Home'), step(100, 'End'),
  step(51, 'ArrowLeft', `<ui-splitter dir="rtl" aria-label="Sidebar" style="width:400px;height:80px">${panes}</ui-splitter>`),
  step(51, 'ArrowDown', `<ui-splitter orientation="vertical" aria-label="List" style="width:400px;height:300px">${panes}</ui-splitter>`),
  { name: 'ui-splitter: a key at max proposes nothing', markup: `<ui-splitter value="100" aria-label="Sidebar">${panes}</ui-splitter>`, key: 'value', state, gesture: key('ArrowRight'), changes: [] },
  { name: 'ui-splitter: Up side by side proposes nothing', markup, key: 'value', state, gesture: key('ArrowUp'), changes: [] },
  { name: 'ui-splitter: a press on the handle with no move proposes nothing', markup, key: 'value', state, gesture: (el) => drive([{ click: centre(el) }]), changes: [] },
  {
    // The move proposes 100; the move drive makes to the release point is no change, so the release announces change with no beforechange.
    // Refused, both moves propose again.
    name: 'ui-splitter: a mouse drag, and its release fires change once',
    markup, key: 'value', state, gesture: drag,
    changes: [{ value: 100, previous: 50, reason: 'drag', source: 'mouse' }],
    refusedEvents: ['beforechange', 'beforechange'],
  },
  { name: 'ui-splitter: a touch drag, and its release', markup, key: 'value', state, gesture: touchDrag, changes: [{ value: 100, previous: 50, reason: 'drag', source: 'touch' }] },
  {
    // The browser took the touch for a scroll: the value goes back with one input, reason drag, and it cannot be refused.
    name: 'ui-splitter: a touch pointercancel restores the value, and the restore is not cancelable',
    markup, key: 'value', state, gesture: touchCancel,
    changes: [{ value: 100, previous: 50, reason: 'drag', source: 'touch' }, { value: 50, previous: 100, reason: 'drag', source: 'touch', cancelable: false }],
    events: ['beforechange', 'input', 'beforechange', 'input'],
  },
  { name: "ui-splitter: an agent's setValue snaps the value it proposes", markup: `<ui-splitter step="10" aria-label="Sidebar">${panes}</ui-splitter>`, key: 'value', state, action: ['setValue', 33], changes: [{ value: 30, previous: 50, reason: 'imperative', source: 'agent' }] },
  { name: "ui-splitter: an agent's increment()", markup, key: 'value', state, action: ['increment'], changes: [{ value: 51, previous: 50, reason: 'imperative', source: 'agent' }] },
  { name: "ui-splitter: an agent's decrement()", markup, key: 'value', state, action: ['decrement'], changes: [{ value: 49, previous: 50, reason: 'imperative', source: 'agent' }] },
  { name: "ui-splitter: a script's setValue()", markup, key: 'value', state, action: ['setValue', 20], as: null, changes: [{ value: 20, previous: 50, reason: 'imperative', source: 'programmatic' }] },
  { name: 'ui-splitter: setValue to the value it has is no change', markup, key: 'value', state, action: ['setValue', 50], changes: [] },
  { name: 'ui-splitter: a property write fires nothing', markup, key: 'value', state, gesture: (el) => { el.value = 80; }, changes: [] },
];

export default rows;
