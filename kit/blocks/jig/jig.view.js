// @ts-check
/**
 * jig.view.js: what the jig's panel draws for its dials, as descriptions (D125, D128). It imports only core/jsx.js and
 * core/signals.js, so it runs with no DOM: `check` turns each example into markup and holds it to the validator.
 * jig.js mounts these and keeps the elements; a read-out is two signals, so its text node is written and never replaced.
 * Each description is the markup the panel had, attribute for attribute and in the same order.
 */
import { h } from '../../core/jsx.js';
import { signal, computed } from '../../core/signals.js';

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

/**
 * What the canvas's first button holds: an icon at each end unless its pick is "none", and the label as one text node, written in place when it is edited.
 * A component: mount it with h(Hero, props), so the scope of the mount owns what it makes. An icon keeps its element when its size changes. The ends are the icon sizes sm, md, lg or "none".
 * @param {{ leading: import('../../core/signals.js').Signal<string>, trailing: import('../../core/signals.js').Signal<string>, label: import('../../core/signals.js').Signal<string> }} p
 */
export function Hero({ leading, trailing, label }) {
  const end = (/** @type {import('../../core/signals.js').Signal<string>} */ pick, /** @type {string} */ name) => {
    const has = computed(() => pick.value !== 'none');
    return () => (has.value ? h('ui-icon', { name, size: pick }) : null);
  };
  return [end(leading, 'bell'), label, end(trailing, 'plus')];
}

/** The seven rows of the container levels' table: a row's name, then its margin, gutter, radius and growth, each a signal the jig writes. */
export const LEVEL_NAMES = ['0 · Control', '1 · Field', '2 · Group', '3 · Card', '3 · Dialog', '4 · Sidebar', '5 · Page (content area)'];
/** @param {{ cells: import('../../core/signals.js').Signal<string>[][] }} p one list of four signals for each of LEVEL_NAMES */
export const Levels = ({ cells }) => LEVEL_NAMES.map((name, i) =>
  h('tr', null, h('th', { scope: 'row' }, name), cells[i].map((cell) => h('td', null, cell))));

/**
 * The dimensioned drawing of the button: the svg and what it draws, the shapes written by the script from measured values.
 * @param {{ width: number, height: number }} p @param {unknown[]} shapes
 */
export const Schematic = ({ width, height }, shapes) => h('svg', { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: '0 0 ' + width + ' ' + height, role: 'img', 'aria-label': 'Dimensioned drawing of the button' }, shapes);

export const examples = [
  { title: 'A dial with a slider', build: () => Row({ id: 'k-slot-slope', label: 'Slope', name: 'Slot, Slope', min: 1, max: 3, step: 0.05, unit: '×F' }) },
  { title: 'The override row, with its reason box', build: () => Row({ id: 'o-surface-padding', label: 'Card padding', name: 'Card padding', min: 0, max: 96, step: 1, hint: 'card ƒ × S · pin to override', range: false, reason: 'Reason for the Card padding override' }) },
  { title: 'A group', build: () => Group({ title: 'Slot', note: 'Moves every size of every component.' }) },
  { title: 'The fine tuning disclosure', build: () => Tune({ count: 12 }) },
  { title: 'The canvas button\'s content', build: () => h(Hero, { leading: signal('md'), trailing: signal('none'), label: signal('Label') }) },
  { title: 'The levels table rows', build: () => h(Levels, { cells: LEVEL_NAMES.map(() => [signal('5 px'), signal('5 px'), signal('none'), signal('1 px')]) }) },
  { title: 'The schematic', build: () => Schematic({ width: 200, height: 100 }, [h('rect', { class: 'body', x: 10, y: 10, width: 100, height: 50, rx: 8 }), h('text', { x: 20, y: 30 }, 'label')]) },
  { title: 'A read-out that moved', build: () => ReadLine({ label: 'Slot (S)', formula: 'slot-slope × F + slot-offset', text: signal('20 px'), was: signal('18 px') }) },
];
