// @ts-check
/**
 * jig.view.js: what the jig's panel draws for its dials, as descriptions (D125, D128). It imports only core/jsx.js and
 * core/signals.js, so it runs with no DOM: `check` turns each example into markup and holds it to the validator.
 * jig.js mounts these and keeps the elements; a read-out is two signals, so its text node is written and never replaced.
 * Each description is the markup the panel had, attribute for attribute and in the same order.
 */
import { h } from '../../core/jsx.js';
import { signal } from '../../core/signals.js';

/**
 * One dial: a label, a slider when `range`, a number, an optional hint, a "was" line with its Reset, and for the override row a hidden reason box.
 * @param {{ id: string, label: string, name: string, min: number, max: number, step: number, unit?: string, hint?: string, range?: boolean, reason?: string }} p `name` is what the controls are named; `reason` is the reason box's name, written only on the override row
 */
export function Row({ id, label, name, min, max, step, unit = '', hint = '', range = true, reason = '' }) {
  return h('div', { class: 'k' + (range ? '' : ' norange') },
    h('label', { for: id, title: 'Drag to scrub' }, label),
    range ? h('ui-slider', { id: id + '-range', min, max, step, 'aria-label': name + ' slider' }) : null,
    // The number is the element itself: its id is what the label points at, and its text part is the spinbutton.
    h('ui-number', { class: 'num', id, min, max, step, unit, 'aria-label': name }),
    hint ? h('div', { class: 'hint' }, hint) : null,
    h('div', { class: 'was', hidden: true }, h('span'), h('ui-button', { 'aria-label': 'Reset ' + name }, 'Reset')),
    reason ? h('ui-input', { class: 'reason', hidden: true, placeholder: 'Why this one differs', 'aria-label': reason }) : null,
  );
}

/** A group of dials: its title and its one sentence. @param {{ title: string, note: string }} p */
export const Group = ({ title, note }) => h('div', { class: 'kgroup' }, h('div', { class: 'kg-title' }, title), h('p', { class: 'kg-note' }, note));

/** The "Fine tuning" disclosure that holds the groups which adjust the system without defining it. @param {{ count: number }} p */
export const Tune = ({ count }) => h('details', { id: 'tune', class: 'tune' },
  h('summary', null, 'Fine tuning', h('span', null, count + ' dials that adjust the system without defining it')));

/**
 * A derived value's line: its label and formula, and its read-out, the value and, once it moved, the base it was.
 * @param {{ label: string, formula: string, text: import('../../core/signals.js').Signal<string>, was: import('../../core/signals.js').Signal<string> }} p `was` is empty while the value is at its base
 */
export const ReadLine = ({ label, formula, text, was }) => h('div', { class: 'read' },
  h('span', null, label, h('span', { class: 'f' }, formula), h('span', { class: 'f ln' })),
  h('output', null, text, () => (was.value ? h('i', null, 'was ' + was.value) : null)));

export const examples = [
  { title: 'A dial with a slider', build: () => Row({ id: 'k-slot-slope', label: 'Slope', name: 'Slot, Slope', min: 1, max: 3, step: 0.05, unit: '×F' }) },
  { title: 'The override row, with its reason box', build: () => Row({ id: 'o-surface-padding', label: 'Card padding', name: 'Card padding', min: 0, max: 96, step: 1, hint: 'card ƒ × S · pin to override', range: false, reason: 'Reason for the Card padding override' }) },
  { title: 'A group', build: () => Group({ title: 'Slot', note: 'Moves every size of every component.' }) },
  { title: 'The fine tuning disclosure', build: () => Tune({ count: 12 }) },
  { title: 'A read-out that moved', build: () => ReadLine({ label: 'Slot (S)', formula: 'slot-slope × F + slot-offset', text: signal('20 px'), was: signal('18 px') }) },
];
