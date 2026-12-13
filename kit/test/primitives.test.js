// Tests of the core primitives every container shares (L-372): drawnIn, itemsOf and disabledOf (kit/core/roving.js), reveal (kit/core/fit.js)
// and topModal (kit/core/modal.js), each through the components that use it. An item is hidden here by a class and by visibility, never by
// `hidden` alone, and a scrolling box is scaled by an ancestor. Trusted keys, through drive.
import '../components/listbox/listbox.define.js';
import '../components/option/option.define.js';
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import '../components/toggle-group/toggle-group.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/menubar/menubar.define.js';
import '../components/tooltip/tooltip.define.js';
import '../components/hover-card/hover-card.define.js';
import { UIElement, define } from '../core/element.js';
import { effect, signal } from '../core/signals.js';
import { reveal } from '../core/fit.js';
import { topModal, behindModal } from '../core/modal.js';
import { eq, test, mount, drive, press, stage, wait, task } from './harness.js';

document.head.append(Object.assign(document.createElement('style'), { textContent: '.gone { display: none } .ghost { visibility: hidden }' }));

const $ = (id) => document.getElementById(id);
const frames = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); };
const valueOf = (el) => el?.getAttribute('value') ?? null;

await test('drawnIn: a listbox, a tab list, a toggle group and a tree take no option, tab, button or item that a class or visibility hides, and keep to the ones drawn', async () => {
  const lb = await mount('<ui-listbox aria-label="L" value="a"><ui-option value="a">A</ui-option><ui-option value="b" class="gone">B</ui-option><ui-option value="c" class="ghost">C</ui-option><ui-option value="d">D</ui-option></ui-listbox>');
  lb.focus();
  await press('ArrowDown');
  eq([valueOf(lb.querySelector('ui-option:state(active)')), lb.value, lb.items().map((i) => i.value)], ['d', 'd', ['a', 'd']], 'listbox: Down passes a display: none and a visibility: hidden option; items() leaves them out');

  const tabs = await mount('<ui-tabs aria-label="T" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b" class="gone">B</ui-tab><ui-tab value="c" class="ghost">C</ui-tab><ui-tab value="d">D</ui-tab></div></ui-tabs>');
  tabs.querySelector('ui-tab[value="a"]').focus();
  await press('ArrowRight');
  await settle(tabs);
  eq(valueOf(document.activeElement), 'd', 'tabs: Right passes a tab a class hides');

  const group = await mount('<ui-toggle-group aria-label="G"><ui-button value="a">A</ui-button><ui-button value="b" class="gone">B</ui-button><ui-button value="c" class="ghost">C</ui-button><ui-button value="d">D</ui-button></ui-toggle-group>');
  group.querySelector('ui-button[value="a"]').focus();
  await press('ArrowRight');
  eq([valueOf(document.activeElement), group.buttons.map(valueOf)], ['d', ['a', 'd']], 'toggle group: Right passes a button a class hides, and buttons leaves it out');

  const tree = await mount('<ui-tree aria-label="Tree"><ui-tree-item value="a">A</ui-tree-item><ui-tree-item value="b" class="gone">B</ui-tree-item><ui-tree-item value="c" class="ghost">C</ui-tree-item><ui-tree-item value="d">D</ui-tree-item></ui-tree>');
  tree.focus();
  await press('ArrowDown');
  await tree.settled;
  eq([...tree.querySelectorAll('ui-tree-item:state(active)')].map(valueOf), ['d'], 'tree: Down passes an item a class hides');
});

await test('drawnIn: a menubar and its menu pass an item a class hides', async () => {
  const w = await mount(`<div><span id="before" tabindex="0">Before</span><ui-menubar id="b" aria-label="App"><ui-menu-item id="file">File</ui-menu-item><ui-menu id="mf" for="file"><ui-menu-item id="new">New</ui-menu-item><ui-menu-item id="hid" class="gone">Hidden</ui-menu-item><ui-menu-item id="quit">Quit</ui-menu-item></ui-menu><ui-menu-item id="edit" class="gone">Edit</ui-menu-item><ui-menu-item id="view">View</ui-menu-item></ui-menubar></div>`);
  $('file').focus();
  await press('ArrowRight');
  await settle(w);
  eq(document.activeElement.id, 'view', 'the bar: Right passes a bar item a class hides');
  await press('ArrowLeft');
  await settle(w);
  await press('Enter');
  await settle(w);
  eq(document.activeElement.id, 'new', 'File opens on its first item');
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'quit', 'the menu: Down passes an item a class hides');
  await press('Escape');
  await settle(w);
});

await test('itemsOf: a radio group owns the radios below it and not a nested group\'s, and passes one a class hides', async () => {
  const outer = await mount('<ui-radio-group aria-label="Outer" value="a"><ui-radio value="a">A</ui-radio><div><ui-radio-group aria-label="Inner"><ui-radio value="x">X</ui-radio></ui-radio-group></div><ui-radio value="h" class="gone">H</ui-radio><ui-radio value="b">B</ui-radio></ui-radio-group>');
  outer.querySelector('ui-radio[value="a"]').focus();
  await press('ArrowDown');
  await settle(outer);
  eq([valueOf(document.activeElement), outer.value, outer.items().map((i) => i.value)], ['b', 'b', ['a', 'b']], 'Down goes from A to B: the inner group\'s X and the hidden H are not its radios');
});

await test('disabledOf: a radio group and a tree skip an item whose disabled is an attribute and has no property yet, as one defined later is', async () => {
  // A child the page defines after its container has no `disabled` property: shadow the property with undefined, as an element not upgraded is.
  const notUpgraded = (el) => { Object.defineProperty(el, 'disabled', { value: undefined, configurable: true }); return el; };
  const rg = await mount('<ui-radio-group aria-label="R" value="a"><ui-radio value="a">A</ui-radio><ui-radio value="b" disabled>B</ui-radio><ui-radio value="c">C</ui-radio></ui-radio-group>');
  notUpgraded(rg.querySelector('ui-radio[value="b"]'));
  rg.querySelector('ui-radio[value="a"]').focus();
  await press('ArrowDown');
  await settle(rg);
  eq([valueOf(document.activeElement), rg.value, rg.items().map((i) => !!i.disabled), rg.select('b')], ['c', 'c', [false, true, false], false], 'radio group: Down skips B, items() says disabled, an agent cannot choose it');

  const tree = await mount('<ui-tree aria-label="Tree"><ui-tree-item value="a">A</ui-tree-item><ui-tree-item value="b" disabled>B</ui-tree-item><ui-tree-item value="c">C</ui-tree-item></ui-tree>');
  notUpgraded(tree.querySelector('ui-tree-item[value="b"]'));
  tree.focus();
  await press('ArrowDown');
  await tree.settled;
  eq([...tree.querySelectorAll('ui-tree-item:state(active)')].map(valueOf), ['c'], 'tree: Down skips an item with the attribute and no property');
});

/** The distance a row lies from the bottom edge of a box, in the viewport's pixels, less the box's own border and padding there: 0 when the row is just shown. */
const gapBelow = (box, row) => {
  const s = getComputedStyle(box), b = box.getBoundingClientRect(), r = row.getBoundingClientRect();
  const k = b.height / parseFloat(s.height);
  return b.bottom - r.bottom - (parseFloat(s.borderBottomWidth) + parseFloat(s.paddingBottom)) * k;
};

const SCALES = [['transform: scale(0.5)', 'transform: scale(0.5); transform-origin: 0 0'], ['transform: scale(2)', 'transform: scale(2); transform-origin: 0 0'], ['zoom: 0.5', 'zoom: 0.5'], ['zoom: 2', 'zoom: 2']];

for (const [name, css] of SCALES) {
  await test(`reveal: a listbox moved by keys shows its row by the least amount under an ancestor's ${name}`, async () => {
    const opts = Array.from({ length: 14 }, (_, i) => `<ui-option value="o${i}">Option ${i}</ui-option>`).join('');
    await mount(`<div style="${css}; width: 240px"><ui-listbox aria-label="L" value="o0" style="height: 150px; overflow: auto">${opts}</ui-listbox></div>`);
    const lb = stage.querySelector('ui-listbox');
    lb.focus();
    let n = 0;
    while (lb.scrollTop === 0 && n++ < 13) await press('ArrowDown');
    const row = lb.querySelector('ui-option:state(active)');
    eq([lb.scrollTop > 0, Math.abs(gapBelow(lb, row)) < 1.5 * Math.max(1, lb.getBoundingClientRect().height / parseFloat(getComputedStyle(lb).height))], [true, true], `${name}: the row that crossed the bottom edge lies on it, the list scrolled`);
  });
}

await test('reveal: a tab list shows the selected tab by the least amount under an ancestor\'s scale and zoom', async () => {
  for (const [name, css] of SCALES) {
    const tabs = Array.from({ length: 10 }, (_, i) => `<ui-tab value="t${i}">Tab number ${i}</ui-tab>`).join('');
    const el = await mount(`<div style="${css}; width: 300px"><ui-tabs aria-label="T" value="t0"><div data-part="list">${tabs}</div></ui-tabs></div>`);
    const tabsEl = stage.querySelector('ui-tabs'), list = tabsEl.querySelector('[data-part="list"]');
    tabsEl.value = 't9';
    await settle(tabsEl);
    const s = getComputedStyle(list), b = list.getBoundingClientRect(), r = tabsEl.querySelector('ui-tab[value="t9"]').getBoundingClientRect();
    const k = b.width / parseFloat(s.width);
    const gap = b.right - r.right - (parseFloat(s.borderRightWidth) + (parseFloat(s.scrollPaddingRight) || 0)) * k;
    eq([list.scrollLeft > 0, Math.abs(gap) < 1.5 * Math.max(1, k)], [true, true], `${name}: the last tab lies on the right edge, less its scroll padding`);
    void el;
  }
});

await test('reveal: the helper scrolls each scrolling ancestor on both axes by the least amount, a box alone, or a row of an element, under a scale', async () => {
  for (const [name, css] of SCALES) {
    const rows = Array.from({ length: 30 }, (_, i) => `<div style="height: 20px; width: 600px">Row ${i}</div>`).join('');
    await mount(`<div style="${css}"><div id="box" style="width: 200px; height: 100px; overflow: auto">${rows}</div></div>`);
    const box = $('box'), row = box.children[20];
    reveal(row);
    const b = box.getBoundingClientRect(), r = row.getBoundingClientRect(), k = b.height / box.offsetHeight;
    eq([Math.abs(r.bottom - b.bottom) < 1.5 * k, box.scrollTop > 0], [true, true], `${name}: scrolled to the row's bottom edge`);
    reveal(box.children[0], { box, axis: 'y' });
    eq(box.scrollTop, 0, `${name}: back to the top, by a named box and axis`);
    reveal(row, { box, axis: 'x' });
    eq(box.scrollTop, 0, `${name}: the axis not asked for does not move`);
  }
});

/** Two modal dialogs, A then B in the document, with a tooltip or hover card's trigger in A. B is opened last and holds focus. */
const stacked = async (tag, text) => {
  await mount(`<div><dialog id="A"><ui-button id="t">Save</ui-button><${tag} id="p" for="t">${text}</${tag}><ui-button id="a2">In A</ui-button></dialog><dialog id="B"><ui-button id="b1">In B</ui-button></dialog></div>`);
  const p = $('p');
  p.delay = 150;
  return p;
};

for (const [tag, text] of [['ui-tooltip', 'Saves the draft'], ['ui-hover-card', 'Analyst.']]) {
  await test(`topModal: a ${tag} whose delay ends while a second modal dialog is open over its own opens nothing, and one in the top dialog opens`, async () => {
    const p = await stacked(tag, text);
    await drive([{ move: [document.documentElement.clientWidth - 5, document.documentElement.clientHeight - 5] }]);
    $('A').showModal();
    $('a2').focus();
    const r = $('t').getBoundingClientRect();
    await drive([{ move: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] }]);
    $('B').showModal();
    $('b1').focus();
    await wait(400);
    await frames();
    eq([$('B').open, p.matches(':popover-open')], [true, false], 'B is on top: A\'s tooltip stays shut');
    $('B').close();
    $('A').close();
  });
}

await test('topModal: the dialog holding focus, else the last open in the document, never the first; behindModal reads the same dialog', async () => {
  await mount('<div><dialog id="A"><button id="a">a</button></dialog><dialog id="B"><button id="b">b</button></dialog></div>');
  eq(topModal(document), null, 'none open');
  $('B').showModal();
  $('A').showModal();
  $('a').focus();
  eq([topModal(document)?.id, behindModal($('b')), behindModal($('a'))], ['A', true, false], 'A opened last, holds focus: it is on top although B is first to be opened and last in the document');
  $('b').focus?.();
  $('A').close();
  eq(topModal(document)?.id, 'B', 'A closed: B');
  $('B').close();
  $('A').showModal();
  $('B').showModal();
  document.activeElement.blur();
  eq(topModal(document)?.id, 'B', 'focus on nothing: the last in the document, not the first');
  $('B').close();
  $('A').close();
});

// ---- L-382: one observer, and what a container's observer must see ----

/** The items that hold a tab stop (tabindex 0) and are not drawn: a hidden item must never be one. */
const undrawnStops = (items) => items.filter((i) => i.getAttribute('tabindex') === '0' && getComputedStyle(i).display === 'none');

for (const how of ['class', 'style']) {
  const hide = (el) => { if (how === 'class') el.classList.add('gone'); else el.style.display = 'none'; };
  for (const [name, html, sel] of [
    ['toggle group', '<ui-toggle-group aria-label="G"><ui-button value="a">A</ui-button><ui-button value="b">B</ui-button><ui-button value="c">C</ui-button></ui-toggle-group>', 'ui-button'],
    ['tab list', '<ui-tabs aria-label="T" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div></ui-tabs>', 'ui-tab'],
    ['menubar', '<ui-menubar aria-label="App"><ui-menu-item id="m1">One</ui-menu-item><ui-menu-item id="m2">Two</ui-menu-item><ui-menu-item id="m3">Three</ui-menu-item></ui-menubar>', 'ui-menu-item'],
  ]) {
    await test(`a hide by a ${how} after mount: a ${name} keeps one tab stop, on a drawn item`, async () => {
      const root = await mount(html);
      await frames();
      const items = [...root.querySelectorAll(sel)];
      hide(items.find((i) => i.getAttribute('tabindex') === '0') ?? items[0]);
      await settle(root);
      await frames();
      eq([undrawnStops(items).length, items.filter((i) => i.getAttribute('tabindex') === '0').length], [0, 1], `${name}: the stop left the item a ${how} hid`);
    });
  }

  for (const [name, html, sel] of [
    ['listbox', '<ui-listbox aria-label="L" value="a"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></ui-listbox>', 'ui-option'],
    ['tree', '<ui-tree aria-label="Tree"><ui-tree-item value="a">A</ui-tree-item><ui-tree-item value="b">B</ui-tree-item></ui-tree>', 'ui-tree-item'],
  ]) {
    await test(`a hide by a ${how} after mount: a ${name} drops the active item it hid`, async () => {
      const root = await mount(html);
      root.focus();
      await settle(root);
      await frames();
      const a = root.querySelector(sel);
      eq(a.matches(':state(active)'), true, 'the first item is active');
      hide(a);
      await settle(root);
      await frames();
      eq([a.matches(':state(active)'), a.id !== '' && root.getAttribute('aria-activedescendant') === a.id], [false, false], `the item a ${how} hid is not active`);
    });
  }
}

class TestObserve extends UIElement {
  log = [];
  connected() { this.count = this.observe(this, { childList: true }, (records) => { this.log.push(records.length); return this.skip ? false : undefined; }); }
}
define('test-observe', TestObserve);

await test('observe: a signal that counts deliveries, the callback inside each, stopped with the element, and settled waits for it', async () => {
  const el = await mount('<test-observe></test-observe>');
  const seen = [];
  const stop = effect(() => { seen.push(el.count.value); });
  el.append(document.createElement('i'));
  await el.settled;
  eq([el.log, seen], [[1], [0, 1]], 'one delivery: the callback ran, the count moved, both before settled resolved');
  el.skip = true;
  el.append(document.createElement('i'));
  await el.settled;
  eq([el.log, el.count.peek()], [[1, 1], 1], 'a callback that returns false does not count the delivery');
  const own = el.querySelector('i');
  el.remove();
  await task();
  el.append(own);
  await task();
  eq(el.log.length, 2, 'a removed element hears nothing more');
  stop();
});

await test('observe: a signal given as `count` is the one counted, and a disconnected element refuses', async () => {
  const el = await mount('<test-observe></test-observe>');
  const mine = signal(10);
  el.observe(el, { attributes: true }, undefined, { count: mine });
  el.setAttribute('data-x', '1');
  await el.settled;
  eq(mine.peek(), 11, 'the signal given counts the delivery');
  const lone = document.createElement('test-observe');
  let threw = false;
  try { lone.observe(lone, { childList: true }); } catch { threw = true; }
  eq(threw, true, 'a disconnected element refuses, as effect() and listen() do');
});

class TestShared extends UIElement {
  hits = 0;
  connected() { this.observe(this.getRootNode(), { subtree: true, attributes: true, attributeFilter: ['data-x'] }, (records) => { if (records.some((r) => r.target === this)) this.hits++; }, { shared: true }); }
}
define('test-shared', TestShared);

await test('observe: members that ask for a shared observer on one root and one init share one, each hears its own records, and the last to leave stops it', async () => {
  const Real = window.MutationObserver;
  let made = 0, live = 0;
  window.MutationObserver = class extends Real {
    constructor(fn) { super(fn); made++; live++; }
    disconnect() { live--; super.disconnect(); }
  };
  try {
    const box = await mount(`<div>${'<test-shared></test-shared>'.repeat(30)}</div>`);
    const all = [...box.children];
    eq(made, 1, 'thirty members, one observer');
    all[3].setAttribute('data-x', '1');
    await all[3].settled;
    eq([all[3].hits, all[4].hits], [1, 0], 'a record is the member\'s own');
    box.remove();
    await task();
    await task();
    eq(live, 0, 'every member gone: the observer is disconnected');
  } finally {
    window.MutationObserver = Real;
  }
});

await test('pointer type: a script focus after a press elsewhere acts at once (a tooltip opens, a listbox reveals its picked row); the press of its own trigger waits for the hover', async () => {
  await mount(`<div><ui-button id="o" style="position:fixed;top:20px;left:300px">Other</ui-button><ui-button id="t" style="position:fixed;top:120px;left:40px">Save</ui-button><ui-tooltip id="p" for="t" delay="300">Saves</ui-tooltip>
    <ui-listbox id="lb" aria-label="L" value="o12" style="position:fixed;top:200px;left:300px;height:120px;overflow:auto">${Array.from({ length: 14 }, (_, i) => `<ui-option value="o${i}">Option ${i}</ui-option>`).join('')}</ui-listbox></div>`);
  const p = $('p');
  $('o').addEventListener('click', () => { $('t').focus(); });
  await drive([{ down: [310, 30] }, { up: [310, 30] }]);
  await task();
  eq(p.open, true, 'a click on another element whose handler focuses the trigger: open at once');
  $('t').blur();
  p.open = false;
  await task();
  $('o').addEventListener('click', () => { $('lb').focus(); }, { once: true });
  await drive([{ down: [310, 30] }, { up: [310, 30] }]);
  await task();
  eq($('lb').scrollTop > 0, true, 'a script focus on the listbox after a press elsewhere reveals the picked row');
  $('lb').blur();
  $('lb').scrollTop = 0;
  await drive([{ down: [20, 400] }, { up: [20, 400] }]);
  p.open = false;
  const r = $('t').getBoundingClientRect();
  await drive([{ down: [Math.round(r.left + 5), Math.round(r.top + 5)] }, { up: [Math.round(r.left + 5), Math.round(r.top + 5)] }]);
  await wait(60);
  eq(p.open, false, 'the focus the press of the trigger itself gives waits for the delay');
});
