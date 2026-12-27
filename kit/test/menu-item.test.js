// Tests of ui-menu-item (kit/components/menu-item): the F2 pilot of docs/loops/parity/plan.md. The beforechange rows are in
// ./beforechange/menu-item.js; these measure the row and prove the roles, the checked states and a refused change from the keys.
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import { MINUS } from '../components/icon/marks.js';
import { eq, test, mount, press, task, near, token } from './harness.js';

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); };
const textLeft = (el) => { const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) if (n.nodeValue.trim()) { const g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().left; } return null; };
const part = (el, name) => el.querySelector(`:scope > [data-part="${name}"]`);

const view = (f = 14) => `<div class="scope" id="w" style="font-size:${f}px;padding:20px"><ui-button id="t">View</ui-button><ui-menu id="m" for="t">
  <ui-menu-item id="plain" value="reload">Reload</ui-menu-item><ui-menu-item id="grid" type="checkbox" value="grid">Grid</ui-menu-item>
  <ui-menu-item id="s" type="radio" value="s">Small</ui-menu-item><ui-menu-item id="md" type="radio" value="m" checked>Medium</ui-menu-item><ui-menu-item id="l" type="radio" value="l">Large</ui-menu-item>
  <ui-menu-item id="sub">More<ui-menu><ui-menu-item value="a">A</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-menu-item: geometry at 10, 14 and 22px (${f}px): one control tall, its ends cells (D85): a plain item's text on the checkable ones' edge; a checkable item's mark in an H cell, its text at H; the chevron in an H cell at the end`, async () => {
    const w = await mount(view(f));
    $('m').open = true;
    await settle(w);
    const H = token(w, '--control-height');
    for (const id of ['plain', 'grid', 'sub']) near(r($(id)).height, H, `${id} height`);
    near(textLeft($('plain')) - r($('plain')).left, H, 'a plain item beside checkable ones: its text on their edge (alone: one margin, menu.test.js)');
    eq(getComputedStyle(part($('plain'), 'mark')).display, 'none', 'a plain item shows no mark');
    const mark = r(part($('grid'), 'mark'));
    near(mark.left - r($('grid')).left, 0, 'the mark\'s cell starts at the row\'s edge');
    near(mark.width, H, 'the mark\'s cell is H wide');
    near(textLeft($('grid')) - r($('grid')).left, H, 'a checkbox item\'s text starts at H, after the cell');
    const chev = r(part($('sub'), 'chevron'));
    near(r($('sub')).right - chev.right, 0, 'the chevron\'s cell ends at the row\'s edge');
    near(chev.width, H, 'the chevron\'s cell is H wide');
    near(parseFloat(getComputedStyle($('plain')).borderTopLeftRadius), token(w, '--radius-nested'), 'the nested corner');
    // L-117: the chevron is the small icon size (F), centred in its cell and on the row's line. Fails on the md glyph.
    const g = r(part($('sub'), 'chevron').querySelector('svg')), sm = token(w, '--control-icon-sm'), row = r($('sub'));
    near(sm, f, 'the small icon is F'); near(g.width, sm, 'the chevron glyph is the small icon wide'); near(g.height, sm, 'and as tall');
    near(g.left + g.width / 2, chev.left + chev.width / 2, 'the glyph is centred in its cell, across'); near(g.top + g.height / 2, row.top + row.height / 2, 'and on the row\'s line');
    $('m').open = false;
    await settle(w);
  });
}

await test('ui-menu-item: the role, aria-checked and states by type; the mark draws only when checked; a chevron only with a submenu', async () => {
  const w = await mount(view());
  const roles = ['plain', 'grid', 's', 'md', 'sub'].map((id) => [$(id).internals.role, $(id).internals.ariaChecked, $(id).matches(':state(checked)')]);
  eq(roles, [['menuitem', null, false], ['menuitemcheckbox', 'false', false], ['menuitemradio', 'false', false], ['menuitemradio', 'true', true], ['menuitem', null, false]], 'roles and checked');
  eq([!!part($('plain'), 'chevron'), !!part($('sub'), 'chevron'), part($('sub'), 'chevron').getAttribute('aria-hidden'), part($('grid'), 'mark').getAttribute('aria-hidden')], [false, true, 'true', 'true'], 'parts');
  $('grid').checked = true;
  $('grid').type = 'radio';
  await settle(w);
  eq([$('grid').internals.role, $('grid').internals.ariaChecked], ['menuitemradio', 'true'], 'type and checked follow the props');
  $('sub').querySelector('ui-menu').remove();
  await settle(w);
  eq([!!part($('sub'), 'chevron'), $('sub').internals.ariaLabel], [false, null], 'the chevron and the own-text name go with the submenu');
});

// The caret is Phosphor's bold drawing (D35), as every kit glyph: the path of assets/bold/caret-right-bold.svg in @phosphor-icons/core 2.1.1, not the regular caret-right.svg.
const CARET_BOLD = 'M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z';
const CARET_REGULAR = 'M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z';
await test('ui-menu-item: the chevron draws Phosphor\'s bold caret-right, not the regular one', async () => {
  await mount(view());
  const d = part($('sub'), 'chevron').querySelector('path').getAttribute('d');
  eq([d === CARET_REGULAR, d], [false, CARET_BOLD], 'the bold path');
});

// The gap "ui-menu-item's caret lives in its own file, not icon/marks.js": its chevron is marks.js's CARET_RIGHT, imported, and the class holds no path of its own.
await test('ui-menu-item: the chevron\'s caret comes from icon/marks.js; menu-item.js holds no copy of the path', async () => {
  const { CARET_RIGHT } = await import('../components/icon/marks.js');
  await mount(view());
  eq(part($('sub'), 'chevron').querySelector('path').getAttribute('d'), CARET_RIGHT, 'the chevron draws marks.js\'s caret');
  const src = await (await fetch(new URL('../components/menu-item/menu-item.js', import.meta.url))).text();
  eq([/import\s*\{[^}]*\bCARET_RIGHT\b[^}]*\}\s*from\s*'\.\.\/icon\/marks\.js'/.test(src), src.includes(CARET_RIGHT)], [true, false], 'menu-item.js imports CARET_RIGHT from marks.js and writes no path of its own');
});

await test('ui-menu-item: Space on a checkbox item and on a radio item, each with a refused beforechange: nothing changes, the menu stays open; allowed, the radio set has one checked', async () => {
  const w = await mount(view());
  const m = $('m');
  const refuse = (e) => e.preventDefault();
  w.addEventListener('beforechange', refuse);
  const heard = [];
  w.addEventListener('change', (e) => heard.push(e.target.id));
  m.open = true;
  await settle(w);
  await press('ArrowDown');
  await press('Space');
  await settle(w);
  eq([$('grid').checked, m.open, document.activeElement.id, heard], [false, true, 'grid', []], 'checkbox refused: unchecked, open, nothing heard');
  await press('ArrowDown', 'ArrowDown', 'ArrowDown');
  await press('Space');
  await settle(w);
  eq([$('l').checked, $('md').checked, m.open, document.activeElement.id, heard], [false, true, true, 'l', []], 'radio refused: Medium stays the checked one');
  w.removeEventListener('beforechange', refuse);
  await press('Space');
  await settle(w);
  eq([['s', 'md', 'l'].map((id) => $(id).checked), m.open, heard], [[false, false, true], true, ['l']], 'radio allowed: Large alone, still open');
  await press('Space');
  await settle(w);
  eq(heard, ['l'], 'Space on the checked radio item again: no change');
  await press('Enter');
  await settle(w);
  eq([m.open, document.activeElement.id], [false, 't'], 'Enter on a checkable item closes the menu');
});

await test('ui-menu-item: a held Space on a checkbox item checks it once; the repeats change nothing', async () => {
  const w = await mount(view());
  const heard = [];
  w.addEventListener('change', (e) => heard.push(e.target.id));
  $('m').open = true;
  await settle(w);
  await press('ArrowDown');
  await settle(w);
  await drive([{ keydown: 'Space' }, { keydown: 'Space' }, { keydown: 'Space' }, { keyup: 'Space' }]);
  await settle(w);
  eq([$('grid').checked, heard, $('m').open], [true, ['grid'], true], 'one change for the press, none for the repeats');
});

await test('ui-menu-item: a radio item draws its dot in CSS, half the glyph, only while checked', async () => {
  const w = await mount(view());
  $('m').open = true;
  await settle(w);
  const dot = (id) => getComputedStyle(part($(id), 'mark'), '::before');
  near(parseFloat(dot('md').width), token(w, '--control-icon-md') / 2, 'the dot is half the md glyph');
  eq([dot('md').visibility, dot('s').visibility, getComputedStyle(part($('md'), 'mark').querySelector('svg')).display], ['visible', 'hidden', 'none'], 'shown on the checked radio item, not on the others; no svg');
});

await test('ui-menu-item: indeterminate on a checkbox item is the dash in the tick\'s place and aria-checked mixed, checked or not; a plain and a radio item ignore it, and a radio item\'s press leaves it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><ui-button id="t">Format</ui-button><ui-menu id="m" for="t"><ui-menu-item id="off" type="checkbox" indeterminate>Bold</ui-menu-item><ui-menu-item id="on" type="checkbox" checked indeterminate>Wide</ui-menu-item>`
    + '<ui-menu-item id="tick" type="checkbox" checked>Italic</ui-menu-item><ui-menu-item id="item" indeterminate>Copy</ui-menu-item><ui-menu-item id="radio" type="radio" indeterminate>Small</ui-menu-item></ui-menu></div>');
  $('m').open = true;
  await settle(w);
  const glyph = (id) => part($(id), 'mark').querySelector('path'), seen = (id) => getComputedStyle(part($(id), 'mark').firstElementChild).visibility;
  const read = (id) => [$(id).internals.ariaChecked, $(id).matches(':state(indeterminate)'), $(id).matches(':state(checked)'), seen(id), glyph(id).getAttribute('d') === MINUS];
  eq([read('off'), read('on'), read('tick')], [['mixed', true, false, 'visible', true], ['mixed', true, true, 'visible', true], ['true', false, true, 'visible', false]], 'mixed, unchecked and checked: the dash; the checked one, its tick');
  eq([read('item').slice(0, 3), getComputedStyle(part($('item'), 'mark')).display], [[null, false, false], 'none'], 'a plain item: nothing');
  eq([$('radio').internals.ariaChecked, $('radio').matches(':state(indeterminate)'), getComputedStyle(part($('radio'), 'mark'), '::before').visibility], ['false', false, 'hidden'], 'a radio item: unchecked, no mark');
  const box = r(part($('off'), 'mark').firstElementChild), tick = r(part($('tick'), 'mark').firstElementChild);
  eq([box.left, box.width, box.height], [tick.left, tick.width, tick.height], 'the dash is drawn in the tick\'s box');
  $('radio').click(); await settle(w);
  eq([$('radio').checked, $('radio').indeterminate], [true, true], 'a radio item pressed is checked, and its own indeterminate is left as the page wrote it');
  $('off').indeterminate = false; await settle(w);
  eq([$('off').internals.ariaChecked, seen('off')], ['false', 'hidden'], 'written off: unchecked, no mark');
});
