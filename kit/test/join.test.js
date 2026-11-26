import { settled } from '../core/signals.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/tooltip/tooltip.define.js';
import { eq, test, mount, px, data, color } from './harness.js';

await test('ui-join, nested controls and a toggle button', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-button id="b" aria-pressed="true">Invite</ui-button></ui-join><ui-textarea id="t" value="hi" aria-label="t"></ui-textarea><ui-button id="plain">Plain</ui-button></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const a = el.querySelector('#a'), b = el.querySelector('#b'), n = el.querySelector('#n'), t = el.querySelector('#t');
  const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect();
  eq([px(a, 'borderTopLeftRadius'), px(a, 'borderTopRightRadius'), px(b, 'borderTopLeftRadius'), px(b, 'borderTopRightRadius'), Math.round((br.left - ar.right) * 100) / 100, px(a, 'borderRightWidth'), px(b, 'borderLeftWidth')], [8, 0, 0, 8, 0, 0, 1], 'joined: outer corners only, touching, one border at the joint: the later one\'s');
  eq([nr.height, nr.top - ar.top, ar.bottom - nr.bottom, br.left + px(b, 'borderLeftWidth') - nr.right].map((v) => Math.round(v * 100) / 100), [20, 5, 5, 5], 'a nested button is the slot, one margin from top, bottom and the joint\'s outer edge');
  eq([getComputedStyle(b).backgroundColor === color('var(--color-tint)'), getComputedStyle(el.querySelector('#plain')).backgroundColor === color('var(--color-over-1)')], [true, true], 'aria-pressed on the element paints it');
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

// L-025: ui-number and ui-select join; the first drawn child, not the first in the tree, keeps the start corners; corners follow the join's direction (L-027).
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

// L-027: the join's direction decides which side of a child is round and which border is the joint, never the child's own direction.
const sides = (el) => [...corners(el), px(el, 'borderLeftWidth'), px(el, 'borderRightWidth')];
// [top-left, top-right, bottom-right, bottom-left, left border, right border] for a child on the left, in the middle, on the right, alone.
const LEFT = [8, 0, 0, 8, 1, 0], MIDDLE = [0, 0, 0, 0, 1, 0], RIGHT = [0, 8, 8, 0, 1, 1], ALONE = [8, 8, 8, 8, 1, 1];
const MIDDLE_RTL = [0, 0, 0, 0, 0, 1], RIGHT_RTL = [0, 8, 8, 0, 0, 1];

await test('ui-join: a child with its own dir="rtl" in a left-to-right join keeps the join\'s corners and joint: input, number, select and button, first and last', async () => {
  const sel = (id) => `<ui-select id="${id}" dir="rtl" aria-label="Unit">${unit}</ui-select>`;
  const el = await mount('<div class="scope" style="font-size:14px;width:400px">'
    + '<ui-join><ui-input id="i1" dir="rtl" aria-label="a"></ui-input><ui-button id="b1" dir="rtl">Go</ui-button></ui-join>'
    + '<ui-join><ui-button id="b2" dir="rtl">Go</ui-button><ui-input id="i2" dir="rtl" aria-label="a"></ui-input></ui-join>'
    + `<ui-join><ui-number id="n1" dir="rtl" aria-label="n"></ui-number>${sel('s1')}</ui-join>`
    + `<ui-join>${sel('s2')}<ui-button id="m" dir="rtl">Mid</ui-button><ui-number id="n2" dir="rtl" aria-label="n"></ui-number></ui-join>`
    + '<ui-join><ui-input id="c1" style="direction:rtl" aria-label="c"></ui-input><ui-button id="c2" style="direction:rtl">Go</ui-button></ui-join></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq(['i1', 'b1', 'b2', 'i2', 'n1', 's1', 's2', 'm', 'n2'].map((id) => sides($(id))), [LEFT, RIGHT, LEFT, RIGHT, LEFT, RIGHT, LEFT, MIDDLE, RIGHT], 'round on the join\'s outer sides, the joint the later one\'s left border, whatever the child\'s dir');
  eq([sides($('c1')), sides($('c2'))], [LEFT, RIGHT], 'a child whose direction is set by a style alone: the same');
});

await test('ui-join: under dir="rtl", the join\'s own or an ancestor\'s, a child with dir="ltr" keeps the join\'s corners and joint; a single child is round all round', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px">'
    + '<ui-join dir="rtl"><ui-input id="a" dir="ltr" aria-label="a"></ui-input><ui-button id="m" dir="ltr">Mid</ui-button><ui-button id="b" dir="ltr">Go</ui-button></ui-join>'
    + '<div dir="rtl"><ui-join><ui-number id="n" dir="ltr" aria-label="n"></ui-number><ui-button id="c">Go</ui-button></ui-join>'
    + '<ui-join><ui-button id="one" dir="ltr">One</ui-button></ui-join></div>'
    + '<ui-join><ui-input id="lone" dir="rtl" aria-label="l"></ui-input></ui-join></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq([sides($('a')), sides($('m')), sides($('b'))], [RIGHT_RTL, MIDDLE_RTL, LEFT.slice(0, 4).concat([1, 1])], 'the join\'s own rtl: the first on the right, round there, its left border the joint\'s dropped side');
  eq([sides($('n')), sides($('c'))], [RIGHT_RTL, LEFT.slice(0, 4).concat([1, 1])], 'an ancestor\'s rtl: the same');
  eq([sides($('one')), sides($('lone'))], [ALONE, ALONE], 'a single child, in an rtl or an ltr join, whatever its own dir');
});

await test('ui-join: dir="auto" on a joined input: its text may be right to left, its corners and joint stay the join\'s', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" dir="auto" aria-label="a"></ui-input><ui-button id="b">Go</ui-button></ui-join></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq([$('a').matches(':dir(ltr)'), sides($('a')), sides($('b'))], [true, LEFT, RIGHT], 'empty: left to right');
  $('a').setValue('שלום');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  eq([$('a').matches(':dir(rtl)'), getComputedStyle($('a')).direction, sides($('a')), sides($('b'))], [true, 'rtl', LEFT, RIGHT], 'Hebrew typed: the input is rtl, its corners and joint as before');
});

await test('ui-join: a style, a script, a template or a popover (ui-menu, ui-tooltip) is never the first or last drawn child', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px">'
    + '<ui-join><style></style><ui-input id="a" aria-label="a"></ui-input><template></template><ui-button id="b">Go</ui-button><style></style><datalist></datalist></ui-join>'
    + '<ui-join><script type="text/plain"></script><ui-input id="c" aria-label="c"></ui-input><ui-button id="d">Edit</ui-button><ui-menu for="d"><ui-menu-item value="x">X</ui-menu-item></ui-menu></ui-join>'
    + '<ui-join dir="rtl"><ui-input id="e" aria-label="e"></ui-input><ui-button id="f">Save</ui-button><ui-tooltip for="f">Saves</ui-tooltip></ui-join></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq([sides($('a')), sides($('b'))], [LEFT, RIGHT], 'a style first, a style and a datalist last, a template between: the input and the button are the ends');
  eq([sides($('c')), sides($('d'))], [LEFT, RIGHT], 'a script first, a ui-menu last: the same');
  eq([sides($('e')), sides($('f'))], [RIGHT_RTL, LEFT.slice(0, 4).concat([1, 1])], 'a ui-tooltip last in an rtl join: the button is the last drawn, round on the left with both borders');
});

await test('ui-join: a popover or a hidden child in the middle: the joint is the drawn neighbours\' and the popover keeps its own borders and corners', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px">'
    + '<ui-join><ui-button id="m">Edit</ui-button><ui-menu id="menu" for="m"><ui-menu-item value="x">X</ui-menu-item><ui-button id="inner">In</ui-button></ui-menu><ui-button id="z">Save</ui-button></ui-join>'
    + '<ui-join><ui-input id="a" aria-label="a"></ui-input><ui-button id="h" hidden>Clear</ui-button><ui-button id="b">Go</ui-button></ui-join></div>'
    + '<ui-menu id="free" for="m"><ui-menu-item value="y">Y</ui-menu-item></ui-menu>');
  await settled();
  const $ = (id) => el.querySelector('#' + id) ?? document.getElementById(id);
  eq([sides($('m')), sides($('z'))], [LEFT, RIGHT], 'a menu between two buttons: the first drops its right border, the second is the last');
  $('menu').showPopover();
  await settled();
  eq([corners($('menu')), px($('menu'), 'borderLeftWidth'), px($('menu'), 'borderRightWidth'), corners($('inner'))], [corners($('free')), px($('free'), 'borderLeftWidth'), px($('free'), 'borderRightWidth'), [8, 8, 8, 8]], 'the open menu: its corners and borders those of a menu outside a join; a button in it keeps its own corners');
  $('menu').hidePopover();
  // The neighbours' ends are the same whether or not the hidden one counts (each has a drawn sibling on its other side), so what shows
  // [hidden] in the set is that nothing of the join is set on the hidden child: no channel and no dropped joint border (L-028).
  eq([sides($('a')), sides($('b'))], [LEFT, RIGHT], 'a hidden button between: the input and the visible button share one joint');
  eq([getComputedStyle($('h')).getPropertyValue('--radius-start').trim(), getComputedStyle($('h')).getPropertyValue('--radius-end').trim(), px($('h'), 'borderRightWidth')], ['', '', 1], 'the hidden button between takes no channel and keeps its right border: the join does not count it');
});

// L-028: each entry of the undrawn set, first and last in a join of its own. A child between two drawn ones changes neither end, so
// only an end shows an entry: dropped from join.css's lists alone, its join's input is no longer the first nor its button the last.
const UNDRAWN = [
  ['style', '<style></style>'], ['template', '<template></template>'], ['script', '<script type="text/plain"></script>'],
  ['link', '<link rel="help" href="#none">'], ['meta', '<meta name="x" content="y">'], ['datalist', '<datalist></datalist>'],
  ['[hidden]', '<span hidden></span>'], ['[data-kit-live]', '<div data-kit-live="polite"></div>'], ['[popover]', '<div popover></div>'], ['dialog', '<dialog></dialog>'],
];
await test('ui-join: each kind of undrawn child, first and last, is never an end: style, template, script, link, meta, datalist, [hidden], [data-kit-live], [popover], dialog', async () => {
  const el = await mount(`<div class="scope" style="font-size:14px;width:400px">${UNDRAWN.map(([, x], i) => `<ui-join>${x}<ui-input id="u${i}" aria-label="u"></ui-input><ui-button id="v${i}">Go</ui-button>${x}</ui-join>`).join('')}</div>`);
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  eq([UNDRAWN.length, el.querySelectorAll('ui-join').length, [...el.querySelectorAll('ui-join')].every((j) => j.childElementCount === 4)], [10, 10, true], 'ten joins, each with its undrawn child first and last');
  eq(UNDRAWN.map(([what], i) => [what, sides($('u' + i)), sides($('v' + i))]), UNDRAWN.map(([what]) => [what, LEFT, RIGHT]), 'each: the input is the first drawn and the button the last');
});
