import { settled } from '../core/signals.js';
import { eq, test, mount, px, data, color } from './harness.js';

await test('ui-join, nested controls and a toggle button', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-button id="b" aria-pressed="true">Invite</ui-button></ui-join><ui-textarea id="t" value="hi" aria-label="t"></ui-textarea><ui-button id="plain">Plain</ui-button></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const a = el.querySelector('#a'), b = el.querySelector('#b'), n = el.querySelector('#n'), t = el.querySelector('#t');
  const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect();
  eq([px(a, 'borderTopLeftRadius'), px(a, 'borderTopRightRadius'), px(b, 'borderTopLeftRadius'), px(b, 'borderTopRightRadius'), Math.round((br.left - ar.right) * 100) / 100, px(a, 'borderRightWidth'), px(b, 'borderLeftWidth')], [8, 0, 0, 8, 0, 0, 1], 'joined: outer corners only, touching, one border at the joint: the later one\'s');
  eq([nr.height, nr.top - ar.top, ar.bottom - nr.bottom, br.left + px(b, 'borderLeftWidth') - nr.right].map((v) => Math.round(v * 100) / 100), [20, 5, 5, 5], 'a nested button is the slot, one margin from top, bottom and the joint\'s outer edge');
  eq([getComputedStyle(b).backgroundColor === color('var(--color-tint)'), getComputedStyle(el.querySelector('#plain')).backgroundColor === color('var(--color-bench)')], [true, true], 'aria-pressed on the element paints it');
  eq([t.value, t.getBoundingClientRect().height, px(t, 'borderTopLeftRadius')], ['hi', 60, 8], 'a textarea is two controls tall, with a control\'s corner');
});

// L-012: the last drawn child, not the last in the tree, keeps its end border and its end corners: a hidden child after it is not drawn.
await test('ui-join: a hidden last child leaves the one before it as the last drawn: its end border and its end corners', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" aria-label="Search"></ui-input><ui-button id="c" hidden>Clear</ui-button></ui-join>'
    + '<ui-join><ui-input id="p" aria-label="Name"></ui-input><ui-button id="q">Add</ui-button><ui-button id="r" hidden>Clear</ui-button></ui-join></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const $ = (id) => el.querySelector('#' + id);
  eq([px($('a'), 'borderRightWidth'), px($('a'), 'borderTopRightRadius'), px($('a'), 'borderTopLeftRadius')], [1, 8, 8], 'an input with a hidden button after it: its end border and both corners round');
  eq([px($('p'), 'borderRightWidth'), px($('q'), 'borderLeftWidth'), px($('q'), 'borderRightWidth'), px($('q'), 'borderTopRightRadius')], [0, 1, 1, 8], 'a hidden third: the second is the last drawn, with its end border and corner, the joint before it one border');
  $('c').hidden = false;
  await settled();
  eq([px($('a'), 'borderRightWidth'), px($('a'), 'borderTopRightRadius'), px($('c'), 'borderTopRightRadius')], [0, 0, 8], 'shown again: the button is the last');
});

// L-025: ui-number and ui-select join; the first drawn child, not the first in the tree, keeps the start corners; corners are logical.
const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];
const corners = (el) => CORNERS.map((p) => px(el, p));
const unit = '<div data-part="list"><ui-option value="kg">kg</ui-option><ui-option value="lb">lb</ui-option></div>';

await test('ui-join: a ui-number and a ui-select join as a ui-input does: only the outer corners round, one border at each joint, and the select grows', async () => {
  const el = await mount(`<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-number id="n" aria-label="Quantity" value="1"></ui-number><ui-select id="s" aria-label="Unit">${unit}</ui-select><ui-button id="b">Add</ui-button></ui-join>`
    + `<ui-join><ui-button id="b2">Unit</ui-button><ui-select id="s2" aria-label="Unit">${unit}</ui-select></ui-join></div>`);
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const $ = (id) => el.querySelector('#' + id);
  eq([corners($('n')), corners($('s')), corners($('b'))], [[8, 0, 0, 8], [0, 0, 0, 0], [0, 8, 8, 0]], 'number, select, button: the number holds the start corners, the button the end ones, the select none');
  eq([px($('n'), 'borderRightWidth'), px($('s'), 'borderLeftWidth'), px($('s'), 'borderRightWidth'), px($('b'), 'borderLeftWidth')], [0, 1, 0, 1], 'one border at each joint, the later one\'s');
  eq([corners($('b2')), corners($('s2'))], [[8, 0, 0, 8], [0, 8, 8, 0]], 'a select last holds the end corners');
  const sum = (ids) => Math.round(ids.reduce((w, id) => w + $(id).getBoundingClientRect().width, 0) * 100) / 100;
  eq([getComputedStyle($('s')).flexGrow, sum(['b2', 's2'])], ['1', 400], 'the select grows: the row fills the join');
});

await test('ui-join: a hidden first child leaves the next as the first drawn, with its start corners', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-button id="x" hidden>Back</ui-button><ui-input id="a" aria-label="Search"></ui-input><ui-button id="b">Go</ui-button></ui-join></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq([corners($('a')), corners($('b'))], [[8, 0, 0, 8], [0, 8, 8, 0]], 'hidden first: the input is the first drawn, round at its start');
  $('x').hidden = false;
  await settled();
  eq([corners($('x')), corners($('a'))], [[8, 0, 0, 8], [0, 0, 0, 0]], 'shown again: the button is the first');
});

await test('ui-join: under dir="rtl" the outer corners are round, on the start side at the right: input, number, select and button', async () => {
  const el = await mount(`<div class="scope" dir="rtl" style="font-size:14px;width:400px"><ui-join><ui-input id="a" aria-label="Search"></ui-input><ui-button id="b">Go</ui-button></ui-join>`
    + `<ui-join><ui-number id="n" aria-label="Quantity"></ui-number><ui-select id="s" aria-label="Unit">${unit}</ui-select></ui-join></div>`);
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  // Physical order: top-left, top-right, bottom-right, bottom-left. The first child is on the right.
  eq([corners($('a')), corners($('b')), corners($('n')), corners($('s'))], [[0, 8, 8, 0], [8, 0, 0, 8], [0, 8, 8, 0], [8, 0, 0, 8]], 'the start corners are on the right, the end corners on the left');
  eq([$('a').getBoundingClientRect().left > $('b').getBoundingClientRect().left, px($('a'), 'borderLeftWidth'), px($('b'), 'borderRightWidth')], [true, 0, 1], 'the first is on the right; the joint is one border, the later one\'s');
});
