import { settled, signal } from '../core/signals.js';
import { roving, gridNav } from '../core/roving.js';
import { eq, test, mount, drive, mid, soon } from './harness.js';

// roving() and gridNav() (kit/core/roving.js), driven by trusted keys. Each test mounts plain items and the behaviour itself.

const list = (n, extra = '', attrs = () => '') => `<div role="listbox"${extra}>${Array.from({ length: n }, (_, i) => `<div role="option" data-i="${i}"${attrs(i)}>Item ${i}</div>`).join('')}</div>`;
const idx = (el) => (el ? Number(el.dataset.i) : null);
const focused = () => idx(document.activeElement?.dataset?.i === undefined ? null : document.activeElement);
const tabs = (root) => [...root.querySelectorAll('[role=option]')].map((el) => el.tabIndex);
/** Whether the last keydown that reached the document was prevented. */
let lastPrevented = null;
document.addEventListener('keydown', (e) => { lastPrevented = e.defaultPrevented; });

/** Mounts a list, starts roving on it, and returns the root, the items, the moves heard and the cleanup. */
const setup = async (markup, options = {}) => {
  const root = await mount(markup);
  const items = () => [...root.querySelectorAll('[role=option]')];
  const moves = [];
  const off = roving(root, { items, disabled: (el) => el.hasAttribute('data-off'), onMove: (el, e) => moves.push([idx(el), e.key]), ...options });
  await settled();
  return { root, items, moves, off };
};
const keys = async (...ks) => { for (const k of ks) await drive([{ press: k }]); await settled(); };

await test('roving: focus mode, vertical: one tab stop, Down and Up skip a disabled item, no wrap, Home and End', async () => {
  const { root, items, moves, off } = await setup(list(5, '', (i) => (i === 2 ? ' data-off' : '')));
  eq(tabs(root), [0, -1, -1, -1, -1], 'the first enabled item is the tab stop');
  items()[0].focus();
  await keys('ArrowDown');
  eq([focused(), tabs(root), lastPrevented], [1, [-1, 0, -1, -1, -1], true], 'Down');
  await keys('ArrowDown');
  eq(focused(), 3, 'Down skips the disabled item');
  await keys('ArrowDown', 'ArrowDown');
  eq([focused(), lastPrevented], [4, true], 'Down at the end stays, and is still prevented');
  await keys('ArrowRight');
  eq([focused(), lastPrevented], [4, false], 'Right is not vertical: left alone');
  await keys('Home');
  eq(focused(), 0, 'Home');
  await keys('End');
  eq(focused(), 4, 'End');
  await keys('ArrowUp', 'ArrowUp');
  eq([focused(), tabs(root)], [1, [-1, 0, -1, -1, -1]], 'Up skips the disabled item; the tab stop follows');
  await keys('ArrowUp', 'ArrowUp');
  eq(focused(), 0, 'Up at the start stays');
  eq(moves, [[1, 'ArrowDown'], [3, 'ArrowDown'], [4, 'ArrowDown'], [0, 'Home'], [4, 'End'], [3, 'ArrowUp'], [1, 'ArrowUp'], [0, 'ArrowUp']], 'onMove once per move, none where nothing moved');
  off();
  await keys('ArrowDown');
  eq([focused(), lastPrevented], [0, false], 'after cleanup the keys are left alone');
});

await test('roving: wrap, and a click moves the tab stop', async () => {
  const { root, items } = await setup(list(3), { wrap: true });
  items()[2].focus();
  await keys('ArrowDown');
  eq(focused(), 0, 'Down past the last wraps to the first');
  await keys('ArrowUp');
  eq(focused(), 2, 'Up before the first wraps to the last');
  await drive([{ click: mid(items()[1]) }]);
  await settled();
  eq(tabs(root), [-1, 0, -1], 'the item focused by a click is the tab stop');
});

await test('roving: horizontal, and the logical arrows under dir="rtl"', async () => {
  const { items } = await setup(list(3), { orientation: 'horizontal' });
  items()[0].focus();
  await keys('ArrowRight');
  eq(focused(), 1, 'Right is forward in LTR');
  await keys('ArrowDown');
  eq([focused(), lastPrevented], [1, false], 'Down is not horizontal');
  await keys('ArrowLeft');
  eq(focused(), 0, 'Left is back in LTR');
  const rtl = await setup(list(3, ' dir="rtl"'), { orientation: 'horizontal' });
  rtl.items()[0].focus();
  await keys('ArrowLeft');
  eq(focused(), 1, 'Left is forward in RTL');
  await keys('ArrowRight');
  eq(focused(), 0, 'Right is back in RTL');
});

await test('roving: both orientations, and the Page keys', async () => {
  const { items } = await setup(list(3), { orientation: 'both' });
  items()[0].focus();
  await keys('ArrowRight'); eq(focused(), 1, 'Right');
  await keys('ArrowDown'); eq(focused(), 2, 'Down');
  await keys('ArrowLeft'); eq(focused(), 1, 'Left');
  await keys('ArrowUp'); eq(focused(), 0, 'Up');
  const long = await setup(list(14, '', (i) => (i === 3 ? ' data-off' : '')), { page: 5 });
  long.items()[0].focus();
  await keys('PageDown'); eq(focused(), 6, 'Page Down moves five enabled items (3 is disabled)');
  await keys('PageDown', 'PageDown'); eq(focused(), 13, 'Page Down clamps at the last');
  await keys('PageUp'); eq(focused(), 8, 'Page Up');
  const none = await setup(list(14), { page: 0, ends: false });
  none.items()[0].focus();
  await keys('PageDown', 'End');
  eq([focused(), lastPrevented], [0, false], 'page: 0 and ends: false leave the keys alone');
});

await test('roving: active mode keeps focus on the root and names the item through active.set', async () => {
  let current = null;
  const sets = [];
  const { root, items, moves } = await setup(list(4, ' tabindex="0"', (i) => (i === 1 ? ' data-off' : '')), {
    mode: 'active', active: { get: () => current, set: (el) => { current = el; sets.push(idx(el)); } },
  });
  eq(items().some((el) => el.hasAttribute('tabindex')), false, 'active mode writes no tabindex on an item');
  root.focus();
  await keys('ArrowDown');
  eq([idx(current), document.activeElement === root], [0, true], 'Down from none goes to the first; focus stays on the root');
  await keys('ArrowDown');
  eq(idx(current), 2, 'Down skips the disabled item');
  await keys('End', 'ArrowUp');
  eq(idx(current), 2, 'End, then Up skips the disabled item');
  eq([sets, moves.map((m) => m[0])], [[0, 2, 3, 2], [0, 2, 3, 2]], 'set, then onMove, once per move');
  let threw = '';
  try { roving(root, { items, mode: 'active' }); } catch (e) { threw = e.message; }
  eq(threw.includes('active mode needs'), true, 'active mode without active.set throws');
});

await test('roving: items added, removed and disabled while mounted', async () => {
  const { root, items } = await setup(list(3));
  items()[0].remove();
  await soon();
  eq(tabs(root), [0, -1], 'the tab stop removed: the new first takes it');
  items()[0].setAttribute('data-off', '');
  items()[0].setAttribute('disabled', '');
  await soon();
  eq(tabs(root), [-1, 0], 'the tab stop disabled: the next enabled item takes it');
  root.insertAdjacentHTML('beforeend', '<div role="option" data-i="9">Late</div>');
  await soon();
  eq(tabs(root), [-1, 0, -1], 'an item added gets -1');
  items()[1].focus();
  await keys('ArrowDown');
  eq([focused(), tabs(root)], [9, [-1, -1, 0]], 'an item added later is reached and becomes the tab stop');
});

await test('gridNav: arrows, Home and End in a row, Ctrl+Home and Ctrl+End, paging by rows', async () => {
  const lens = [3, 3, 2, 3, 3];
  const root = await mount(`<div role="grid">${lens.map((n, r) => `<div role="row">${Array.from({ length: n }, (_, c) => `<div role="gridcell" data-rc="${r}${c}">${r}${c}</div>`).join('')}</div>`).join('')}</div>`);
  const rows = () => [...root.querySelectorAll('[role=row]')].map((row) => [...row.querySelectorAll('[role=gridcell]')]);
  const moves = [];
  gridNav(root, { rows, page: 2, onMove: (cell) => moves.push(cell.dataset.rc) });
  await settled();
  const at = () => document.activeElement.dataset.rc;
  eq(rows().flat().map((c) => c.tabIndex).filter((t) => t === 0).length, 1, 'one tab stop');
  rows()[0][0].focus();
  await keys('ArrowRight', 'ArrowRight', 'ArrowRight'); eq(at(), '02', 'Right stops at the row end without wrap');
  await keys('ArrowDown', 'ArrowDown'); eq(at(), '21', 'Down to a shorter row clamps the column');
  await keys('ArrowUp'); eq(at(), '11', 'Up keeps the column it is in');
  await keys('Home'); eq(at(), '10', 'Home');
  await keys('End'); eq(at(), '12', 'End');
  await keys('PageDown'); eq(at(), '32', 'Page Down moves two rows, keeping the column');
  await keys('Control+End'); eq(at(), '42', 'Ctrl+End');
  await keys('PageUp'); eq(at(), '21', 'Page Up two rows, clamped to the short row');
  await keys('PageUp', 'PageUp'); eq(at(), '01', 'Page Up clamps at the first row');
  await keys('Control+Home'); eq(at(), '00', 'Ctrl+Home');
  await keys('ArrowUp', 'ArrowLeft'); eq([at(), lastPrevented], ['00', true], 'Up and Left at the corner stay');
  eq(rows().flat().filter((c) => c.tabIndex === 0).map((c) => c.dataset.rc), ['00'], 'the tab stop follows');
  eq(moves, ['01', '02', '12', '21', '11', '10', '12', '32', '42', '21', '01', '00'], 'onMove once per move');
});

await test('gridNav: wrap across rows, and the logical arrows under dir="rtl"', async () => {
  const root = await mount('<div role="grid" dir="rtl"><div role="row"><div role="gridcell">a</div><div role="gridcell">b</div></div><div role="row"><div role="gridcell">c</div><div role="gridcell">d</div></div></div>');
  const rows = () => [...root.querySelectorAll('[role=row]')].map((row) => [...row.children]);
  gridNav(root, { rows, wrap: true });
  await settled();
  const at = () => document.activeElement.textContent;
  rows()[0][0].focus();
  await keys('ArrowLeft'); eq(at(), 'b', 'Left is forward in RTL');
  await keys('ArrowLeft'); eq(at(), 'c', 'forward past the row end wraps to the next row');
  await keys('ArrowRight'); eq(at(), 'b', 'back before the row start wraps to the previous row');
  await keys('ArrowLeft', 'ArrowLeft', 'ArrowLeft'); eq(at(), 'd', 'no wrap past the last cell');
});

// The radio group on roving(): a click, Space and each arrow key, heard in the capture phase. BEFORE is the log the group
// gave before it moved onto roving(), recorded in Chromium, Firefox and WebKit (each gave this same log).
const BEFORE = [
  "focusin:free",
  "click:free",
  "beforechange:group:item-press:mouse",
  "input:group",
  "change:group",
  "click free => value=free focus=free tabs=0,-1,-1",
  "focusin:org",
  "keydown:org: ",
  "keyup:org: ",
  "click:org",
  "beforechange:group:item-press:keyboard",
  "input:group",
  "change:group",
  "Space org => value=org focus=org tabs=-1,-1,0",
  "keydown:org:ArrowDown",
  "focusin:free",
  "click:free",
  "beforechange:group:list-navigation:keyboard",
  "input:group",
  "change:group",
  "keyup:free:ArrowDown",
  "ArrowDown => value=free focus=free tabs=0,-1,-1",
  "keydown:free:ArrowRight",
  "focusin:team",
  "click:team",
  "beforechange:group:list-navigation:keyboard",
  "input:group",
  "change:group",
  "keyup:team:ArrowRight",
  "ArrowRight => value=team focus=team tabs=-1,0,-1",
  "keydown:team:ArrowUp",
  "focusin:free",
  "click:free",
  "beforechange:group:list-navigation:keyboard",
  "input:group",
  "change:group",
  "keyup:free:ArrowUp",
  "ArrowUp => value=free focus=free tabs=0,-1,-1",
  "keydown:free:ArrowLeft",
  "focusin:org",
  "click:org",
  "beforechange:group:list-navigation:keyboard",
  "input:group",
  "change:group",
  "keyup:org:ArrowLeft",
  "ArrowLeft => value=org focus=org tabs=-1,-1,0",
];
const radioLog = async () => {
  const root = await mount('<ui-radio-group aria-label="Plan" value="team"><ui-radio value="free">Free</ui-radio><ui-radio value="team">Team</ui-radio><ui-radio value="org">Org</ui-radio></ui-radio-group>');
  const at = (v) => root.querySelector(`ui-radio[value="${v}"]`);
  const log = [];
  const name = (t) => (t === root ? 'group' : t.getAttribute?.('value') ?? '?');
  for (const type of ['keydown', 'keyup', 'click', 'focusin', 'beforechange', 'input', 'change']) {
    root.addEventListener(type, (e) => log.push(`${type}:${name(e.target)}${e.key ? ':' + e.key : ''}${e.detail?.reason ? ':' + e.detail.reason + ':' + e.detail.source : ''}${e.defaultPrevented ? ':prevented' : ''}`), true);
  }
  const snap = (what) => { log.push(`${what} => value=${root.value} focus=${name(document.activeElement)} tabs=${[...root.querySelectorAll('ui-radio')].map((r) => r.tabIndex).join(',')}`); };
  await drive([{ click: mid(at('free')) }]); await settled(); snap('click free');
  at('org').focus(); await drive([{ press: 'Space' }]); await settled(); snap('Space org');
  for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) { await drive([{ press: k }]); await settled(); snap(k); }
  return log;
};

await test('roving: the radio group hears the same click, Space and arrow keys as before it moved onto roving()', async () => {
  eq(await radioLog(), BEFORE, 'the event log');
});

await test('roving: the radio group under dir="rtl", and disabled', async () => {
  const root = await mount('<ui-radio-group aria-label="Plan" value="free" dir="rtl"><ui-radio value="free">Free</ui-radio><ui-radio value="team">Team</ui-radio><ui-radio value="org">Org</ui-radio></ui-radio-group>');
  const [free] = root.querySelectorAll('ui-radio');
  free.focus();
  await keys('ArrowLeft');
  eq(root.value, 'team', 'Left is forward in RTL (back from the first would wrap to the last)');
  await keys('ArrowRight');
  eq(root.value, 'free', 'Right is back in RTL (forward from the second would be the third)');
  root.disabled = true;
  await settled();
  eq([...root.querySelectorAll('ui-radio')].map((r) => r.tabIndex), [-1, -1, -1], 'a disabled group has no tab stop');
});

await test('roving: Alt, Ctrl, Meta and a key someone prevented are left alone', async () => {
  const { items } = await setup(list(3));
  items()[0].focus();
  for (const k of ['Alt+ArrowDown', 'Control+ArrowDown', 'Meta+ArrowDown', 'Control+End']) {
    await keys(k);
    eq([focused(), lastPrevented], [0, false], k);
  }
  document.addEventListener('keydown', (e) => e.preventDefault(), { capture: true, once: true });
  await keys('ArrowDown');
  eq(focused(), 0, 'a keydown prevented before it reached root');
  await keys('ArrowDown');
  eq(focused(), 1, 'and the next one moves');
});

await test('roving: active mode ignores a key whose target is inside root, and Up from no item goes to the last', async () => {
  let current = null;
  const sets = [];
  const { root, items } = await setup(list(4, ' tabindex="0"', () => ' tabindex="-1"'), {
    mode: 'active', active: { get: () => current, set: (el) => { current = el; sets.push(idx(el)); } },
  });
  items()[1].focus();
  await keys('ArrowDown');
  eq([sets, lastPrevented], [[], false], 'a key typed on an item inside root is not roving\'s');
  root.focus();
  await keys('ArrowUp');
  eq([sets, idx(current)], [[3], 3], 'Up from no current item goes to the last');
});

await test('roving: Home and End land on enabled items, and the Page keys never wrap', async () => {
  const { items } = await setup(list(5, '', (i) => (i === 0 || i === 4 ? ' data-off' : '')), { wrap: true });
  items()[2].focus();
  await keys('Home'); eq(focused(), 1, 'Home skips a disabled first item');
  await keys('End'); eq(focused(), 3, 'End skips a disabled last item');
  await keys('PageDown'); eq([focused(), lastPrevented], [3, true], 'Page Down at the last stays, though wrap is on');
  await keys('Home', 'PageUp'); eq([focused(), lastPrevented], [1, true], 'Page Up at the first stays, though wrap is on');
  await keys('ArrowUp'); eq(focused(), 3, 'while an arrow does wrap');
});

await test('gridNav: Alt, Meta, Ctrl with an arrow and a prevented key are left alone', async () => {
  const root = await mount('<div role="grid"><div role="row"><div role="gridcell">a</div><div role="gridcell">b</div></div><div role="row"><div role="gridcell">c</div><div role="gridcell">d</div></div></div>');
  const rows = () => [...root.querySelectorAll('[role=row]')].map((row) => [...row.children]);
  gridNav(root, { rows });
  await settled();
  const at = () => document.activeElement.textContent;
  rows()[0][0].focus();
  for (const k of ['Alt+ArrowRight', 'Meta+ArrowRight', 'Control+ArrowRight', 'Control+ArrowDown']) {
    await keys(k);
    eq([at(), lastPrevented], ['a', false], k);
  }
  document.addEventListener('keydown', (e) => e.preventDefault(), { capture: true, once: true });
  await keys('ArrowRight');
  eq(at(), 'a', 'a keydown prevented before it reached root');
  await keys('ArrowRight');
  eq(at(), 'b', 'and the next one moves');
});

const stops = (els) => els.filter((el) => el.tabIndex === 0).map((el) => el.textContent.trim());
const drawnNow = (el) => el.checkVisibility({ visibilityProperty: true });

await test('roving: an item its page hides by a style or a class never leaves two tab stops, or none that is drawn', async () => {
  const root = await mount('<style>.gone { display: none }</style>' + list(4).replace('<div role="listbox"', '<div id="lb" role="listbox"'));
  const lb = root.nextElementSibling;
  const items = () => [...lb.querySelectorAll('[role=option]')];
  roving(lb, { items: () => items().filter(drawnNow) });
  await settled();
  eq(stops(items()), ['Item 0'], 'the first is the stop');
  items()[2].focus(); await soon();
  for (const how of ['style', 'class']) {
    const hide = (on) => { const el = items()[2]; if (how === 'style') el.style.display = on ? 'none' : ''; else el.classList.toggle('gone', on); };
    hide(true); await soon();
    eq(stops(items()), ['Item 0'], `${how}: the stop was on the item now hidden: the first drawn one takes it`);
    hide(false); await soon();
    eq(stops(items()), ['Item 2'], `${how}: shown again, the item last focused is the one stop`);
  }
});

await test('roving: an item the caller leaves out of items() while it is still drawn is reset to -1 and is no second stop when it returns', async () => {
  const root = await mount(list(4));
  const left = signal(/** @type {number | null} */ (null));
  const items = () => [...root.querySelectorAll('[role=option]')].filter((_, i) => i !== left.value);
  roving(root, { items });
  await settled();
  eq(tabs(root), [0, -1, -1, -1], 'the first is the stop');
  left.value = 0; await soon();
  eq(tabs(root), [-1, 0, -1, -1], 'left out: the stop moves, and the item it was is not left at 0');
  left.value = null; await soon();
  eq(tabs(root), [0, -1, -1, -1], 'back: one stop');
  items()[2].focus(); left.value = 2; await soon(); left.value = null; await soon();
  eq(tabs(root).filter((t) => t === 0).length, 1, 'a focused item left out and back: one stop');
});

await test('roving: its first tabindex write marks the item data-tabindex="roving"', async () => {
  const { root } = await setup(list(3));
  eq([...root.querySelectorAll('[role=option]')].map((el) => el.dataset.tabindex), ['roving', 'roving', 'roving'], 'marked, so press() leaves it alone and a grid knows it is the kit\'s');
});

await test('gridNav: one tab stop among the cells rows() lists, after a cell is left out while drawn, or hidden by a style or a class', async () => {
  const root = await mount('<style>.gone { display: none }</style><div role="grid">' + [0, 1, 2].map((r) => `<div role="row">${[0, 1, 2].map((c) => `<div role="gridcell" data-id="${r}${c}">${r}${c}</div>`).join('')}</div>`).join('') + '</div>');
  const g = root.nextElementSibling;
  const all = () => [...g.querySelectorAll('[role=gridcell]')];
  const skip = signal('');
  const rows = () => [...g.querySelectorAll('[role=row]')].map((row) => [...row.children].filter((c) => c.dataset.id !== skip.value && drawnNow(c)));
  gridNav(g, { rows });
  await settled();
  const ids = () => all().filter((c) => c.tabIndex === 0).map((c) => c.dataset.id);
  eq(ids(), ['00'], 'the first cell');
  skip.value = '00'; await soon();
  eq(ids(), ['01'], 'a cell left out by rows() while drawn: it is reset, and one other is the stop');
  skip.value = ''; await soon();
  eq(ids(), ['00'], 'and back: one');
  all()[4].focus(); await soon();
  eq(ids(), ['11'], 'focus moved the stop');
  g.children[1].classList.add('gone'); await soon();
  eq(ids(), ['00'], 'its row hidden by a class: the first drawn cell holds it');
  g.children[1].classList.remove('gone'); await soon();
  eq(ids(), ['11'], 'shown again: the cell last focused, and no second stop');
  g.children[1].style.display = 'none'; await soon();
  eq(ids(), ['00'], 'hidden by a style');
  g.children[1].style.display = ''; await soon();
  eq(ids(), ['11'], 'shown again');
  g.children[1].style.visibility = 'collapse'; await soon();
  eq(ids(), ['00'], 'visibility collapse is not drawn either');
});

await test('gridNav: Left and Right follow the direction of the cell\'s row, not of root', async () => {
  const root = await mount('<div role="grid"><div role="row" dir="rtl"><div role="gridcell">a</div><div role="gridcell">b</div><div role="gridcell">c</div></div><div role="row"><div role="gridcell">d</div><div role="gridcell">e</div></div></div>');
  const rows = () => [...root.querySelectorAll('[role=row]')].map((row) => [...row.children]);
  gridNav(root, { rows });
  await settled();
  rows()[0][1].focus();
  await keys('ArrowLeft'); eq(document.activeElement.textContent, 'c', 'in a row set to rtl, Left is forward');
  await keys('ArrowRight'); eq(document.activeElement.textContent, 'b', 'and Right back');
  rows()[1][0].focus();
  await keys('ArrowRight'); eq(document.activeElement.textContent, 'e', 'in a row that is not, Right is forward');
});

await test('roving: Left and Right follow the direction of the container, not of one item', async () => {
  // Item 1 has its own dir; its container lays it out left to right, so Right is forward from every item.
  const { root, items } = await setup(list(4, '', (i) => (i === 1 ? ' dir="rtl"' : '')), { orientation: 'horizontal' });
  items()[0].focus();
  const seen = [];
  for (let i = 0; i < 3; i++) { await keys('ArrowRight'); seen.push(focused()); }
  eq(seen, [1, 2, 3], 'Right from the first item three times: 1, 2, 3, not 1, 0, 1');
  await keys('ArrowLeft'); eq(focused(), 2, 'Left from the last: back one');
  items()[1].focus(); await keys('ArrowRight'); eq(focused(), 2, 'Right from the item that has the dir: forward');
  root.dir = 'rtl'; await soon();
  items()[1].focus(); await keys('ArrowRight'); eq(focused(), 0, 'the container set to rtl mirrors the keys, whatever the item says');
});

await test('gridNav: Left and Right follow the direction of the row, not of one cell; a dir on root mirrors', async () => {
  const markup = '<div role="grid"><div role="row">' + [0, 1, 2, 3].map((i) => `<div role="gridcell" data-x="${i}"${i === 1 ? ' dir="rtl"' : ''}>x${i}</div>`).join('') + '</div><div role="row"><div role="gridcell">y0</div><div role="gridcell">y1</div></div></div>';
  const root = await mount(markup);
  const rows = () => [...root.querySelectorAll('[role=row]')].map((row) => [...row.children]);
  gridNav(root, { rows });
  await settled();
  rows()[0][0].focus();
  const seen = [];
  for (let i = 0; i < 3; i++) { await keys('ArrowRight'); seen.push(document.activeElement.textContent); }
  eq(seen, ['x1', 'x2', 'x3'], 'Right from the first cell three times: x1, x2, x3');
  root.dir = 'rtl'; await soon();
  rows()[0][2].focus(); await keys('ArrowRight'); eq(document.activeElement.textContent, 'x1', 'dir="rtl" on the grid itself mirrors the keys');
});

await test('gridNav: a style or class change counts only on the parts named; roving keeps up', async () => {
  const root = await mount('<div role="grid"><div role="row" class="r"><div role="gridcell"><span>a</span></div><div role="gridcell">b</div></div><div role="row" class="r"><div role="gridcell">c</div><div role="gridcell">d</div></div></div>');
  let reads = 0;
  const rows = () => { reads++; return [...root.querySelectorAll('[role=row]')].map((row) => [...row.children]); };
  gridNav(root, { rows, parts: (el) => el.getAttribute('role') === 'row' || el.getAttribute('role') === 'gridcell' || el === root });
  await settled(); await soon();
  let before = reads;
  root.querySelector('span').style.color = 'red'; root.querySelector('span').className = 'x'; await settled(); await soon();
  eq(reads - before, 0, 'a style and a class on a span inside a cell: no re-read');
  before = reads;
  root.querySelectorAll('.r')[1].style.display = 'none'; await settled(); await soon();
  eq(reads > before, true, 'a style on a row: re-read');
  before = reads;
  root.querySelectorAll('.r')[1].className = 'r again'; await settled(); await soon();
  eq(reads > before, true, 'a class on a row: re-read');
});

await test('roving: a roving root inside an item of another settles, and each keeps one tab stop', async () => {
  const root = await mount('<div role="toolbar"><div role="option" data-i="0">A</div><div role="option" data-i="1">B<div role="group" id="in"><span role="radio" data-i="9">x</span><span role="radio" data-i="8">y</span></div></div><div role="option" data-i="2">C</div></div>');
  const inner = root.querySelector('#in');
  let count = 0;
  const mo = new MutationObserver((r) => { count += r.length; });
  mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['tabindex'] });
  roving(root, { items: () => [...root.children], orientation: 'horizontal' });
  roving(inner, { items: () => [...inner.children], orientation: 'horizontal' });
  await settled(); await soon(); await soon();
  const first = count; await soon(); await soon();
  eq([count - first, [...root.children].map((e) => e.tabIndex), [...inner.children].map((e) => e.tabIndex)], [0, [0, -1, -1], [0, -1]], 'no tabindex written after the first settle; one stop in each');
  mo.disconnect();
});

// L-025: roving tests whether an item can take focus when it assigns the stop.
await test('roving: an item hidden, display: none, visibility: hidden or inside [inert] is not the tab stop; with none drawn the first enabled keeps it', async () => {
  for (const [how, attrs] of [['hidden', ' hidden'], ['display: none', ' style="display:none"'], ['visibility: hidden', ' style="visibility:hidden"'], ['inert', ' inert']]) {
    const root = await mount(`<div>${list(3, '', (i) => (i === 0 ? attrs : ''))}</div>`);
    const lb = root.firstElementChild, items = () => [...lb.querySelectorAll('[role=option]')];
    const off = roving(lb, { items });
    await settled();
    eq(stops(items()), ['Item 1'], `${how} on the first item: the next one is the stop`);
    off();
  }
  const root = await mount(`<div>${list(3)}<span inert id="l025-in">${list(2).replace(/Item/g, 'Inert')}</span></div>`);
  const [lb, inner] = root.querySelectorAll('[role=listbox]');
  const items = () => [...lb.querySelectorAll('[role=option]')];
  const off = roving(lb, { items });
  await settled();
  eq(stops(items()), ['Item 0'], 'the first');
  items()[0].setAttribute('inert', '');
  await soon();
  eq(stops(items()), ['Item 1'], 'inert set later, by an attribute: the stop moves on');
  items()[0].removeAttribute('inert');
  const off2 = roving(inner, { items: () => [...inner.querySelectorAll('[role=option]')] });
  await soon();
  eq([stops(items()), stops([...inner.querySelectorAll('[role=option]')])], [['Item 0'], ['Inert 0']], 'inert removed: the first again; inside an inert ancestor with every item there, the first keeps the stop');
  lb.style.display = 'none';
  await soon();
  eq(stops(items()), ['Item 0'], 'none drawn (a closed popup): the first enabled keeps the stop, as before');
  off(); off2();
});

// L-027: a composite inside a closed dialog or details, its first item display: none. Closed, nothing can take focus, so the first
// enabled item holds the stop; opening changes nothing under root, so only the root's own resize (it gains a box) re-chooses the stop.
await test('roving: a composite in a closed dialog or details whose first item is display: none gives the stop to the first drawn item once opened, and Tab reaches it', async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  for (const how of ['dialog', 'details']) {
    const body = `<button id="pre">pre</button>${list(3, '', (i) => (i === 0 ? ' style="display:none"' : ''))}<button id="post">post</button>`;
    const root = await mount(how === 'dialog' ? `<div><dialog>${body}</dialog></div>` : `<div><details><summary>more</summary>${body}</details></div>`);
    const box = root.firstElementChild, lb = root.querySelector('[role=listbox]'), items = () => [...lb.querySelectorAll('[role=option]')];
    const off = roving(lb, { items });
    await settled(); await frame(); await frame();
    eq(stops(items()), ['Item 0'], `${how} closed: nothing drawn, the first enabled keeps the stop`);
    if (how === 'dialog') box.show(); else box.open = true;
    await frame(); await frame(); await settled();
    eq(stops(items()), ['Item 1'], `${how} opened: the first drawn item is the stop`);
    root.querySelector('#pre').focus();
    await drive([{ press: 'Tab' }]);
    eq(document.activeElement?.textContent, 'Item 1', `${how} opened: Tab from the button before lands on the group's stop`);
    off();
  }
});

// L-028: the root's ResizeObserver is free unless the stop it holds cannot take focus and root is drawn. Counting the calls of items()
// (the effect reads it once a run) shows each guard: a plain resize of a drawn composite whose stop can take focus re-walks nothing,
// nor does root losing its box; root gaining one while the stop it holds cannot take focus does.
await test('roving: a resize of a drawn root whose stop can take focus, or root losing its box, re-walks no item; root gaining one with an undrawn stop does', async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const still = async () => { await settled(); await frame(); await frame(); await settled(); };
  const w = await mount(`<div style="width:300px"><div>${list(3, '', (i) => (i === 0 ? ' style="display:none"' : ''))}</div></div>`);
  const box = w.firstElementChild, lb = w.querySelector('[role=listbox]');
  let walks = 0;
  const items = () => { walks++; return [...lb.querySelectorAll('[role=option]')]; };
  const off = roving(lb, { items });
  await still();
  eq(stops(items()), ['Item 1'], 'drawn: the first item is display: none, so the next holds the stop');
  walks = 0;
  w.style.width = '200px';
  await still();
  eq([lb.getBoundingClientRect().width, walks], [200, 0], 'root resized, its stop can take focus: no item walked');
  box.hidden = true;
  await still();
  eq([lb.checkVisibility(), walks], [false, 0], 'root lost its box: no item walked');
  // A mutation under root re-runs the effect while nothing is drawn: the first enabled item, undrawn, takes the stop.
  lb.setAttribute('class', 'x');
  await still();
  eq(stops([...lb.querySelectorAll('[role=option]')]), ['Item 0'], 'undrawn, a re-run gives the stop to the first enabled item');
  walks = 0;
  box.hidden = false;
  await still();
  eq([walks > 0, stops([...lb.querySelectorAll('[role=option]')])], [true, ['Item 1']], 'root gained its box with a stop that cannot take focus: walked, and the stop moved to the first drawn item');
  off();
});
