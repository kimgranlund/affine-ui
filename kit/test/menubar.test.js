// Tests of ui-menubar (kit/components/menubar): a sibling of the F2 pilot in docs/loops/parity/plan.md. The keymap rows of its manifest are run by
// the conformance lines; these add the geometry, the guards (a disabled, a hidden and a removed bar item, three bar items so a wrong direction lands
// elsewhere), submenus inside a bar menu, the pointer, a replaced menu and right to left. Every length is a probe of its token.
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/menubar/menubar.define.js';
import { eq, test, mount, drive, mid, press, task, mirrored } from './harness.js';

const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const r = (el) => el.getBoundingClientRect();
const frames = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); };
const shown = (m) => m.matches(':popover-open');
const openOnes = (w) => [...w.querySelectorAll('ui-menu')].filter(shown).map((m) => m.id);

const bar = (f = 14, { edit = '', dir = '' } = {}) => `<div class="scope" id="w" style="font-size:${f}px;padding:40px"${dir}><span id="before" tabindex="0">Before</span>
  <ui-menubar id="b" aria-label="App">
    <ui-menu-item id="file">File</ui-menu-item><ui-menu id="mf" for="file"><ui-menu-item id="new">New</ui-menu-item><ui-menu-item id="exp">Export<ui-menu id="mx"><ui-menu-item id="pdf">PDF</ui-menu-item><ui-menu-item id="png">PNG</ui-menu-item></ui-menu></ui-menu-item><ui-menu-item id="quit">Quit</ui-menu-item></ui-menu>
    <ui-menu-item id="edit"${edit}>Edit</ui-menu-item><ui-menu id="me" for="edit"><ui-menu-item id="cut">Cut</ui-menu-item><ui-menu-item id="copy">Copy</ui-menu-item></ui-menu>
    <ui-menu-item id="view">View</ui-menu-item><ui-menu id="mv" for="view"><ui-menu-item id="zoom">Zoom</ui-menu-item><ui-menu-item id="grid">Grid</ui-menu-item></ui-menu>
  </ui-menubar><span id="after" tabindex="0">After</span></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-menubar: geometry at 10, 14 and 22px (${f}px): bar items one control tall and touching in one row, the bar as tall as one; each menu one margin under its bar item at its start edge`, async () => {
    const w = await mount(bar(f));
    const ch = token(w, '--control-height');
    near(r($('b')).height, ch, 'the bar is one control tall');
    for (const id of ['file', 'edit', 'view']) { near(r($(id)).height, ch, `${id} is one control tall`); near(r($(id)).top, r($('b')).top, `${id} in the one row`); }
    near(r($('edit')).left, r($('file')).right, 'bar items touch: no gap');
    near(r($('view')).left, r($('edit')).right, 'and the next');
    near(textLeft($('file')) - r($('file')).left, 2 * token(w, '--control-margin'), 'a bar item\'s text is two margins in, where a text control\'s is: the bar sets the item\'s empty end to 2M (D112)');
    $('edit').focus();
    await press('ArrowDown');
    await settle(w);
    await frames();
    near(r($('me')).top, r($('edit')).bottom + token(w, '--control-margin'), 'the menu one margin under its bar item');
    near(r($('me')).left, r($('edit')).left, 'at its start edge');
    await press('Escape');
    await settle(w);
  });
}
function textLeft(el) { const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) if (n.nodeValue.trim()) { const g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().left; } return null; }

await test('ui-menubar: roles and wiring, one tab stop: before any key the first bar item is the stop; the arrows move it and it stays where focus left', async () => {
  const w = await mount(bar());
  eq([$('b').internals.role, $('file').internals.role, $('file').getAttribute('aria-haspopup'), $('file').getAttribute('aria-controls'), $('file').getAttribute('aria-expanded'), $('mf').getAttribute('aria-labelledby')],
    ['menubar', 'menuitem', 'menu', 'mf', 'false', 'file'], 'the bar, a bar item and its menu');
  eq(['file', 'edit', 'view'].map((id) => $(id).tabIndex), [0, -1, -1], 'one stop: the first');
  $('before').focus();
  await press('Tab');
  await press('ArrowRight');
  await settle(w);
  eq([document.activeElement.id, ['file', 'edit', 'view'].map((id) => $(id).tabIndex)], ['edit', [-1, 0, -1]], 'Right: on Edit, which is the stop');
  await press('Tab');
  await settle(w);
  eq(document.activeElement.id, 'after', 'Tab leaves the bar');
  await press('Shift+Tab');
  await settle(w);
  eq(document.activeElement.id, 'edit', 'Shift+Tab comes back to Edit');
  $('b').hidden = true;
  eq(getComputedStyle($('b')).display, 'none', 'a hidden bar is not drawn');
});

await test('ui-menubar: Right and Left between open menus, three bar items so a wrong direction lands elsewhere; wrapping both ways', async () => {
  const w = await mount(bar());
  $('file').focus();
  await press('Enter');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'new'], 'Enter opens File on New');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id, $('file').getAttribute('aria-expanded'), $('edit').getAttribute('aria-expanded')], [['me'], 'cut', 'false', 'true'], 'Right: Edit open on Cut, File shut');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'Right: View');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'new'], 'Right from the last wraps to File');
  await press('ArrowLeft');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'Left from the first wraps to View');
  await press('ArrowLeft');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'Left: Edit');
  await press('Escape');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [[], 'edit'], 'Escape: shut, on Edit');
});

await test('ui-menubar: a disabled bar item is skipped by the arrows on the bar and between open menus, and opens nothing', async () => {
  const w = await mount(bar(14, { edit: ' disabled' }));
  $('file').focus();
  await press('ArrowRight');
  await settle(w);
  eq(document.activeElement.id, 'view', 'Right on the bar skips Edit');
  await press('ArrowLeft');
  await settle(w);
  eq(document.activeElement.id, 'file', 'Left skips it back');
  await press('Enter');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'Right in File\'s menu skips Edit');
  await press('ArrowLeft');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'new'], 'Left skips it too');
  $('edit').click();
  await settle(w);
  eq(shown($('me')), false, 'a click on the disabled bar item opens nothing');
});

await test('ui-menubar: in a submenu Left closes the submenu only and Right on its item opens it; Right on a submenu\'s plain item moves to the next bar menu', async () => {
  const w = await mount(bar());
  $('file').focus();
  await press('Enter');
  await press('ArrowDown');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf', 'mx'], 'pdf'], 'Right on Export opens the submenu, not the next bar menu');
  await press('ArrowLeft');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'exp'], 'Left in the submenu closes it only');
  await press('ArrowRight');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'Right on PDF: the chain shut, Edit open');
});

await test('ui-menubar: Space and Enter click a bar item once, held or not; a bar item with no menu only takes focus when moved to from an open menu', async () => {
  const w = await mount(`<div class="scope" id="w" style="font-size:14px"><ui-menubar id="b" aria-label="App"><ui-menu-item id="file">File</ui-menu-item><ui-menu id="mf" for="file"><ui-menu-item id="new">New</ui-menu-item></ui-menu><ui-menu-item id="help">Help</ui-menu-item><ui-menu-item id="view">View</ui-menu-item><ui-menu id="mv" for="view"><ui-menu-item id="zoom">Zoom</ui-menu-item></ui-menu></ui-menubar></div>`);
  let clicks = 0;
  $('help').addEventListener('click', () => clicks++);
  $('help').focus();
  await press('Enter');
  await drive([{ keydown: 'Space' }, { keydown: 'Space' }, { keyup: 'Space' }]);
  await settle(w);
  eq([clicks, openOnes(w)], [2, []], 'Enter and a held Space: two clicks');
  $('file').focus();
  await press('Enter');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [[], 'help'], 'Right from File\'s menu: on Help, nothing open');
});

await test('ui-menubar: a hidden bar item is never focused, typed to or moved to; the focused bar item removed, focus goes to the one at its place', async () => {
  const w = await mount(bar());
  $('edit').hidden = true;
  await settle(w);
  eq(getComputedStyle($('edit')).display, 'none', 'a hidden bar item is not drawn');
  $('file').focus();
  await press('ArrowRight');
  await settle(w);
  eq(document.activeElement.id, 'view', 'Right skips the hidden Edit');
  await press('Home');
  await press('e');
  await settle(w);
  eq(document.activeElement.id, 'file', 'a typed e matches no drawn bar item');
  await press('Enter');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'between open menus too');
  await press('Escape');
  $('edit').hidden = false;
  await settle(w);
  $('edit').focus();
  $('edit').remove();
  await settle(w);
  eq(document.activeElement.id, 'view', 'Edit removed while focused: on View, at its place');
  $('view').remove();
  await settle(w);
  eq(document.activeElement.id, 'file', 'the last removed: on the one before');
});

await test('ui-menubar: a bar item\'s menu replaced by a script is the one Right opens, after the old one was opened once', async () => {
  const w = await mount(bar());
  $('edit').focus();
  await press('Enter');
  await press('ArrowRight');
  await settle(w);
  eq(openOnes(w), ['mv'], 'the old View menu opens first');
  await press('Escape');
  await settle(w);
  const fresh = document.createElement('ui-menu');
  fresh.id = 'mv2';
  fresh.setAttribute('for', 'view');
  fresh.innerHTML = '<ui-menu-item id="fit">Fit</ui-menu-item>';
  $('mv').replaceWith(fresh);
  await settle(w);
  $('edit').focus();
  await press('Enter');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv2'], 'fit'], 'the new menu opens');
});

await test('ui-menubar: a bar item replaced by a script under the same id is its menu\'s trigger: Down opens the menu under it, and Escape after Right comes back to it', async () => {
  const w = await mount(bar());
  const fresh = document.createElement('ui-menu-item');
  fresh.id = 'edit';
  fresh.textContent = 'Edit again';
  $('edit').replaceWith(fresh);
  await settle(w);
  eq([fresh.getAttribute('aria-haspopup'), fresh.getAttribute('aria-expanded'), $('me').getAttribute('aria-labelledby')], ['menu', 'false', 'edit'], 'wired to the new item');
  fresh.focus();
  await press('ArrowDown');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'Down on the new item opens Edit\'s menu');
  near(r($('me')).left, r(fresh).left, 'under the new item');
  await press('Escape');
  await settle(w);
  eq(document.activeElement, fresh, 'Escape: on the new item');
  $('file').focus();
  await press('Enter');
  await press('ArrowRight');
  await press('Escape');
  await settle(w);
  eq([openOnes(w), document.activeElement], [[], fresh], 'Right from File\'s menu then Escape: on the new item');
});

await test('ui-menubar: the pointer: a click opens a bar item\'s menu, a click on another bar item opens that one instead', async () => {
  const w = await mount(bar());
  await drive([{ click: mid($('file')) }]);
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'new'], 'a click opens File');
  await drive([{ click: mid($('view')) }]);
  await settle(w);
  await frames();
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'a click on View: File shut, View open');
  await drive([{ click: [5, 5] }]);
  await settle(w);
});

await test('ui-menubar: under dir=rtl Left is next, on the bar and between open menus', async () => {
  const w = await mount(bar(14, { dir: ' dir="rtl"' }));
  $('file').focus();
  await press('ArrowLeft');
  await settle(w);
  eq(document.activeElement.id, 'edit', 'Left on the bar: Edit');
  await press('Enter');
  await press('ArrowLeft');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'Left in Edit\'s menu: View');
  await press('Escape');
  await settle(w);
});

// L-044: the bar's menus mirror under rtl, and a submenu in one opens to the left, so Left opens it and Right closes it, before the bar's own move.
await test('ui-menubar: under dir=rtl a bar menu is the mirror of ltr\'s (from its bar item\'s right edge, flush at the viewport\'s left, flipped near the bottom); Left on an item with a submenu opens it to the left, Right closes it, and Right again goes to the previous bar menu', async () => {
  await mirrored('a bar menu', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-menubar aria-label="App" style="position:fixed;${at}"><ui-menu-item id="file">File</ui-menu-item><ui-menu id="mf" for="file"><ui-menu-item>New document</ui-menu-item><ui-menu-item>Open</ui-menu-item></ui-menu></ui-menubar></div>`,
    async () => { $('mf').open = true; return $('mf'); });
  const w = await mount(bar(14, { dir: ' dir="rtl"' }));
  $('file').focus();
  await press('ArrowDown', 'ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'exp', 'on Export, which holds a submenu');
  await press('ArrowLeft');
  await settle(w);
  await frames();
  eq([openOnes(w), document.activeElement.id], [['mf', 'mx'], 'pdf'], 'Left opens the submenu, not the next bar menu');
  near(r($('mx')).right, r($('mf')).left, 'the submenu to the left of its menu, against its border');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mf'], 'exp'], 'Right closes the submenu, back on its item');
  await press('ArrowRight');
  await settle(w);
  eq([openOnes(w), document.activeElement.id], [['mv'], 'zoom'], 'Right again: the previous bar menu, View (wrapping)');
  await press('Escape');
  await settle(w);
});

await test('ui-menubar: the mouse over another bar item switches the open menu, from a submenu too; with none open, over a disabled one or one with no menu it does nothing', async () => {
  const w = await mount(bar());
  const over = async (id) => { await drive([{ move: mid($(id)) }]); await settle(w); await frames(); };
  await over('file'); await over('edit');
  eq(openOnes(w), [], 'none open: a move opens nothing');
  await drive([{ click: mid($('file')) }]); await settle(w); await frames();
  eq(openOnes(w), ['mf'], 'File open');
  await over('edit');
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'over Edit: File shut, Edit open on its first item');
  await over('copy');
  eq([openOnes(w), document.activeElement.id], [['me'], 'copy'], 'into its menu: it stays');
  await over('file');
  eq([openOnes(w), document.activeElement.id], [['mf'], 'new'], 'and back');
  await over('edit');
  await drive([{ click: mid($('edit')) }]); await settle(w); await frames();
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'a click there keeps it open');
  await drive([{ click: mid($('edit')) }]); await settle(w); await frames();
  eq(openOnes(w), [], 'and the next closes it');
  await drive([{ click: mid($('file')) }]); await settle(w); await frames();
  await drive([{ press: 'ArrowDown' }, { press: 'ArrowRight' }]); await settle(w); await frames();
  eq(openOnes(w), ['mf', 'mx'], 'a submenu open');
  $('edit').disabled = true; await settle(w);
  await over('edit');
  eq(openOnes(w), ['mf', 'mx'], 'over a disabled one: no switch');
  $('mv').remove();
  await over('view');
  eq(openOnes(w), ['mf', 'mx'], 'over one with no menu: no switch');
  $('edit').disabled = false; await settle(w);
  await over('edit');
  eq([openOnes(w), document.activeElement.id], [['me'], 'cut'], 'the whole chain shuts');
  await drive([{ press: 'Escape' }]); await settle(w);
  eq([openOnes(w), document.activeElement.id], [[], 'edit'], 'Escape comes back to the bar item under the mouse');
});
