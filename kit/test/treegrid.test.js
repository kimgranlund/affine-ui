// Tests of ui-treegrid (kit/components/treegrid): the second sibling of the structures family in docs/loops/parity/plan.md. ui-grid's
// own tests (./grid.test.js) cover what the treegrid inherits; these cover levels and expansion. Keys and clicks are trusted, through
// drive(). The beforechange rows are ./beforechange/treegrid.js, run by beforechange.test.js.
import '../components/treegrid/treegrid.define.js';
import { stage, eq, test, mount, drive } from './harness.js';
import { settled } from '../core/signals.js';
import { createAgent } from '../core/agent.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/index/index.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('index.css did not load')), { once: true });
  document.head.append(link);
});

// kit (1) > core (2) > roving (3), signals (3); kit > catalog (2); docs (1) > model (2); readme (1)
const BODY = [['kit', 1, 'kit'], ['core', 2, 'core'], ['roving', 3], ['signals', 3], ['catalog', 2], ['docs', 1, 'docs'], ['model', 2], ['readme', 1]];
const tr = ([name, level, value]) => `<tr id="${name}"${level > 1 ? ` aria-level="${level}"` : ''}${value ? ` data-value="${value}"` : ''}><td id="${name}-0">${name}</td><td id="${name}-1">${name} kind</td><td id="${name}-2">${level}</td></tr>`;
const GRID = (expanded = '', body = BODY) => `<ui-treegrid aria-label="Files"${expanded ? ` expanded="${expanded}"` : ''}><table class="index"><thead><tr><th>Name</th><th>Kind</th><th>Level</th></tr></thead><tbody>${body.map(tr).join('')}</tbody></table></ui-treegrid>`;
const around = (inner) => `<div><span tabindex="0" id="before">Before</span>${inner}<span tabindex="0" id="after">After</span></div>`;
const $ = (sel) => /** @type {any} */ (stage.querySelector(sel));
const at = () => document.activeElement?.id || document.activeElement?.localName;
const tg = () => $('ui-treegrid');
const keys = async (...ks) => { await drive(ks.map((k) => ({ press: k }))); await tg().settled; };
const focusOn = async (id) => { $(`#${id}`).focus(); await tg().settled; };
const shown = () => [...stage.querySelectorAll('tbody tr')].filter((r) => r.checkVisibility()).map((r) => r.id);
const aria = (id) => ['aria-level', 'aria-setsize', 'aria-posinset', 'aria-expanded'].map((a) => $(`#${id}`).getAttribute(a));

await test('ui-treegrid: role treegrid, and aria-level, -setsize, -posinset and -expanded on every body row', async () => {
  await mount(GRID('kit'));
  eq([$('table').getAttribute('role'), $('table').getAttribute('aria-label'), $('thead tr').hasAttribute('aria-level')], ['treegrid', 'Files', false], 'the table is a named treegrid; the head row is no tree row');
  eq(BODY.map(([n]) => aria(n)), [['1', '3', '1', 'true'], ['2', '2', '1', 'false'], ['3', '2', '1', null], ['3', '2', '2', null], ['2', '2', '2', null], ['1', '3', '2', 'false'], ['2', '1', '1', null], ['1', '3', '3', null]], 'level, set size, position, and expanded on a parent only');
  eq(shown(), ['kit', 'core', 'catalog', 'docs', 'readme'], 'rows under a closed parent are not drawn');
  eq([$('#roving').hasAttribute('data-folded'), $('#core').hasAttribute('data-folded')], [true, false], 'and are marked folded');
  $('#readme').hidden = true; await tg().settled;
  eq([aria('docs')[1], aria('kit')[1]], ['2', '2'], 'a row the author hides is not counted');
});

await test('ui-treegrid: one tab stop, never on a folded row', async () => {
  await mount(around(GRID('kit core')));
  await focusOn('signals-1');
  $('#before').focus();
  eq([...stage.querySelectorAll('td, th')].filter((c) => c.tabIndex === 0).map((c) => c.id), ['signals-1'], 'the tab stop is the cell last focused');
  tg().expanded = 'kit'; await tg().settled;
  const stops = [...stage.querySelectorAll('td, th')].filter((c) => c.tabIndex === 0);
  eq([stops.length, stops[0]?.id === 'signals-1', !!stops[0]?.checkVisibility()], [1, false, true], 'its row folded: one tab stop, on a drawn cell');
  await keys('Tab');
  eq([document.activeElement === stops[0], !!document.activeElement?.checkVisibility()], [true, true], 'Tab lands on it');
  await keys('Tab');
  eq(at(), 'after', 'and the next Tab leaves');
});

await test('ui-treegrid: Right opens a closed parent, then moves right; Left closes an open parent, else climbs to its parent row', async () => {
  await mount(around(GRID()));
  const heard = []; tg().addEventListener('change', () => heard.push(tg().expanded));
  await focusOn('kit-0');
  eq([aria('kit')[3], shown()], ['false', ['kit', 'docs', 'readme']], 'closed at first');
  await keys('ArrowRight');
  eq([at(), aria('kit')[3], shown(), heard], ['kit-0', 'true', ['kit', 'core', 'catalog', 'docs', 'readme'], ['kit']], 'Right opens it; focus stays');
  await keys('ArrowRight');
  eq([at(), heard], ['kit-1', ['kit']], 'Right on an open parent moves to the next cell');
  await keys('ArrowLeft', 'ArrowDown', 'ArrowRight');
  eq([at(), tg().expanded, heard], ['core-0', 'kit core', ['kit', 'kit core']], 'Right opens a level 2 parent');
  await keys('ArrowDown', 'ArrowRight');
  eq([at(), heard.length], ['roving-1', 2], 'Right on a leaf\'s first cell moves right');
  await keys('ArrowLeft', 'ArrowLeft');
  eq([at(), heard.length], ['roving', 2], 'Left on a leaf\'s first cell goes back to its row');
  await keys('ArrowLeft');
  eq([at(), heard.length], ['core', 2], 'Left on a leaf row climbs to its parent row, two levels down, not to the top');
  await keys('ArrowLeft');
  eq([at(), tg().expanded, shown()], ['core', 'kit', ['kit', 'core', 'catalog', 'docs', 'readme']], 'Left on an open parent row closes it');
  await keys('ArrowLeft');
  eq(at(), 'kit', 'Left on a closed parent row climbs');
  await keys('ArrowLeft');
  eq([at(), tg().expanded], ['kit', ''], 'Left closes the top one');
  await keys('ArrowLeft');
  eq([at(), tg().expanded], ['kit', ''], 'Left at level 1, closed, does nothing');
  await keys('ArrowDown');
  eq(at(), 'docs', 'Down from a row passes over the folded rows to the next row');
  await keys('ArrowRight');
  eq([at(), tg().expanded], ['docs', 'docs'], 'Right on a closed parent row opens it; focus stays on the row');
  await keys('ArrowRight');
  eq([at(), heard.length], ['docs-0', 5], 'Right on an open parent row moves to its first cell');
  await keys('ArrowLeft', 'ArrowDown', 'ArrowRight');
  eq([at(), tg().expanded], ['model-0', 'docs'], 'Right on a leaf row moves to its first cell');
});

await test('ui-treegrid: in a cell other than the first, Right and Left move as in a grid', async () => {
  await mount(around(GRID()));
  await focusOn('kit-1');
  await keys('ArrowRight');
  eq([at(), tg().expanded], ['kit-2', ''], 'Right in the second cell moves, opening nothing');
  await keys('ArrowLeft', 'ArrowLeft');
  eq([at(), tg().expanded], ['kit-0', ''], 'Left moves back to the first cell');
});

await test('ui-treegrid: under direction rtl, Left opens and Right closes; the indent and the closed caret are mirrored', async () => {
  await mount(around(`<div dir="rtl" style="width:40em">${GRID()}</div>`));
  const caret = (id) => getComputedStyle($(`#${id}-0`), '::before').transform;
  eq(caret('kit').startsWith('matrix(-1'), true, 'the closed caret points to the left');
  await focusOn('kit-0');
  await keys('ArrowRight'); eq([at(), tg().expanded], ['kit', ''], 'Right on the first cell goes back to the row: it is the back key');
  await keys('ArrowRight'); eq([at(), tg().expanded], ['kit', ''], 'Right on a closed parent row at level 1 does nothing: it is the closing key');
  await keys('ArrowLeft'); eq([at(), tg().expanded], ['kit', 'kit'], 'Left on the row opens');
  await keys('ArrowLeft'); eq([at(), tg().expanded], ['kit-0', 'kit'], 'Left on an open parent row moves to its first cell');
  await keys('ArrowLeft'); eq([at(), tg().expanded], ['kit-1', 'kit'], 'Left on an open parent\'s first cell moves to the next cell');
  await keys('ArrowRight');
  eq(caret('kit').startsWith('matrix(-1'), false, 'the open caret points down');
  const text = (id) => { const r = document.createRange(); r.selectNodeContents($(`#${id}-0`)); return r.getBoundingClientRect().right; };
  eq(text('core') < text('kit') - 1, true, 'a child\'s text is indented from the right');
  await keys('ArrowDown', 'ArrowRight'); eq(at(), 'core', 'Right on a child\'s first cell goes back to its row');
  await keys('ArrowRight'); eq(at(), 'kit', 'Right on a closed child row climbs');
  await keys('ArrowRight'); eq([at(), tg().expanded], ['kit', ''], 'Right on an open parent row closes it');
});

await test('ui-treegrid: a parent that closes while focus is under it takes the focus', async () => {
  await mount(around(GRID('kit core')));
  await focusOn('signals-2');
  tg().collapse('kit'); await tg().settled; await settled();
  eq([at(), shown()], ['kit', ['kit', 'docs', 'readme']], 'collapse() moves focus to the parent row');
  tg().expand('kit'); await tg().settled;
  await focusOn('roving-1');
  eq(at(), 'roving-1', 'first: focus in a cell two levels down');
  tg().expanded = 'core'; await tg().settled; await settled();
  eq([shown().includes('roving'), at()], [false, 'kit'], 'a property write that folds it moves focus to the nearest shown row above: kit, since core is folded too');
  tg().expand('kit'); await tg().settled;
  await focusOn('core');
  eq(at(), 'core', 'focus on a row now');
  await keys('ArrowLeft');
  eq([at(), tg().expanded, shown().includes('roving')], ['core', 'kit', false], 'Left on an open row closes it; focus stays on the row');
  await focusOn('kit-2');
  tg().collapse('kit'); await tg().settled; await settled();
  eq(at(), 'kit-2', 'focus in the parent\'s own row stays where it is');
});

await test('ui-treegrid: rows take focus: the ring on the row\'s edge, the tab stop on the row last focused, Enter toggles a parent once while held, Home and End go to the first and last rows', async () => {
  await mount(around(GRID('kit')));
  const row = $('#kit');
  eq([row.tabIndex, row.hasAttribute('tabindex'), $('thead tr').hasAttribute('tabindex')], [-1, true, false], 'a body row is focusable, not a stop; the head row is no row of the tree');
  await focusOn('before');
  await keys('Tab');
  eq(document.activeElement.localName, 'th', 'Tab enters on the header\'s first cell, the first item');
  await keys('ArrowDown', 'ArrowLeft');
  eq(at(), 'kit', 'Down to the first body cell, Left to its row');
  const st = getComputedStyle(row);
  eq([row.matches(':focus-visible'), st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0, st.outlineOffset], [true, true, '0px'], 'the focused row draws the ring on its own edge');
  eq([...stage.querySelectorAll('tr, td, th')].filter((c) => c.tabIndex === 0).map((c) => c.id), ['kit'], 'the row is the one tab stop now');
  await keys('Tab');
  eq(at(), 'after', 'Tab from the row leaves the grid');
  await keys('Shift+Tab');
  eq(at(), 'kit', 'and Shift+Tab comes back to the row');
  const heard = []; tg().addEventListener('change', () => heard.push(tg().expanded));
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await tg().settled;
  eq([heard, at()], [[''], 'kit'], 'a held Enter closes the parent once; focus stays on the row');
  await keys('Enter');
  eq([heard, tg().expanded], [['', 'kit'], 'kit'], 'Enter again opens it');
  await keys('End');
  eq(at(), 'readme', 'End: the last row');
  await keys('Home');
  eq(at(), 'kit', 'Home: the first row');
  await keys('Control+End');
  eq(at(), 'readme', 'Ctrl+End on a row: the last row');
  await keys('ArrowUp');
  eq(at(), 'docs', 'Up: the previous shown row');
  await focusOn('readme-1');
  await keys('Enter');
  eq([at(), heard.length], ['readme-1', 2], 'Enter on a cell opens nothing');
  await focusOn('catalog');
  await keys('Enter');
  eq([at(), heard.length], ['catalog', 2], 'Enter on a leaf row does nothing');
});

await test('ui-treegrid: Up and Down from a header cell and the first body cell keep the column (a row in no column)', async () => {
  await mount(GRID('kit'));
  await focusOn('kit-1');
  await keys('ArrowUp');
  eq([document.activeElement.localName, document.activeElement.cellIndex], ['th', 1], 'Up from the second cell of the first body row: the second header cell');
  await keys('ArrowDown');
  eq(at(), 'kit-1', 'Down from it: back to the second cell, not the row');
  await keys('ArrowDown');
  eq(at(), 'core-1', 'Down again: the same column of the next row');
});

await test('ui-treegrid: a treegrid in a ui-grid\'s cell, with a row focused, settles: one tab stop in the outer grid, and the page does not hang', async () => {
  await import('../components/grid/grid.define.js');
  await mount(around(`<ui-grid aria-label="Outer"><table><tbody><tr><td id="o-0">outer</td><td id="o-1">${GRID('kit')}</td></tr></tbody></table></ui-grid>`));
  const inner = tg();
  inner.querySelector('#kit').focus(); await inner.settled; await settled();
  for (let n = 0; n < 5; n++) await new Promise((r) => setTimeout(r, 0));
  eq(document.activeElement.id, 'kit', 'the inner row holds focus');
  const outer = $('ui-grid');
  const stops = [...stage.querySelectorAll('ui-grid [tabindex]')].filter((e) => e.tabIndex === 0);
  eq([stops.length, outer.contains(stops[0])], [1, true], 'one tab stop in the outer grid');
});

await test('ui-treegrid: a click in a parent\'s caret box opens and closes it; a click on its text does not', async () => {
  await mount(GRID());
  const cell = $('#kit-0'), r = cell.getBoundingClientRect(), s = getComputedStyle(cell), b = getComputedStyle(cell, '::before');
  const x = Math.round(r.left + parseFloat(s.paddingLeft) + parseFloat(b.marginLeft) + parseFloat(b.width) / 2), y = Math.round(r.top + r.height / 2);
  const range = document.createRange(); range.selectNodeContents(cell); const t = range.getBoundingClientRect();
  await drive([{ click: [Math.round(t.left + t.width / 2), y] }]); await tg().settled;
  eq([tg().expanded, at()], ['', 'kit-0'], 'a click on the text focuses the cell and opens nothing');
  await drive([{ click: [x, y] }]); await tg().settled;
  eq(tg().expanded, 'kit', 'a click on the caret opens');
  await drive([{ click: [x, y] }]); await tg().settled;
  eq(tg().expanded, '', 'again closes');
  const leaf = $('#readme-0').getBoundingClientRect();
  await drive([{ click: [x, Math.round(leaf.top + leaf.height / 2)] }]); await tg().settled;
  eq([tg().expanded, at()], ['', 'readme-0'], 'a click in a leaf\'s empty caret box opens nothing');
});

await test('ui-treegrid: rows added and removed after connect take their place in the levels', async () => {
  await mount(around(GRID('kit docs')));
  $('#model').insertAdjacentHTML('afterend', tr(['guide', 2]));
  await tg().settled;
  eq([aria('model'), aria('guide')], [['2', '2', '1', null], ['2', '2', '2', null]], 'an added child is counted');
  $('#readme').insertAdjacentHTML('afterend', tr(['deep', 2]));
  await tg().settled;
  eq([aria('readme')[3], aria('deep')[2], shown().includes('deep')], ['false', '1', false], 'a deeper row after a leaf makes it a closed parent');
  $('#core').remove(); $('#roving').remove(); $('#signals').remove();
  await tg().settled;
  eq([aria('catalog'), aria('kit')[3]], [['2', '1', '1', null], 'true'], 'removed rows leave the count');
  $('#catalog').remove(); await tg().settled;
  eq(aria('kit')[3], null, 'a parent with no rows under it is a leaf');
  await focusOn('docs-0');
  await keys('ArrowDown', 'ArrowDown', 'ArrowDown');
  eq(at(), 'readme-0', 'Down reaches added rows and passes folded ones');
});

/** A length, read from a probe of the tokens. */
const token = (on, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; on.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const textLeft = (id) => { const r = document.createRange(); r.selectNodeContents($(`#${id}-0`).lastChild); return r.getBoundingClientRect().left; };
await test('ui-treegrid: geometry at 10, 14 and 22px: the caret box a slot wide, then a gutter, and one slot and a gutter per level', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:50em">${GRID('kit core')}</div>`);
    const w = stage.firstElementChild, S = token(w, '--control-slot'), G = token(w, '--control-gutter'), I = token(w, '--control-icon-sm');
    const content = (id) => { const c = $(`#${id}-0`), r = c.getBoundingClientRect(), s = getComputedStyle(c); return r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft); };
    for (const [id, level] of [['kit', 1], ['core', 2], ['roving', 3], ['readme', 1]]) {
      const b = getComputedStyle($(`#${id}-0`), '::before');
      near(parseFloat(b.width), I, `${f}px: ${id}'s caret is an icon-sm wide`);
      near(textLeft(id) - content(id), (level - 1) * (S + G) + S + G, `${f}px: ${id}'s text sits a slot and a gutter in, and one slot and a gutter more per level`);
      near(parseFloat(b.marginLeft) - (level - 1) * (S + G), (S - I) / 2, `${f}px: ${id}'s caret is centred in its slot`);
    }
    near(content('kit'), content('core'), `${f}px: the cells themselves are not moved`);
  }
});

await test('ui-treegrid: hidden treegrids and folded rows are not drawn', async () => {
  await mount(GRID('kit'));
  eq([getComputedStyle(tg()).display, getComputedStyle($('#core')).display], ['block', 'table-row'], 'shown');
  tg().expanded = ''; await tg().settled;
  eq(getComputedStyle($('#core')).display, 'none', 'a folded row');
  tg().hidden = true;
  eq(getComputedStyle(tg()).display, 'none', 'a hidden treegrid');
});

await test('ui-treegrid: a key from a first cell with spaces opens; a parent with no key never does', async () => {
  const body = '<tr id="a"><td id="a-0">My Folder</td><td id="a-1">x</td></tr><tr id="b" aria-level="2"><td id="b-0">inner</td><td>y</td></tr><tr id="c"><td id="c-0"></td><td>z</td></tr><tr id="d" aria-level="2"><td id="d-0">under</td><td>w</td></tr>';
  await mount(around(`<ui-treegrid aria-label="Files"><table class="index"><tbody>${body}</tbody></table></ui-treegrid>`));
  const heard = []; tg().addEventListener('change', () => heard.push(tg().expanded));
  await focusOn('a-0');
  await keys('ArrowRight');
  eq([tg().expanded, $('#a').getAttribute('aria-expanded'), heard], ['My-Folder', 'true', ['My-Folder']], 'its key is the text, spaces as -');
  await keys('ArrowRight');
  eq([at(), heard.length], ['a-1', 1], 'open: Right moves on, and fires nothing');
  await focusOn('c-0');
  await keys('ArrowRight', 'ArrowRight');
  eq([tg().expanded, $('#c').getAttribute('aria-expanded'), heard.length, shown().includes('d')], ['My-Folder', 'false', 1, false], 'a parent with an empty key stays closed and fires nothing');
});

await test('ui-treegrid: under rtl, a click in the caret box at the right of the first cell opens it', async () => {
  await mount(`<div dir="rtl">${GRID()}</div>`);
  const cell = $('#kit-0'), r = cell.getBoundingClientRect(), s = getComputedStyle(cell), b = getComputedStyle(cell, '::before');
  const y = Math.round(r.top + r.height / 2);
  const x = Math.round(r.right - parseFloat(s.paddingRight) - parseFloat(b.marginRight) - parseFloat(b.width) / 2);
  await drive([{ click: [Math.round(r.left + 4), y] }]); await tg().settled;
  eq(tg().expanded, '', 'a click at the left end of the cell opens nothing');
  await drive([{ click: [x, y] }]); await tg().settled;
  eq(tg().expanded, 'kit', 'a click on the caret, at the right, opens');
});

await test('ui-treegrid: a folded row a page\'s own CSS draws is still never reached', async () => {
  await mount(around(`<style>ui-treegrid tr { display: table-row; }</style>${GRID()}`));
  eq($('#core').checkVisibility(), true, 'the page draws a folded row');
  await focusOn('kit-1');
  await keys('ArrowDown');
  eq(at(), 'docs-1', 'Down passes over it');
});

await test('ui-treegrid: an agent sees it by its name, with expanded and the parents', async () => {
  await mount(GRID('kit'));
  const me = createAgent().snapshot().find((c) => c.component === 'treegrid');
  eq([me?.label, me?.expanded, me?.actions], ['Files', 'kit', ['expand', 'collapse', 'toggle']], 'listed, named, with its key and actions');
  await mount(GRID().replace('<ui-treegrid aria-label="Files">', '<ui-treegrid>'));
  eq(createAgent().snapshot().find((c) => c.component === 'treegrid')?.label, undefined, 'with no name, none (the validator refuses it: needs-name)');
});

await test('ui-treegrid: a body row is as tall as the same row of a plain index, at 10, 14 and 22px', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:50em"><table class="index" id="plain"><tbody>${tr(['p', 1])}${tr(['q', 2])}</tbody></table>${GRID('kit core')}</div>`);
    const h = (sel) => $(sel).getBoundingClientRect().height;
    eq([h('#kit'), h('#core'), h('#roving')].map((v) => Math.round(v * 100) / 100), [h('#p'), h('#p'), h('#p')].map((v) => Math.round(v * 100) / 100), `${f}px: the caret box does not change a row's height`);
  }
});

await test('ui-treegrid: each level 2 to 8 is one step in, and a row deeper than 8 keeps level 8\'s indent', async () => {
  const chain = Array.from({ length: 12 }, (_, i) => [`n${i + 1}`, i + 1, i < 11 ? `n${i + 1}` : undefined]);
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:60em">${GRID(chain.slice(0, 11).map(([n]) => n).join(' '), chain)}</div>`);
    const w = stage.firstElementChild, S = token(w, '--control-slot'), G = token(w, '--control-gutter'), I = token(w, '--control-icon-sm');
    const lead = (n) => parseFloat(getComputedStyle($(`#n${n}-0`), '::before').marginLeft);
    for (let n = 1; n <= 12; n++) near(lead(n), (Math.min(n, 8) - 1) * (S + G) + (S - I) / 2, `${f}px: level ${n}'s caret`);
    eq([$('#n9').getAttribute('data-level'), $('#n12').getAttribute('data-level'), $('#n12').getAttribute('aria-level'), $('#n5').getAttribute('data-level')], ['8', '8', '12', '5'], `${f}px: data-level is the level, at most 8; aria-level is the author's`);
  }
});

await test('ui-treegrid: Right on the first cell of a parent with an empty key moves to the next cell', async () => {
  const body = '<tr id="c"><td id="c-0"></td><td id="c-1">z</td></tr><tr id="d" aria-level="2"><td id="d-0">under</td><td>w</td></tr>';
  await mount(around(`<ui-treegrid aria-label="Files"><table class="index"><tbody>${body}</tbody></table></ui-treegrid>`));
  await focusOn('c-0');
  await keys('ArrowRight');
  eq([at(), tg().expanded ?? ''], ['c-1', ''], 'it moved, and opened nothing');
});

await test('ui-treegrid: a dir on the table itself mirrors the keys', async () => {
  await mount(around(GRID('kit core').replace('<table class="index">', '<table class="index" dir="rtl">')));
  await focusOn('kit');
  await keys('ArrowRight'); eq([tg().expanded, at()], ['core', 'kit'], 'Right closes an open parent row');
  await keys('ArrowLeft'); eq([tg().expanded, at()], ['kit core', 'kit'], 'Left opens it');
  await keys('ArrowLeft'); eq(at(), 'kit-0', 'Left on an open parent row moves to its first cell');
  await keys('ArrowLeft'); eq(at(), 'kit-1', 'Left on an open parent\'s first cell moves to the next cell, as the grid\'s does');
});

await test('ui-treegrid: expand of a key opens the parent, not an earlier leaf with that key', async () => {
  await mount(GRID('', [['docs', 1], ['parent', 1, 'docs'], ['child', 2]]));
  const opened = tg().expand('docs'); await tg().settled;
  eq([opened, tg().expanded, $('#parent').getAttribute('aria-expanded')], [true, 'docs', 'true'], 'the first parent with the key');
  eq([tg().collapse('docs'), tg().expanded], [true, ''], 'and closes it');
});

await test('ui-treegrid: a parent\'s first cell with its own dir, in a table that has none, still opens on Right', async () => {
  await mount(around(GRID().replace('<td id="kit-0">', '<td id="kit-0" dir="rtl">')));
  await focusOn('kit-0');
  await keys('ArrowRight'); eq([tg().expanded, at()], ['kit', 'kit-0'], 'Right opens it');
  await keys('ArrowLeft'); eq([tg().expanded ?? '', at()], ['kit', 'kit'], 'Left goes back to the row');
  await keys('ArrowLeft'); eq([tg().expanded ?? '', at()], ['', 'kit'], 'and on the row closes it');
});

// L-044: ui-grid's focus recovery (#recover) knows a focused row too, not only a cell: a script that removes or hides the focused row leaves focus on the row
// now at its place (the next drawn one), else on the one before; never on the page.
await test('ui-treegrid: a focused row removed or hidden by a script (hidden, display or visibility by a style, a class) gives focus to the next drawn row, the last one to the row before', async () => {
  await mount(around(`<style>.gone { display: none; }</style>${GRID('kit core docs')}`));
  const step = async (id, act, want, what) => {
    await focusOn(id);
    eq(at(), id, `on ${id} first`);
    act($(`#${id}`));
    await settled(); await tg().settled; await new Promise((r) => setTimeout(r)); await tg().settled;
    eq(at(), want, what);
  };
  await step('roving', (row) => row.remove(), 'signals', 'removed: the next drawn row');
  await step('signals', (row) => { row.hidden = true; }, 'catalog', 'hidden: the next drawn row');
  await step('catalog', (row) => { row.style.display = 'none'; }, 'docs', 'display: none by a style: the next drawn row');
  await step('docs', (row) => { row.style.visibility = 'hidden'; }, 'model', 'visibility: hidden by a style: the next drawn row');
  await step('model', (row) => { row.className = 'gone'; }, 'readme', 'display: none by a class: the next drawn row');
  await step('readme', (row) => row.remove(), 'core', 'the last row removed: the drawn row before it (catalog, docs and model are hidden)');
});

// The gap "the treegrid's caret hit box still reads the cell's own direction": the caret is drawn by the cell's direction (its ::before is the cell's content), so
// the hit box reads that too. A click at the caret as drawn opens a level 2 parent, and one at the mirror place opens nothing, for each mix of a dir on the table,
// the row and the cell, under an ancestor zoom and transform too (the box is read from the screen, the caret's lengths from the computed style).
for (const [where, wrap] of [['plain', (x) => x], ['zoomed 1.5', (x) => `<div style="zoom:1.5">${x}</div>`], ['scaled 2', (x) => `<div style="transform:scale(2);transform-origin:0 0">${x}</div>`]]) {
  await test(`ui-treegrid: a click on the caret as drawn opens a level 2 parent and one at its mirror place does not, whatever dir the table, row or cell has (${where})`, async () => {
    for (const [mix, table, row, cell] of [['ltr', '', '', ''], ['rtl table', ' dir="rtl"', '', ''], ['rtl cell in an ltr table', '', '', ' dir="rtl"'], ['ltr cell in an rtl table', ' dir="rtl"', '', ' dir="ltr"'], ['rtl row, ltr cell', '', ' dir="rtl"', ' dir="ltr"']]) {
      const markup = GRID('kit').replace('<table class="index">', `<table class="index"${table}>`).replace('<tr id="core"', `<tr id="core"${row}`).replace('<td id="core-0">', `<td id="core-0"${cell}>`);
      await mount(wrap(`<div style="width:40em">${markup}</div>`));
      const c = $('#core-0'), r = c.getBoundingClientRect(), k = r.width / parseFloat(getComputedStyle(c).width), b = getComputedStyle(c, '::before');
      const g = document.createRange(); g.selectNodeContents(c.lastChild); const t = g.getBoundingClientRect();
      const rtl = getComputedStyle(c).direction === 'rtl', w = parseFloat(b.width);
      const x = rtl ? t.right + k * (parseFloat(b.marginLeft) + w / 2) : t.left - k * (parseFloat(b.marginRight) + w / 2), y = Math.round(r.top + r.height / 2);
      await drive([{ click: [Math.round(r.left + r.right - x), y] }]); await tg().settled;
      eq(tg().expanded, 'kit', `${mix}: a click at the caret's mirror place opens nothing`);
      await drive([{ click: [Math.round(x), y] }]); await tg().settled;
      eq(tg().expanded, 'kit core', `${mix}: a click on the caret as drawn opens it`);
    }
  });
}
