// The beforechange rows of ui-carousel: the shape every rows file copies is in ../beforechange.test.js. Key `value`.
// The press or key lands on a control or a pick, or the slides part scrolls; the row's control (the root) is what proposes.
import '../../components/carousel/carousel.define.js';
import { drive, mid, wait } from '../harness.js';

/** Each row runs with prefers-reduced-motion on, so the carousel scrolls at once: these rows are about which events fire, and the smooth glide is held by kit/test/carousel.test.js. */
export const around = async (fn) => {
  const real = window.matchMedia;
  window.matchMedia = (q) => (/prefers-reduced-motion/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : real.call(window, q));
  try { await fn(); } finally { window.matchMedia = real; }
};

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-carousel': { component: 'carousel', key: 'value', state: ['disabled'], actions: ['setValue', 'select'], items: 'items' },
};

const S = [['a', 'First'], ['b', 'Second'], ['c', 'Third'], ['d', 'Fourth']];
const carousel = (attrs = '') => `<ui-carousel style="width:30em" aria-label="Photos" value="a"${attrs}><div data-part="slides">${S.map(([v, t], i) => `<figure value="${v}"${v === 'c' ? ' hidden' : ''}><p>${t}</p></figure>`).join('')}</div></ui-carousel>`;
const pick = (v) => (root) => root.querySelector(`:scope > [data-part="picker"] > [role="tab"]:nth-child(${v})`);
const part = (n) => (root) => root.querySelector(`:scope > [data-part="${n}"]`);
const keys = (which, ...ks) => async (root) => { which(root).focus(); await drive(ks.map((k) => ({ press: k }))); };
const hand = (v) => async (root) => {
  await wait(60);
  const s = root.querySelector(':scope > [data-part="slides"]'), t = s.querySelector(`[value="${v}"]`), end = new Promise((r) => s.addEventListener('scrollend', r, { once: true }));
  s.scrollBy({ left: t.getBoundingClientRect().left - s.getBoundingClientRect().left - s.clientLeft, behavior: 'instant' });
  await Promise.race([end, wait(1500)]);
};
// What refusing must leave as it was: the value, which picks read selected, and which slides are inert.
const state = (root) => [root.value, [...root.querySelectorAll('[role="tab"]')].map((t) => t.getAttribute('aria-selected')), [...root.querySelectorAll('[data-part="slides"] > *')].map((p) => p.inert)];
const pk = (value, previous, reason, source) => ({ value, previous, reason, source });
const markup = carousel();

// Slide c is hidden, so the drawn slides are a, b, d.
const rows = [
  { name: 'ui-carousel: Enter on next', markup, key: 'value', state, gesture: keys(part('next'), 'Enter'), changes: [pk('b', 'a', 'item-press', 'keyboard')] },
  { name: 'ui-carousel: Space on next', markup, key: 'value', state, gesture: keys(part('next'), 'Space'), changes: [pk('b', 'a', 'item-press', 'keyboard')] },
  { name: 'ui-carousel: Enter on next twice passes the hidden slide', markup, key: 'value', state, gesture: keys(part('next'), 'Enter', 'Enter'), changes: [pk('b', 'a', 'item-press', 'keyboard'), pk('d', 'b', 'item-press', 'keyboard')], refusedEvents: ['beforechange', 'beforechange'] },
  { name: 'ui-carousel: a real mouse click on next', markup, key: 'value', state, gesture: (root) => drive([{ click: mid(part('next')(root)) }]), changes: [pk('b', 'a', 'item-press', 'mouse')] },
  { name: 'ui-carousel: a real mouse click on a pick', markup, key: 'value', state, gesture: (root) => drive([{ click: mid(pick(3)(root)) }]), changes: [pk('d', 'a', 'item-press', 'mouse')] },
  { name: "ui-carousel: a script's click() on next", markup, key: 'value', state, gesture: (root) => part('next')(root).click(), changes: [pk('b', 'a', 'item-press', 'virtual')] },
  { name: 'ui-carousel: a click on previous at the first slide is no change', markup, key: 'value', state, gesture: (root) => drive([{ click: mid(part('prev')(root)) }]), changes: [] },
  { name: 'ui-carousel: Right on a pick', markup, key: 'value', state, gesture: keys(pick(1), 'ArrowRight'), changes: [pk('b', 'a', 'list-navigation', 'keyboard')] },
  { name: 'ui-carousel: End on a pick', markup, key: 'value', state, gesture: keys(pick(1), 'End'), changes: [pk('d', 'a', 'list-navigation', 'keyboard')] },
  { name: 'ui-carousel: Left on the first pick is no change', markup, key: 'value', state, gesture: keys(pick(1), 'ArrowLeft'), changes: [] },
  { name: 'ui-carousel: a hand scroll to another slide', markup, key: 'value', state, gesture: hand('b'), changes: [pk('b', 'a', 'drag', 'programmatic')] },
  { name: 'ui-carousel: disabled, keys, a click, a scroll and the actions change nothing', markup: carousel(' disabled'), key: 'value', state, gesture: async (root) => { await keys(pick(1), 'ArrowRight', 'End')(root); await drive([{ click: mid(part('next')(root)) }]); await hand('b')(root); root.select('d'); root.setValue('Second'); }, changes: [] },
  { name: "ui-carousel: an agent's setValue by value", markup, key: 'value', state, action: ['setValue', 'd'], changes: [pk('d', 'a', 'imperative', 'agent')] },
  { name: "ui-carousel: an agent's setValue by label", markup, key: 'value', state, action: ['setValue', 'Slide 2'], changes: [pk('b', 'a', 'imperative', 'agent')] },
  { name: "ui-carousel: an agent's select", markup, key: 'value', state, action: ['select', 'b'], changes: [pk('b', 'a', 'imperative', 'agent')] },
  { name: "ui-carousel: a script's select()", markup, key: 'value', state, action: ['select', 'd'], as: null, changes: [pk('d', 'a', 'imperative', 'programmatic')] },
  { name: 'ui-carousel: select of a hidden slide is no change', markup, key: 'value', state, action: ['select', 'c'], changes: [] },
  { name: 'ui-carousel: items lists the drawn slides', markup, key: 'value', state, action: ['items'], returns: [{ value: 'a', label: 'Slide 1' }, { value: 'b', label: 'Slide 2' }, { value: 'd', label: 'Slide 3' }], changes: [] },
  { name: 'ui-carousel: a property write fires nothing', markup, key: 'value', state, gesture: (root) => { root.value = 'd'; }, changes: [] },
];
export default rows;
