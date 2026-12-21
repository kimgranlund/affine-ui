// Tests of ui-grid (kit/components/grid): the first sibling of the structures family in docs/loops/parity/plan.md. Keys and clicks are
// trusted, through drive(). Each assertion states the opposite first where there is one. The fixtures have three rows and three columns
// at least and start from a middle cell, so a wrong path lands somewhere else. The table patterns' CSS is loaded here.
import '../components/grid/grid.define.js';
import '../components/treegrid/treegrid.define.js';
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import { stage, eq, test, mount, drive, soon } from './harness.js';
import { settled } from '../core/signals.js';

for (const id of ['table', 'index']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${id}/${id}.css`, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${id}.css did not load`)), { once: true });
    document.head.append(link);
  });
}

const head = '<thead><tr><th>Build</th><th>Branch</th><th>Time</th><th>By</th></tr></thead>';
const row = (n, cells = null) => `<tr id="r${n}">${(cells ?? [`${n}`, `loop/${n}`, `${n % 60}s`, `p${n}`]).map((c, i) => `<td id="c${n}-${i}">${c}</td>`).join('')}</tr>`;
const table = (rows, cls = 'table', attrs = '') => `<ui-grid aria-label="Builds"${attrs}><table class="${cls}">${head}<tbody>${rows}</tbody></table></ui-grid>`;
const rows = (n) => Array.from({ length: n }, (_, i) => row(i + 1)).join('');
const GRID = table(rows(4));
const around = (inner) => `<div><span tabindex="0" id="before">Before</span>${inner}<span tabindex="0" id="after">After</span></div>`;
const $ = (sel) => /** @type {any} */ (stage.querySelector(sel));
const cell = (r, c) => $(`#c${r}-${c}`);
/** Where focus is: a cell's id, or the element's tag and id. */
const at = () => { const a = document.activeElement; return a?.id || a?.localName; };
const keys = async (...ks) => { await drive(ks.map((k) => ({ press: k }))); await $('ui-grid').settled; };
const into = async () => { $('#before').focus(); await keys('Tab'); };
const focusOn = async (el) => { el.focus(); await $('ui-grid').settled; };

await test('ui-grid: roles on the table, its rows and cells, and the grid\'s name on the table', async () => {
  await mount(GRID.replace('<tbody>', '<tbody><tr><th id="rh">Total</th><td>a</td><td>b</td><td>c</td></tr>'));
  const t = $('table');
  eq([t.getAttribute('role'), t.getAttribute('aria-label'), $('thead tr').getAttribute('role'), $('thead th').getAttribute('role'), $('#rh').getAttribute('role'), cell(1, 1).getAttribute('role')],
    ['grid', 'Builds', 'row', 'columnheader', 'rowheader', 'gridcell'], 'grid, row, columnheader, rowheader, gridcell, and the name');
  $('ui-grid').setAttribute('aria-label', 'Runs'); await $('ui-grid').settled;
  eq(t.getAttribute('aria-label'), 'Runs', 'the name follows the grid\'s');
  await mount('<ui-grid aria-label="Builds"><table class="table" aria-label="Own" role="table"><tbody><tr><td role="cell">a</td><td>b</td></tr></tbody></table></ui-grid>');
  eq([$('table').getAttribute('aria-label'), $('table').getAttribute('role'), $('td').getAttribute('role')], ['Own', 'table', 'cell'], 'an author\'s name and roles are kept');
  $('ui-grid').setAttribute('aria-label', 'Runs'); await $('ui-grid').settled;
  eq($('table').getAttribute('aria-label'), 'Own', 'and not overwritten later');
});

await test('ui-grid: one tab stop, on a cell; a link inside a cell is not a second one', async () => {
  await mount(around(table(row(1) + row(2, ['2', '<a href="#x" id="link">main</a>', '1s', 'p']) + row(3))));
  eq([document.activeElement?.id, $('#link').getAttribute('tabindex')], ['', '-1'], 'nothing focused yet; the link is out of the tab order');
  await into();
  eq(document.activeElement === $('thead th'), true, 'Tab lands on the first cell');
  await keys('ArrowDown', 'ArrowDown', 'ArrowRight');
  eq(at(), 'c2-1', 'moved to the link\'s cell');
  await keys('Tab');
  eq(at(), 'after', 'the next Tab leaves the grid, past the link');
  await keys('Shift+Tab');
  eq(at(), 'c2-1', 'Shift+Tab comes back to the cell last focused');
  eq([...stage.querySelectorAll('td, th')].filter((c) => c.tabIndex === 0).map((c) => c.id), ['c2-1'], 'exactly one cell is a tab stop');
});

await test('ui-grid: Right, Left, Down, Up, Home, End, Ctrl+Home and Ctrl+End from a middle cell', async () => {
  await mount(around(GRID));
  await focusOn(cell(2, 1));
  await keys('ArrowRight'); eq(at(), 'c2-2', 'Right');
  await keys('ArrowLeft', 'ArrowLeft'); eq(at(), 'c2-0', 'Left, twice');
  await keys('ArrowLeft'); eq(at(), 'c2-0', 'Left stops at the row\'s start: no wrap');
  await keys('ArrowRight', 'ArrowDown'); eq(at(), 'c3-1', 'Down keeps the column');
  await keys('ArrowUp', 'ArrowUp'); eq(at(), 'c1-1', 'Up keeps the column');
  await keys('ArrowUp'); eq(document.activeElement === $('thead th:nth-child(2)'), true, 'Up into the header row');
  await keys('ArrowUp'); eq(document.activeElement === $('thead th:nth-child(2)'), true, 'Up stops at the first row');
  await focusOn(cell(2, 1));
  await keys('End'); eq(at(), 'c2-3', 'End: the row\'s last cell');
  await keys('Home'); eq(at(), 'c2-0', 'Home: the row\'s first cell, not the grid\'s');
  await keys('Control+End'); eq(at(), 'c4-3', 'Ctrl+End: the last cell of the last row');
  await keys('ArrowDown', 'ArrowRight'); eq(at(), 'c4-3', 'Down and Right stop at the last cell');
  await keys('Control+Home'); eq(document.activeElement === $('thead th'), true, 'Ctrl+Home: the first cell of the first row');
});

await test('ui-grid: Page Down and Page Up move ten rows, clamped', async () => {
  await mount(around(table(rows(14))));
  await focusOn(cell(2, 1));
  await keys('PageDown'); eq(at(), 'c12-1', 'Page Down: ten rows down');
  await keys('PageDown'); eq(at(), 'c14-1', 'Page Down again: the last row');
  await keys('PageUp'); eq(at(), 'c4-1', 'Page Up: ten rows up');
  await keys('PageUp'); eq(document.activeElement === $('thead th:nth-child(2)'), true, 'Page Up again: the first row');
});

await test('ui-grid: Enter goes into a cell\'s control and Escape comes back; Escape a control uses is its own', async () => {
  await mount(around(table(row(1) + row(2, ['2', '<a href="#x" id="link">main</a><a href="#y" id="link2">tag</a>', '1s', 'p']) + row(3, ['3', '<button type="button" id="own">Own</button>', '1s', 'p']))));
  const own = $('#own');
  own.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !own.dataset.once) { own.dataset.once = '1'; e.preventDefault(); } });
  await focusOn(cell(2, 2));
  await keys('Enter'); eq(at(), 'c2-2', 'Enter on a cell with no control does nothing');
  await keys('ArrowLeft', 'Enter'); eq(at(), 'link', 'Enter goes into the first control');
  await keys('ArrowRight'); eq(at(), 'link', 'an arrow inside a control is not the grid\'s');
  await keys('Escape'); eq(at(), 'c2-1', 'Escape comes back to the cell');
  await keys('F2'); eq(at(), 'link', 'F2 goes in too');
  await keys('Shift+Tab'); eq(at(), 'c2-1', 'Shift+Tab from the control goes to its cell');
  await keys('ArrowDown', 'Enter'); eq(at(), 'own', 'into a button');
  await keys('Escape'); eq(at(), 'own', 'an Escape the control prevented stays with it');
  await keys('Escape'); eq(at(), 'c3-1', 'the next Escape comes back');
  await keys('Enter', 'Tab'); eq(at(), 'after', 'Tab from a control leaves the grid');
});

await test('ui-grid: a select in a cell: the first Escape closes its list, the second comes back to the cell', async () => {
  const sel = '<ui-select aria-label="Size" id="s"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>';
  await mount(around(table(row(1) + row(2, ['2', sel, '1s', 'p']) + row(3))));
  const s = $('#s');
  eq(s.getAttribute('tabindex'), '-1', 'the select is out of the tab order');
  await focusOn(cell(2, 1));
  await keys('Enter'); eq(document.activeElement === s, true, 'Enter goes into the select');
  await keys('ArrowDown'); await s.settled; eq(s.open, true, 'its own keys open it');
  await keys('Escape'); await s.settled; eq([s.open, document.activeElement === s], [false, true], 'the first Escape closes the list');
  await keys('Escape'); eq(at(), 'c2-1', 'the second comes back to the cell');
  eq(s.getAttribute('tabindex'), '-1', 'and the select is still out of the tab order');
});

await test('ui-grid: rows added, removed and hidden after connect; focus never falls to the page', async () => {
  await mount(around(GRID));
  const grid = $('ui-grid'), body = $('tbody');
  await focusOn(cell(4, 1));
  body.insertAdjacentHTML('beforeend', row(5)); await grid.settled;
  await keys('ArrowDown'); eq(at(), 'c5-1', 'Down reaches a row added after connect');
  await focusOn(cell(2, 1));
  $('#r3').hidden = true; await grid.settled;
  await keys('ArrowDown'); eq(at(), 'c4-1', 'Down passes over a hidden row');
  cell(4, 2).hidden = true; await grid.settled;
  await keys('ArrowRight'); eq(at(), 'c4-3', 'Right passes over a hidden cell');
  await keys('ArrowUp'); eq(at(), 'c2-2', 'Up from the third cell of a row with one hidden: the third drawn cell above');
  $('#r2').remove(); await settled(); await grid.settled;
  eq(at(), 'c4-3', 'the focused row removed: focus is on the drawn cell at the same row and column (row 4, as row 3 is hidden; its third drawn cell)');
  $('#r4').hidden = true; await settled(); await grid.settled;
  eq(at(), 'c5-2', 'the focused row hidden: focus moves to the drawn row now at its place');
  $('#r5').hidden = true; await settled(); await grid.settled;
  $('#before').focus();
  $('#r5').hidden = false; await grid.settled;
  eq([...stage.querySelectorAll('td, th')].filter((c) => c.tabIndex === 0).length, 1, 'a row that held the tab stop, hidden and shown again, makes no second one');
  $('#r5').hidden = true; await settled(); await grid.settled;
  eq(at(), 'before', 'a row hidden after focus left the grid takes no focus back');
});

await test('ui-grid: a focused control whose row goes keeps focus in the grid', async () => {
  await mount(around(table(row(1) + row(2, ['2', '<a href="#x" id="link">main</a>', '1s', 'p']) + row(3))));
  await focusOn(cell(2, 1));
  await keys('Enter'); eq(at(), 'link', 'in the link');
  $('#r2').hidden = true; await settled(); await $('ui-grid').settled;
  eq(at(), 'c3-1', 'focus is on the cell at its place');
});

const inBox = (el) => { const b = el.closest('#box').getBoundingClientRect(), r = el.getBoundingClientRect(); return r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 && r.left >= b.left - 0.5 && r.right <= b.right + 0.5; };
const wide = (n) => Array.from({ length: n }, (_, i) => `<tr id="r${i + 1}">${Array.from({ length: 8 }, (_, c) => `<td id="c${i + 1}-${c}" style="white-space:nowrap">cell ${i + 1} ${c} with words</td>`).join('')}</tr>`).join('');
await test('ui-grid: every way a cell takes focus reveals it inside a scrolling box, on both axes', async () => {
  await mount(around(`<div id="box" style="width:240px;height:120px;overflow:auto">${table(wide(30)).replace(head, '')}</div>`));
  const box = $('#box');
  eq([inBox(cell(30, 7)), box.scrollTop, box.scrollLeft], [false, 0, 0], 'the last cell starts out of view');
  await focusOn(cell(1, 0));
  await keys('Control+End'); eq([at(), inBox(cell(30, 7))], ['c30-7', true], 'Ctrl+End');
  box.scrollTop = 0; box.scrollLeft = 0;
  await keys('ArrowLeft'); eq([at(), inBox(cell(30, 6))], ['c30-6', true], 'Left, after the box was scrolled away');
  await keys('Control+Home'); eq([at(), inBox(cell(1, 0))], ['c1-0', true], 'Ctrl+Home');
  await keys('End', 'PageDown'); eq([at(), inBox(cell(11, 7))], ['c11-7', true], 'End and Page Down');
  cell(12, 7).insertAdjacentHTML('beforeend', ' <a href="#x" id="link">go</a>'); await $('ui-grid').settled;
  await keys('ArrowDown', 'Enter'); eq(at(), 'link', 'into a link');
  box.scrollTop = 0; box.scrollLeft = 0;
  await keys('Escape'); eq([at(), inBox(cell(12, 7))], ['c12-7', true], 'Escape');
  box.scrollTop = 0; box.scrollLeft = 0;
  $('#r12').remove(); await settled(); await $('ui-grid').settled;
  eq([at(), inBox(cell(13, 7))], ['c13-7', true], 'focus moving after a removal');
  // WebKit finishes the scroll of the focus above a little later: let it, then put cell 20,3 half out at the box's top left corner.
  await new Promise((r) => setTimeout(r, 50));
  const c = cell(20, 3);
  { const r = c.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTop += Math.round(r.top - b.top + r.height / 2); box.scrollLeft += Math.round(r.left - b.left + r.width / 2); }
  const r = c.getBoundingClientRect(), b = box.getBoundingClientRect();
  eq([inBox(c), r.top < b.top, r.left < b.left], [false, true, true], 'the cell is half out of the box, above and to the left');
  await drive([{ click: [Math.round(b.left + 4), Math.round(b.top + 4)] }]); await $('ui-grid').settled;
  eq([at(), inBox(c)], ['c20-3', true], 'a click on a cell half in view');
});

await test('ui-grid: under direction rtl, Right and Left are mirrored', async () => {
  await mount(around(`<div dir="rtl">${GRID}</div>`));
  await focusOn(cell(2, 1));
  await keys('ArrowLeft'); eq(at(), 'c2-2', 'Left moves to the next cell');
  await keys('ArrowRight', 'ArrowRight'); eq(at(), 'c2-0', 'Right moves to the previous cell');
  eq(cell(2, 1).getBoundingClientRect().left < cell(2, 0).getBoundingClientRect().left, true, 'the next cell is drawn to the left');
});

await test('ui-grid: the focused cell draws the ring on its own edge (no offset, D66), and --grid-focus-offset moves it; no other cell does', async () => {
  await mount(around(GRID));
  eq(getComputedStyle(cell(2, 1)).outlineStyle, 'none', 'no ring before focus');
  await into();
  await keys('ArrowDown', 'ArrowDown', 'ArrowRight');
  const st = getComputedStyle(cell(2, 1));
  eq([at(), st.outlineStyle !== 'none', st.outlineOffset, getComputedStyle(cell(2, 0)).outlineStyle], ['c2-1', true, '0px', 'none'], 'a ring on the focused cell, on its edge');
  cell(2, 1).closest('ui-grid').style.setProperty('--grid-focus-offset', '-2px');
  eq(getComputedStyle(cell(2, 1)).outlineOffset, '-2px', 'a page\'s offset moves it inside');
});

await test('ui-grid: a hidden grid is not drawn', async () => {
  await mount(GRID);
  eq(getComputedStyle($('ui-grid')).display, 'block', 'shown');
  $('ui-grid').hidden = true;
  eq(getComputedStyle($('ui-grid')).display, 'none', 'hidden');
});

await test('ui-grid: a kit control added later, which writes its own tabindex again, stays out of the tab order', async () => {
  await mount(around(GRID));
  $('#r2').insertAdjacentHTML('beforeend', '<td id="late"><ui-button id="b">Rerun</ui-button></td>'); await $('ui-grid').settled;
  const b = $('#b');
  eq([b.dataset.tabindex, b.getAttribute('tabindex')], ['kit', '-1'], 'the button wrote its own tab stop, and the grid took it out');
  b.disabled = true; await b.settled; b.disabled = false; await b.settled; await $('ui-grid').settled;
  eq(b.getAttribute('tabindex'), '-1', 'enabled again, it wrote 0, and the grid took it out again');
  await focusOn(cell(2, 0));
  await keys('Tab'); eq(at(), 'after', 'Tab leaves the grid, past the button');
});

await test('ui-grid: a text control in a cell: still one tab stop, and Enter goes into it', async () => {
  await mount(around(table(row(1) + row(2, ['2', '<ui-input aria-label="Note" id="in"></ui-input>', '1s', 'p']) + row(3))));
  await $('#in').settled;
  $('#before').focus();
  await keys('Tab', 'Tab');
  eq(at(), 'after', 'two Tabs pass the grid: one stop, the input none');
  await focusOn(cell(2, 1));
  await keys('Enter');
  eq([$('#in').contains(document.activeElement), document.activeElement?.isContentEditable], [true, true], 'Enter lands in the input\'s text');
  await drive([{ type: 'ab' }]); await $('#in').settled;
  eq($('#in').value, 'ab', 'it takes typing');
  await keys('Escape'); eq(at(), 'c2-1', 'Escape comes back');
});

await test('ui-grid: an author\'s own tabindex on a control in a cell is kept', async () => {
  await mount(table(row(1) + row(2, ['2', '<span tabindex="0" id="own">own</span><a href="#x" id="link">main</a>', '1s', 'p']) + row(3)));
  eq([$('#own').getAttribute('tabindex'), $('#link').getAttribute('tabindex')], ['0', '-1'], 'the author\'s stays; the link\'s is the grid\'s');
});

const boxes = (root) => [...root.querySelectorAll('td, th')].map((c) => { const r = c.getBoundingClientRect(), s = getComputedStyle(c); return [r.width, r.height, s.paddingTop, s.paddingInlineStart, s.borderBottomWidth].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join(' '); });
await test('ui-grid: geometry at 10, 14 and 22px: the cells of table.table and table.index are the same inside the grid as outside it', async () => {
  for (const cls of ['table', 'index']) {
    for (const f of [10, 14, 22]) {
      const plain = `<table class="${cls}">${head}<tbody>${rows(3)}</tbody></table>`;
      await mount(`<div class="scope" style="font-size:${f}px;width:40em"><div id="a">${plain}</div><div id="b">${table(rows(3), cls)}</div></div>`);
      const a = boxes($('#a')), b = boxes($('#b'));
      eq([a.length, b], [16, a], `${cls} at ${f}px: every cell's box, padding and rule`);
      eq(getComputedStyle($('#b ui-grid')).display, 'block', `${cls} at ${f}px: the grid is a block around its table`);
    }
  }
});

const tabStops = () => [...stage.querySelectorAll('td, th')].filter((c) => c.tabIndex === 0);

await test('ui-grid: a row hidden by a style, a class or visibility is never the tab stop, and shown again is not a second one', async () => {
  for (const how of ['style', 'class', 'collapse', 'visibility']) {
    await mount(`<style>.gone { display: none }</style>${around(table(rows(4)))}`);
    const hide = (n, on) => {
      const r = $(`#r${n}`);
      if (how === 'style') r.style.display = on ? 'none' : '';
      else if (how === 'class') r.classList.toggle('gone', on);
      else r.style.visibility = on ? (how === 'collapse' ? 'collapse' : 'hidden') : '';
    };
    await focusOn(cell(2, 1));
    $('#before').focus();
    hide(2, true); await $('ui-grid').settled; await settled();
    eq(tabStops().map((c) => c.checkVisibility({ visibilityProperty: true })), [true], `${how}: the row holding the tab stop is hidden: one stop, on a drawn cell`);
    await keys('Tab'); const landed = document.activeElement; eq(landed.localName === 'td' || landed.localName === 'th', true, `${how}: Tab enters the grid`);
    await keys('Tab'); eq(at(), 'after', `${how}: and the next Tab leaves it`);
    $('#before').focus(); hide(2, false); await $('ui-grid').settled; await settled();
    eq([tabStops().length, tabStops()[0] === landed], [1, true], `${how}: shown again, one stop: the cell last focused`);
    await focusOn(cell(3, 1));
    hide(3, true); await settled(); await $('ui-grid').settled;
    await keys('ArrowDown');
    eq(at(), 'c4-1', `${how}: the focused row hidden: focus is on a cell, and Down passes the hidden row`);
    hide(3, false); await settled(); await $('ui-grid').settled;
    await keys('ArrowUp'); eq(at(), 'c3-1', `${how}: shown again, Up reaches it`);
  }
});

await test('ui-grid: a focused cell whose row is moved (a sort) keeps focus on that cell', async () => {
  await mount(around(table(rows(4))));
  await focusOn(cell(2, 1));
  $('tbody').append($('#r2')); await settled(); await $('ui-grid').settled;
  eq(at(), 'c2-1', 'the row appended again: the same cell');
  await keys('ArrowUp'); eq(at(), 'c4-1', 'and the keys go on from there (it is now the last row)');
  for (const r of [...$('tbody').rows].reverse()) $('tbody').append(r);
  await settled(); await $('ui-grid').settled;
  eq(at(), 'c4-1', 'every row appended in reverse: still the same cell');
  $('#before').focus(); await settled();
  $('tbody').append($('#r1')); await settled(); await $('ui-grid').settled;
  eq(at(), 'before', 'a move after focus left the grid takes no focus');
});

await test('ui-grid: a radio group or tabs in a cell add no tab stop', async () => {
  for (const [name, inner] of [
    ['a radio group', '<ui-radio-group aria-label="r" value="a"><ui-radio value="a">A</ui-radio><ui-radio value="b">B</ui-radio></ui-radio-group>'],
    ['tabs', '<ui-tabs value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab></div><ui-tab-panel value="a">pa</ui-tab-panel><ui-tab-panel value="b">pb</ui-tab-panel></ui-tabs>'],
  ]) {
    await mount(around(table(row(1) + row(2, ['2', inner, '1s', 'p']) + row(3))));
    await settled(); await soon(); await $('ui-grid').settled;
    $('#before').focus();
    const seen = [];
    for (let i = 0; i < 4 && at() !== 'after'; i++) { await keys('Tab'); seen.push(at() === 'after' ? 'after' : /^(td|th)$/.test(document.activeElement.localName) ? 'cell' : 'inside'); }
    eq(seen, ['cell', 'after'], `${name}: Tab order is the first cell, then after the grid`);
    await focusOn(cell(2, 1)); await keys('Enter');
    eq(!!$('#c2-1 [tabindex]') && $('#c2-1').contains(document.activeElement), true, `${name}: Enter still goes into it`);
  }
});

await test('ui-grid: a click on a cell half out of the viewport reveals it by scrolling the page', async () => {
  await mount(`<div style="height:3000px">tall</div>${GRID}<div style="height:3000px">tall</div>`);
  const c = cell(2, 1), vh = document.documentElement.clientHeight;
  const place = () => { const r = c.getBoundingClientRect(); window.scrollBy(0, r.top - (vh - r.height / 2)); return c.getBoundingClientRect(); };
  const r = place();
  eq([r.top < vh, r.bottom > vh], [true, true], 'the cell is half below the bottom of the viewport');
  await drive([{ click: [Math.round(r.left + 4), Math.round(r.top + 2)] }]); await $('ui-grid').settled;
  const after = c.getBoundingClientRect();
  eq([at(), after.bottom <= vh + 0.5, after.top >= -0.5], ['c2-1', true, true], 'a click on its visible half: the page scrolled to show the whole cell');
  window.scrollTo(0, 0);
});

await test('ui-grid: Left and Right follow the row\'s direction: one cell\'s own dir does not reverse them, a dir on the table does', async () => {
  await mount(around(table(row(1) + row(2).replace('<td id="c2-1">', '<td id="c2-1" dir="rtl">') + row(3))));
  await focusOn(cell(2, 0));
  const seen = [];
  for (let i = 0; i < 3; i++) { await keys('ArrowRight'); seen.push(at()); }
  eq(seen, ['c2-1', 'c2-2', 'c2-3'], 'Right from the first cell three times, a middle cell having its own dir: 1, 2, 3');
  await mount(around(GRID.replace('<table class="table">', '<table class="table" dir="rtl">')));
  await focusOn(cell(2, 1));
  await keys('ArrowLeft'); eq(at(), 'c2-2', 'dir="rtl" on the table (below the host): Left is forward');
  await keys('ArrowRight', 'ArrowRight'); eq(at(), 'c2-0', 'and Right back');
});

await test('ui-grid: a grid or a treegrid in a cell settles, is one stop of the outer grid, and Enter enters it', async () => {
  const inner = (tag) => `<${tag} aria-label="inner"><table class="table"><tbody><tr><td id="i0">a</td><td id="i1">b</td></tr><tr><td id="i2">c</td><td id="i3">d</td></tr></tbody></table></${tag}>`;
  for (const tag of ['ui-grid', 'ui-treegrid']) {
    let records = 0;
    const mo = new MutationObserver((r) => { records += r.length; });
    mo.observe(document, { subtree: true, attributes: true, attributeFilter: ['tabindex'] });
    await mount(around(table(row(1) + row(2, ['2', inner(tag), '1s', 'p']) + row(3))));
    await settled(); await soon(); await soon(); await $('ui-grid').settled;
    const first = records; await soon(); await soon(); await soon();
    mo.disconnect();
    eq([records - first, records < 200], [0, true], `${tag} in a cell: tabindex writes stop, and few were made`);
    $('#before').focus();
    const seen = [];
    for (let i = 0; i < 4 && at() !== 'after'; i++) { await keys('Tab'); seen.push(at() === 'after' ? 'after' : /^(td|th)$/.test(document.activeElement.localName) ? (document.activeElement.id.startsWith('i') ? 'inner' : 'cell') : 'other'); }
    eq(seen, ['cell', 'after'], `${tag} in a cell: Tab order is the outer first cell, then after`);
    await focusOn(cell(2, 1)); await keys('Enter');
    if (tag === 'ui-treegrid') {
      // A treegrid's rows take focus (L-043), and its first focusable item is its first row: Enter lands there.
      eq([document.activeElement.localName, document.activeElement.contains($('#i0'))], ['tr', true], `${tag} in a cell: Enter goes into it, to its first row`);
      await keys('ArrowRight'); eq(at(), 'i0', `${tag} in a cell: Right from the row (a leaf) to its first cell`);
    } else eq(at(), 'i0', `${tag} in a cell: Enter goes into it, to its first cell`);
    await keys('ArrowRight'); eq(at(), 'i1', `${tag} in a cell: the inner grid's own keys work`);
    await keys('Escape'); eq(at(), 'c2-1', `${tag} in a cell: Escape back to the outer cell`);
  }
});

await test('ui-grid: a style or class write inside a cell re-reads nothing; a class that hides a row still does', async () => {
  await mount(around(table(row(1) + row(2, ['2', '<span id="sp">x</span>', '1s', 'p']) + row(3)) + '<style>.gone{display:none}</style>'));
  await settled(); await soon(); await $('ui-grid').settled;
  const proto = Element.prototype, real = proto.checkVisibility;
  let calls = 0;
  proto.checkVisibility = function (...a) { calls++; return real.apply(this, a); };
  try {
    $('#sp').style.color = 'red'; $('#sp').className = 'x'; await settled(); await soon(); await $('ui-grid').settled;
    eq(calls, 0, 'a style and a class on a span in a cell: no cell is read again');
    $('#r2').className = 'gone'; await settled(); await soon(); await $('ui-grid').settled;
    eq(calls > 0, true, 'a class on a row: the cells are read again');
  } finally { proto.checkVisibility = real; }
  eq($('#c2-1').checkVisibility(), false, 'and that row is hidden');
});

await test('ui-grid: the focused row hidden by a style or a class: focus is on a drawn cell at once', async () => {
  for (const how of ['style', 'class']) {
    await mount(around(GRID + '<style>.gone{display:none}</style>'));
    await focusOn(cell(2, 1));
    if (how === 'style') $('#r2').style.display = 'none'; else $('#r2').className = 'gone';
    await settled(); await soon(); await $('ui-grid').settled;
    eq(at(), 'c3-1', `${how}: focus moved to the cell at the same place`);
  }
});

await test('ui-grid: a sort while focus is on a control inside a cell keeps focus on the control', async () => {
  await mount(around(table([1, 2, 3].map((n) => row(n, [`${n}`, `<button id="b${n}">go</button>`, 'x', 'y'])).join(''))));
  await focusOn(cell(2, 1)); await keys('Enter');
  eq(at(), 'b2', 'Enter went into the cell');
  for (const r of [...$('tbody').rows].reverse()) $('tbody').append(r);
  await settled(); await soon(); await $('ui-grid').settled;
  eq(at(), 'b2', 'every row appended in reverse: focus is on the button, not the cell');
});
