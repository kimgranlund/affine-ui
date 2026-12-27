// Tests of ui-menu (kit/components/menu): the F2 pilot of docs/loops/parity/plan.md. The keymap rows of its manifest are run by the
// conformance lines; these add the pointer, the placement, the submenu, openAt, a modal dialog and the guards. Every length is a probe of its token.
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import { openDialog } from '../core/dialog.js';
import { eq, test, mount, drive, mid, press, task, until, wait, mirrored, near, token, frames } from './harness.js';

const nest = (R, inset) => (inset === 0 ? 0 : Math.min(R, Math.max(R / 2, R - inset, inset))); // D167: the corner a contained element takes in a container of radius R, inset in
const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); };
const shown = (m) => m.matches(':popover-open');

const menu = (f = 14, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;padding:40px">
  <ui-button id="t">Edit</ui-button><ui-menu id="m" for="t"${extra}><ui-menu-item id="cut" value="cut">Cut</ui-menu-item><ui-menu-item id="copy" value="copy">Copy</ui-menu-item><hr>
  <ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item id="mail" value="mail">Mail</ui-menu-item><ui-menu-item id="chat" value="chat">Chat</ui-menu-item><ui-menu-item id="post" value="post">Post</ui-menu-item></ui-menu></ui-menu-item>
  </ui-menu><span id="after" tabindex="0">After</span></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-menu: geometry at 10, 14 and 22px (${f}px): one margin under its trigger at its start edge, an inset of padding in a border, the control's corner, rows one control tall; a submenu against the parent's border, its first row level with its item`, async () => {
    const w = await mount(menu(f));
    const t = $('t'), m = $('m'), s = $('s');
    eq(shown(m), false, 'closed first');
    m.open = true;
    await settle(w);
    await frames();
    const st = getComputedStyle(m);
    near(r(m).top, r(t).bottom + token(w, '--control-margin'), 'top: the trigger\'s bottom and a margin');
    near(r(m).left, r(t).left, 'left: the trigger\'s');
    near(parseFloat(st.paddingTop), token(w, '--control-inset'), 'padding');
    near(parseFloat(st.borderTopWidth), token(w, '--control-border'), 'border');
    near(parseFloat(st.borderTopLeftRadius), token(w, '--radius-control'), 'radius');
    near(r($('cut')).height, token(w, '--control-height'), 'a row is one control tall');
    near(parseFloat(getComputedStyle($('cut')).borderTopLeftRadius), nest(token(w, '--radius-control'), token(w, '--control-inset') + token(w, '--control-border')), 'a row\'s corner nests in the list\'s by its padding and border (D167)');
    near(r($('cut')).top, r(m).top + token(w, '--control-border') + token(w, '--control-inset'), 'the first row sits inside the border and the padding');
    $('send').click();
    await settle(w);
    await frames();
    eq(shown(s), true, 'the submenu is open');
    near(r(s).left, r(m).right, 'the submenu\'s border starts at the outside of the parent\'s');
    near(r($('mail')).top, r($('send')).top, 'its first row is level with its item');
    m.open = false;
    await settle(w);
  });
}

await test('ui-menu: a page that sets the menu\'s radius sets its rows\' corner with it (D167: the radius less the padding and the border, at least half the radius and the inset), and a menu with no room for one never gives its rows more than its own corner', async () => {
  const w = await mount(menu(14, ' style="--menu-radius: 20px"'));
  const m = $('m');
  m.open = true;
  await settle(w);
  await frames();
  near(parseFloat(getComputedStyle($('cut')).borderTopLeftRadius), nest(20, token(w, '--control-inset') + token(w, '--control-border')), 'rows follow the list');
  m.style.setProperty('--menu-radius', '2px');
  await frames();
  near(parseFloat(getComputedStyle($('cut')).borderTopLeftRadius), 2, 'never over the menu\'s own corner (it was 0 before D167)');
  m.open = false;
  await settle(w);
});

await test('ui-menu: the trigger and the menu before and after opening: aria-haspopup, aria-controls, aria-expanded, aria-labelledby, popover auto', async () => {
  const w = await mount(menu());
  const t = $('t'), m = $('m');
  eq([m.internals.role, m.getAttribute('popover'), t.getAttribute('aria-haspopup'), t.getAttribute('aria-controls'), t.getAttribute('aria-expanded'), m.getAttribute('aria-labelledby'), getComputedStyle(m).display, m.open, m.matches(':state(open)')],
    ['menu', 'auto', 'menu', 'm', 'false', 't', 'none', false, false], 'closed');
  eq([$('send').getAttribute('aria-haspopup'), $('send').getAttribute('aria-expanded'), $('s').getAttribute('aria-labelledby'), $('send').internals.ariaLabel], ['menu', 'false', 'send', 'Send to'], 'the submenu\'s item: its popup, its state, and its name without the submenu\'s text');
  t.focus();
  await press('Enter');
  await settle(w);
  eq([t.getAttribute('aria-expanded'), m.open, m.matches(':state(open)'), shown(m), document.activeElement.id, $('cut').matches(':state(active)')], ['true', true, true, true, 'cut', true], 'open: on the first item, active');
});

await test('ui-menu: the pointer: a click on the trigger opens it, a second click closes it (not reopened after the light dismiss), a click on an item closes it with focus on the trigger, hover focuses an item', async () => {
  const w = await mount(menu());
  const t = $('t'), m = $('m');
  await drive([{ click: mid(t) }]);
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'cut'], 'opened by a click, on the first item');
  await drive([{ move: mid($('copy')) }]);
  await settle(w);
  eq([document.activeElement.id, $('copy').matches(':state(active)'), $('cut').matches(':state(active)')], ['copy', true, false], 'hover moves focus');
  await drive([{ click: mid(t) }]);
  await settle(w);
  await frames();
  eq([shown(m), m.open, t.getAttribute('aria-expanded')], [false, false, 'false'], 'a second click on the trigger closes it');
  await drive([{ click: mid(t) }]);
  await settle(w);
  const heard = [];
  $('copy').addEventListener('click', () => heard.push(shown(m)));
  await drive([{ click: mid($('copy')) }]);
  await settle(w);
  eq([heard, shown(m), document.activeElement.id], [[true], false, 't'], 'an item\'s click is heard while open, then the menu closes and focus is on the trigger');
  await drive([{ click: mid(t) }]);
  await settle(w);
  await drive([{ click: [5, 5] }]);
  await settle(w);
  await frames();
  eq(shown(m), false, 'a press outside closes it');
});

await test('ui-menu: a submenu by the pointer and by keys: a click on its item opens it, a click on a submenu item closes the whole chain; Right opens it, Left closes it back to its item, Escape too', async () => {
  const w = await mount(menu());
  const t = $('t'), m = $('m'), s = $('s');
  await drive([{ click: mid(t) }]);
  await settle(w);
  await drive([{ click: mid($('send')) }]);
  await settle(w);
  eq([shown(s), document.activeElement.id, $('send').getAttribute('aria-expanded'), $('send').matches(':state(expanded)')], [true, 'mail', 'true', true], 'a click on the item opens the submenu on its first item');
  await drive([{ click: mid($('post')) }]);
  await settle(w);
  await frames();
  eq([shown(s), shown(m), document.activeElement.id], [false, false, 't'], 'a click on a submenu item closes both, focus on the trigger');
  t.focus();
  await press('ArrowUp');
  await settle(w);
  eq(document.activeElement.id, 'send', 'Up opens on the last item');
  await press('ArrowRight');
  await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'Right opens it');
  await press('ArrowDown');
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'post', 'the submenu\'s own items move: three of them, so a wrong path lands elsewhere');
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'mail', 'and wrap within the submenu, not into the parent');
  await press('ArrowLeft');
  await settle(w);
  eq([shown(s), shown(m), document.activeElement.id], [false, true, 'send'], 'Left closes the submenu only');
  await press('ArrowRight');
  await press('Escape');
  await settle(w);
  eq([shown(s), shown(m), document.activeElement.id], [false, true, 'send'], 'Escape in the submenu closes it only');
  await press('Escape');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 't'], 'Escape again closes the menu, focus on the trigger');
});

await test('ui-menu: Escape is the menu\'s only as it bubbles: a listener inside that prevents it keeps the menu open', async () => {
  const w = await mount(menu());
  const m = $('m');
  $('copy').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });
  m.open = true;
  await settle(w);
  await press('Escape');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 't'], 'not prevented on the first item: it closes');
  m.open = true;
  await settle(w);
  await press('ArrowDown');
  await press('Escape');
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'copy'], 'prevented inside: it stays open');
});

await test('ui-menu: Tab closes the chain and moves on from the trigger; Shift+Tab goes back from it', async () => {
  const w = await mount(`<div><span id="before" tabindex="0">Before</span>${menu()}</div>`);
  const m = $('m'), s = $('s');
  m.open = true;
  await settle(w);
  await press('ArrowUp');
  await press('ArrowRight');
  await settle(w);
  eq(shown(s), true, 'the submenu is open first');
  await press('Tab');
  await settle(w);
  await frames();
  eq([shown(m), shown(s), document.activeElement.id], [false, false, 'after'], 'Tab: both closed, focus after the trigger');
  m.open = true;
  await settle(w);
  await press('Shift+Tab');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 'before'], 'Shift+Tab: closed, focus before the trigger');
});

await test('ui-menu: inside an open modal dialog it opens, Escape closes the menu and the dialog stays open; the next Escape closes the dialog', async () => {
  const w = await mount(`<div><dialog id="d" class="scope"><ui-button id="t">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item id="cut">Cut</ui-menu-item><ui-menu-item id="copy">Copy</ui-menu-item><ui-menu-item id="paste">Paste</ui-menu-item></ui-menu></dialog></div>`);
  const d = $('d'), m = $('m');
  const done = openDialog(d);
  await settle(w);
  $('t').focus();
  await press('ArrowDown');
  await settle(w);
  eq([shown(m), document.activeElement.id, d.matches(':modal')], [true, 'cut', true], 'open on the first item, in the modal dialog');
  await drive([{ click: mid($('paste')) }]);
  await settle(w);
  eq([shown(m), d.open, document.activeElement.id], [false, true, 't'], 'an item is pressable: the menu is not inert');
  $('t').focus();
  await press('ArrowDown');
  await settle(w);
  await press('Escape');
  await settle(w);
  eq([shown(m), d.open, d.matches(':modal'), document.activeElement.id], [false, true, true, 't'], 'Escape: the menu closes, the dialog stays');
  await press('Escape');
  await until(() => !d.open, 1000);
  eq(d.open, false, 'the next Escape closes the dialog');
  await done;
});

// L-012: a submenu with less room below its item than its height slides up to end at the viewport's bottom, every row on screen,
// as it did on position-area before L-006; at the right edge it moves to the start side as well. Mid-page it stays level with its item.
await test('ui-menu: a submenu near the viewport\'s bottom slides up to end at its bottom, also flipped to the start side at the right edge; mid-page its first row is level with its item', async () => {
  const six = '<ui-menu id="s"><ui-menu-item id="mail">Mail</ui-menu-item><ui-menu-item>Post</ui-menu-item><ui-menu-item>Fax</ui-menu-item><ui-menu-item>Pigeon</ui-menu-item><ui-menu-item>Courier</ui-menu-item><ui-menu-item id="last">Telegram</ui-menu-item></ui-menu>';
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  const at = async (left, top) => {
    const w = await mount(`<div class="scope" id="w" style="font-size:14px"><ui-button id="t" style="position:fixed;left:${left}px;top:${top}px">Open</ui-button><ui-menu id="m" for="t"><ui-menu-item id="cut">Cut</ui-menu-item><ui-menu-item id="send">Send to${six}</ui-menu-item></ui-menu></div>`);
    $('m').open = true;
    await settle(w);
    await frames();
    $('send').click();
    await settle(w);
    await frames();
    const s = $('s'), m = $('m');
    const out = { open: shown(s), side: r(s).left >= r(m).right - 0.02 ? 'end' : r(s).right <= r(m).left + 0.02 ? 'start' : 'over', bottom: r(s).bottom, level: r($('mail')).top - r($('send')).top, lastShown: r($('last')).bottom <= vh + 0.02 && r(s).right <= vw + 0.02 };
    m.open = false;
    await settle(w);
    return out;
  };
  const mid = await at(100, 100);
  eq([mid.open, mid.side, mid.lastShown], [true, 'end', true], 'mid-page: open on the end side, every row on screen');
  near(mid.level, 0, 'mid-page: its first row level with its item');
  const low = await at(100, vh - 180);
  eq([low.open, low.side, low.lastShown], [true, 'end', true], 'near the bottom: open on the end side, every row on screen');
  near(low.bottom, vh, 'near the bottom: it ends at the viewport\'s bottom');
  const corner = await at(vw - 100, vh - 180);
  eq([corner.open, corner.side, corner.lastShown], [true, 'start', true], 'at the bottom right corner: moved to the start side, every row on screen');
  near(corner.bottom, vh, 'at the bottom right corner: it ends at the viewport\'s bottom');
  // L-014: mid-page at the right edge it flips to the start side and stays level with its item: flip-inline alone, not the slide.
  const right = await at(vw - 100, 100);
  eq([right.open, right.side, right.lastShown], [true, 'start', true], 'mid-page at the right edge: moved to the start side, every row on screen');
  near(right.level, 0, 'mid-page at the right edge: its first row level with its item, not slid to the bottom');
});

// The gap "a submenu flipped to the end side keeps its chevron pointing to the start": the chevron points where its open submenu is drawn, read from the screen (the glyph's
// own box against its svg's: the caret's ink lies on the side it points to), at its default side and flipped by the room, in both directions; closed it points to the default side again.
const chevronPoints = (item) => { const svg = item.querySelector(':scope > [data-part="chevron"] > svg'), a = r(svg), b = r(svg.querySelector('path')), d = (b.left + b.right) / 2 - (a.left + a.right) / 2; return d > 0.1 ? 'right' : d < -0.1 ? 'left' : 'none'; };
const subSide = (s, item) => (r(s).left >= r(item).right - 0.5 ? 'right' : r(s).right <= r(item).left + 0.5 ? 'left' : 'over');
for (const dir of ['ltr', 'rtl']) await test(`ui-menu: ${dir}: a submenu's chevron points to the side its submenu is drawn on, at its own side and flipped by the room, and again after a resize while open`, async () => {
  const end = dir === 'ltr' ? 'right' : 'left', start = dir === 'ltr' ? 'left' : 'right';
  const make = (at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item>Cut the selection</ui-menu-item><ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item>Mail</ui-menu-item><ui-menu-item>Chat</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`;
  const places = [[`top:200px;${start}:300px;`, end, 'mid-page'], [`top:200px;${end}:4px;`, start, 'at the end edge'], [`bottom:12px;${end}:6px;`, start, 'at the bottom corner of the end edge']];
  for (const [at, want, where] of places) {
    const w = await mount(make(at));
    $('m').open = true; await settle(w);
    eq(chevronPoints($('send')), end, `${where}: closed, the chevron points to the ${end}, the submenu's own side`);
    $('s').open = true; await settle(w); await frames();
    eq([subSide($('s'), $('send')), chevronPoints($('send'))], [want, want], `${where}: the submenu is drawn on the ${want} and its chevron points there`);
    $('s').open = false; await settle(w); await frames();
    eq(chevronPoints($('send')), end, `${where}: closed again, it points to the ${end}`);
    $('m').open = false; await settle(w);
  }
  // Open mid-page, then the trigger moves to the end edge and the window says it resized: the submenu flips, and the chevron with it.
  const w = await mount(make(`top:200px;${start}:300px;`));
  $('m').open = true; await settle(w);
  $('s').open = true; await settle(w); await frames();
  eq(chevronPoints($('send')), end, 'open mid-page: it points to its own side');
  $('t').style.removeProperty(start); $('t').style.setProperty(end, '4px'); // property by property: the trigger's inline anchor-name stays
  window.dispatchEvent(new Event('resize'));
  await frames(); await settle(w); await frames();
  eq([subSide($('s'), $('send')), chevronPoints($('send'))], [start, start], `moved to the end edge while open: the submenu flipped and its chevron points to it`);
  $('m').open = false; await settle(w);
});

await test('ui-menu: openAt places it at the point, slid inside the viewport, with no anchor; Escape gives focus back to what had it', async () => {
  const w = await mount(menu());
  const m = $('m');
  $('after').focus();
  m.openAt(100, 120);
  await settle(w);
  await frames();
  eq([shown(m), m.matches(':state(point)'), Math.round(r(m).left), Math.round(r(m).top), document.activeElement.id], [true, true, 100, 120, 'cut'], 'at the point, on the first item');
  await press('Escape');
  await settle(w);
  eq([shown(m), m.matches(':state(point)'), document.activeElement.id, m.style.getPropertyValue('--popup-x')], [false, false, 'after', ''], 'closed: focus back, the channels gone');
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  m.openAt(vw - 2, vh - 2);
  await settle(w);
  await frames();
  near(r(m).right, vw, 'slid in from the right edge');
  near(r(m).bottom, vh, 'and from the bottom');
  m.close();
  await settle(w);
});

await test('ui-menu: a disabled trigger opens nothing, by click, keys or the property; enabled again it opens', async () => {
  const w = await mount(`<fieldset id="fs" disabled>${menu()}</fieldset>`);
  const t = $('t'), m = $('m');
  t.focus();
  await press('ArrowDown');
  await press('Enter');
  t.click();
  m.open = true;
  await settle(w);
  eq([shown(m), m.open], [false, false], 'disabled: nothing opens');
  $('fs').disabled = false;
  await settle(w);
  t.focus();
  await press('ArrowDown');
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'cut'], 'enabled: Down opens it');
  // A disabled ui-button cannot take focus, so its keys never arrive: aria-disabled="true" on a focusable trigger is the case the keys reach.
  m.open = false;
  t.setAttribute('aria-disabled', 'true');
  t.focus();
  await press('ArrowDown');
  await press('ArrowUp');
  await settle(w);
  eq([document.activeElement.id, shown(m)], ['t', false], 'aria-disabled="true", focused: Down and Up open nothing');
});

await test('ui-menu: openAt on an open menu moves it to the new point; open = true after an Up-open starts on the first item again', async () => {
  const w = await mount(menu());
  const m = $('m');
  m.openAt(100, 120);
  await settle(w);
  m.openAt(160, 150);
  await settle(w);
  await frames();
  eq([shown(m), m.matches(':state(point)'), Math.round(r(m).left), Math.round(r(m).top)], [true, true, 160, 150], 'at the second point');
  m.close();
  await settle(w);
  $('t').focus();
  await press('ArrowUp');
  await settle(w);
  eq(document.activeElement.id, 'send', 'Up opened it on the last item');
  m.close();
  await settle(w);
  m.open = true;
  await settle(w);
  eq(document.activeElement.id, 'cut', 'the property opens it on the first');
});

await test('ui-menu: the pointer on a sibling item closes an open submenu alone', async () => {
  const w = await mount(menu());
  const m = $('m'), s = $('s');
  m.open = true;
  await settle(w);
  await drive([{ click: mid($('send')) }]);
  await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'the submenu is open');
  await drive([{ move: mid($('cut')) }]);
  await settle(w);
  await frames();
  eq([shown(s), shown(m), document.activeElement.id, $('send').getAttribute('aria-expanded')], [false, true, 'cut', 'false'], 'the pointer on a sibling: the submenu closes, the menu stays');
});

const hoverMenu = (dir = 'ltr') => `<div class="scope" id="w" dir="${dir}" style="font-size:14px;padding:40px 240px"><ui-button id="t">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item id="cut">Cut</ui-menu-item>
  <ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item id="mail">Mail</ui-menu-item><ui-menu-item id="chat">Chat</ui-menu-item><ui-menu-item id="post">Post</ui-menu-item><ui-menu-item id="fax">Fax</ui-menu-item></ui-menu></ui-menu-item>
  <ui-menu-item id="off" disabled>Off<ui-menu id="so"><ui-menu-item>Never</ui-menu-item></ui-menu></ui-menu-item><ui-menu-item id="print">Print</ui-menu-item><ui-menu-item id="save">Save</ui-menu-item></ui-menu></div>`;
/** Moves on the straight line between two points, 4px or less a step. */
const line = ([ax, ay], [bx, by]) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4); return Array.from({ length: n }, (_, i) => ({ move: [ax + (bx - ax) * (i + 1) / n, ay + (by - ay) * (i + 1) / n] })); };

await test('ui-menu: a mouse resting on an item opens its submenu with focus still on the item; one that passes by, or rests on a disabled item, opens none; a click then goes into it', async () => {
  const w = await mount(hoverMenu());
  const m = $('m'), s = $('s');
  await drive([{ move: [1, 1] }]);
  m.open = true; await settle(w);
  let opened = 0; s.addEventListener('toggle', () => { opened++; });
  await drive([{ move: mid($('cut')) }, { move: mid($('send')) }, { move: mid($('print')) }]);
  await wait(250); await settle(w);
  eq([shown(s), opened, document.activeElement.id], [false, 0, 'print'], 'passing over it opens nothing');
  await drive([{ move: mid($('off')) }]);
  await wait(250); await settle(w);
  eq([shown($('so')), document.activeElement.id], [false, 'print'], 'nor does a disabled item');
  await drive([{ move: mid($('send')) }]);
  eq(await until(() => shown(s)), true, 'resting on it opens the submenu'); await settle(w);
  eq([document.activeElement.id, $('send').getAttribute('aria-expanded'), $('send').matches(':state(expanded)')], ['send', 'true', true], 'focus stays on the item');
  await drive([{ click: mid($('send')) }]); await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'a click moves into it, and does not close it');
  await press('ArrowLeft'); await settle(w); await wait(250);
  eq([shown(s), shown(m), document.activeElement.id], [false, true, 'send'], 'Left closes it, and the mouse that has not moved does not open it again');
  await press('ArrowRight'); await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'Right opens it on its first item, as before');
  m.open = false; await settle(w);
});

for (const dir of ['ltr', 'rtl']) await test(`ui-menu: ${dir}: a mouse may cut across other items on its way to the open submenu; one that goes straight down, or rests on the way, gives the item under it the focus and the submenu closes`, async () => {
  const w = await mount(hoverMenu(dir));
  const m = $('m'), s = $('s'), open = async () => { await drive([{ move: mid($('cut')) }, { move: mid($('send')) }]); eq(await until(() => shown(s)), true, 'open'); await settle(w); await frames(); };
  m.open = true; await settle(w);
  await open();
  const seen = new Set(), track = (e) => { const i = e.target.closest?.('ui-menu-item'); if (i) seen.add(i.id); };
  document.addEventListener('pointermove', track);
  await drive(line(mid($('send')), mid($('fax'))));
  document.removeEventListener('pointermove', track);
  await settle(w); await wait(350); await settle(w);
  eq([seen.has('off') || seen.has('print'), shown(s), document.activeElement.id], [true, true, 'fax'], 'across another row, and into the submenu');
  await drive([{ move: mid($('cut')) }]); await settle(w); await frames();
  eq([shown(s), document.activeElement.id], [false, 'cut'], 'back on a sibling: closed at once');
  await open();
  await drive(line(mid($('send')), mid($('save')))); await settle(w); await frames();
  eq([shown(s), document.activeElement.id], [false, 'save'], 'straight down: closed');
  await open();
  // Part of the way, and stopped on Print.
  const a = mid($('send')), b = mid($('fax')), p = r($('print')), k = (p.top + 4 - a[1]) / (b[1] - a[1]);
  await drive(line(a, [a[0] + (b[0] - a[0]) * k, p.top + 4])); await settle(w);
  eq(shown(s), true, 'on the way it is open');
  eq(await until(() => !shown(s)), true, 'resting there closes it');
  eq(document.activeElement.id, 'print', 'and the item under the mouse has the focus');
  m.open = false; await settle(w);
});

await test('ui-menu: a trigger replaced under the same id is found when for is set again, even to the same id', async () => {
  const w = await mount(menu());
  const m = $('m'), old = $('t');
  const fresh = Object.assign(document.createElement('button'), { id: 't', textContent: 'New' });
  fresh.style.marginTop = '60px';
  old.replaceWith(fresh);
  await settle(w);
  m.setAttribute('for', 't');
  await settle(w);
  fresh.focus();
  await press('ArrowDown');
  await settle(w);
  await frames();
  eq([shown(m), document.activeElement.id, fresh.getAttribute('aria-expanded'), m.getAttribute('aria-labelledby')], [true, 'cut', 'true', 't'], 'the new trigger opens it');
  near(r(m).top, r(fresh).bottom + token(w, '--control-margin'), 'under the new trigger');
  m.close();
  await settle(w);
});

const hiddenMenu = (lead) => `<div class="scope" id="w" style="font-size:14px;padding:40px"><ui-button id="t">Edit</ui-button><ui-menu id="m" for="t">${lead}</ui-menu></div>`;

await test('ui-menu: an item that is not drawn (its own hidden, or a hidden group\'s) is never focused, typed to or listed', async () => {
  let w = await mount(hiddenMenu('<div role="group" hidden><ui-menu-item id="h1" value="h1">Ghost</ui-menu-item></div><ui-menu-item id="a" value="a">Alpha</ui-menu-item><ui-menu-item id="b" value="b">Beta</ui-menu-item><ui-menu-item id="g" value="g">Gamma</ui-menu-item>'));
  $('t').focus();
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'a', 'a hidden group first: Down on the trigger opens on Alpha');
  await press('End');
  await settle(w);
  eq(document.activeElement.id, 'g', 'End goes to Gamma');
  await press('Home');
  await press('g');
  await settle(w);
  eq(document.activeElement.id, 'g', 'from Alpha, a typed g reaches Gamma, not the hidden Ghost');
  eq($('m').items().map((i) => i.value), ['a', 'b', 'g'], 'items() leaves the hidden group out');
  w = await mount(hiddenMenu('<ui-menu-item id="a" value="a">Alpha</ui-menu-item><div role="group" hidden><ui-menu-item value="x">Ghost</ui-menu-item></div><ui-menu-item id="b" value="b" hidden>Beta</ui-menu-item><ui-menu-item id="c" value="c">Gamma</ui-menu-item>'));
  $('m').open = true;
  await settle(w);
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'c', 'a hidden group and a hidden item between: Down from Alpha goes to Gamma');
  await press('ArrowUp');
  await settle(w);
  eq(document.activeElement.id, 'a', 'and Up back to Alpha');
});

await test('ui-menu: the pointer crossing a submenu\'s padding and separator in 2px steps reaches a third level; a press on a menu\'s padding or separator keeps focus and closes nothing', async () => {
  const w = await mount(`<div class="scope" id="w" style="font-size:14px;padding:20px"><ui-button id="t">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item id="one">One</ui-menu-item>
    <ui-menu-item id="l1">Level 2<ui-menu id="s2"><ui-menu-item id="x2">X</ui-menu-item><hr id="sep2"><ui-menu-item id="l2">Level 3<ui-menu id="s3"><ui-menu-item id="x3">Deep</ui-menu-item><ui-menu-item id="y3">Deeper</ui-menu-item></ui-menu></ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`);
  const m = $('m'), s2 = $('s2'), s3 = $('s3');
  m.open = true;
  await settle(w);
  await drive([{ click: mid($('l1')) }]);
  await settle(w);
  await drive([{ click: mid($('l2')) }]);
  await settle(w);
  await frames();
  eq([shown(s2), shown(s3), document.activeElement.id], [true, true, 'x3'], 'three levels open');
  // From the middle of Level 3's row, across level 2's right padding and border, into level 3, in 2px steps.
  const from = r($('l2')), to = r($('y3'));
  const y = from.top + from.height / 2;
  const steps = [];
  for (let x = from.left + from.width / 2; x < to.left + to.width / 2; x += 2) steps.push({ move: [Math.round(x), Math.round(y)] });
  steps.push({ move: mid($('y3')) });
  await drive(steps);
  await settle(w);
  await frames();
  eq([shown(s2), shown(s3), document.activeElement.id], [true, true, 'y3'], 'level 3 reached by the pointer, still open');
  await press('ArrowLeft');
  await settle(w);
  eq([shown(s3), document.activeElement.id], [false, 'l2'], 'Left: back on Level 3\'s item');
  const box = r(s2);
  await drive([{ click: [Math.round(box.left + box.width / 2), Math.round(box.top + 3)] }]); // the top padding's middle, not a rounded corner
  await settle(w);
  eq([shown(m), shown(s2), document.activeElement.id], [true, true, 'l2'], 'a press on level 2\'s padding: focus stays, nothing closes');
  await drive([{ click: mid($('sep2')) }]);
  await settle(w);
  eq([shown(m), shown(s2), document.activeElement.id], [true, true, 'l2'], 'a press on its separator: the same');
  await press('ArrowLeft');
  await settle(w);
  await drive([{ click: [Math.round(r(m).left + r(m).width / 2), Math.round(r(m).top + 3)] }]);
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'l1'], 'a press on the root menu\'s padding keeps focus on its item');
});

await test('ui-menu: the focused item removed while open: focus goes to the item now at its place, else the one before; the menu stays open', async () => {
  const w = await mount(menu());
  const m = $('m');
  m.open = true;
  await settle(w);
  await press('ArrowDown');
  await settle(w);
  eq(document.activeElement.id, 'copy', 'on Copy');
  $('copy').remove();
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'send'], 'Copy removed: on Send to, at its place');
  $('send').remove();
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'cut'], 'the last removed: on the one before');
});

await test('ui-menu: a disabled item keeps the menu open when clicked; a listener on an item that moves focus keeps it where it put it', async () => {
  const w = await mount(menu(14, ''));
  const m = $('m');
  $('copy').disabled = true;
  m.open = true;
  await settle(w);
  await drive([{ click: mid($('copy')) }]);
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'cut'], 'a real click on a disabled item: open, focus unchanged');
  $('cut').addEventListener('click', () => $('after').focus());
  await press('Enter');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 'after'], 'Enter on an item whose listener moves focus: closed, focus where the listener put it');
});

await test('ui-menu-item: a disabled item is silent, as a disabled ui-button is: the page hears no click from a trusted click, from keys or from click(); an enabled item still does', async () => {
  const w = await mount(menu(14, ''));
  const m = $('m');
  $('copy').disabled = true;
  m.open = true;
  await settle(w);
  const heard = [];
  w.addEventListener('click', (e) => heard.push(['page', e.target.closest('ui-menu-item')?.id]));
  for (const id of ['cut', 'copy']) $(id).addEventListener('click', () => heard.push(['item', id]));
  await drive([{ click: mid($('copy')) }]);
  await settle(w);
  eq([heard, shown(m)], [[], true], 'a trusted click on a disabled item: nobody hears it and the menu stays open');
  // Keys: Enter and Space on the disabled item itself (a script can focus it), which its menu turns into a click.
  $('copy').focus();
  await press('Enter');
  await press('Space');
  await settle(w);
  eq([heard, shown(m)], [[], true], 'Enter and Space on a disabled item');
  $('copy').click();
  $('copy').querySelector('[data-part="mark"]')?.click();
  await settle(w);
  eq([heard, shown(m)], [[], true], 'click() on a disabled item, and on its part');
  eq($('copy').press(), false, 'press() on it is false');
  // Enabled again, it is heard.
  $('copy').disabled = false;
  await settle(w);
  $('copy').click();
  await settle(w);
  eq(heard, [['item', 'copy'], ['page', 'copy']], 'an enabled item is heard by itself and then the page');
  m.open = true;
  await settle(w);
  heard.length = 0;
  await drive([{ click: mid($('cut')) }]);
  await settle(w);
  eq([heard, shown(m)], [[['item', 'cut'], ['page', 'cut']], false], 'a trusted click on an enabled item: heard, and the menu closes');
});

await test('ui-menu-item: a disabled item holding a submenu stays silent, and an enabled item inside that submenu is still heard', async () => {
  const w = await mount(menu(14, ''));
  $('send').disabled = true;
  $('m').open = true;
  await settle(w);
  const heard = [];
  w.addEventListener('click', (e) => heard.push(e.target.closest('ui-menu-item')?.id));
  $('send').click();
  $('mail').click();
  eq(heard, ['mail'], 'the disabled parent is silent, its enabled child is heard');
});

await test('ui-menu-item: press() on a plain item clicks it as a person does (the page hears the click, the menu closes) and on a disabled one does nothing; the descriptor offers it', async () => {
  const w = await mount(menu(14, ''));
  const m = $('m');
  $('copy').disabled = true;
  m.open = true;
  await settle(w);
  const heard = [];
  w.addEventListener('click', (e) => heard.push(e.target.closest('ui-menu-item')?.id));
  eq(customElements.get('ui-menu-item').agent.actions.includes('press'), true, 'the descriptor lists press');
  eq([$('copy').press(), heard, shown(m)], [false, [], true], 'disabled: false, silent, still open');
  eq([$('cut').press(), heard], [true, ['cut']], 'plain: true, the page hears one click');
  await settle(w);
  eq(shown(m), false, 'the menu closed after it, as after a click');
});

for (const f of [10, 14, 22]) {
  await test(`ui-menu: width in whole steps of the control height at ${f}px: its widest row rounded up to the next step, at least its trigger's width, at most the widest step, where a longer item is cut with an ellipsis and keeps its full text as its name; at a point it has no trigger to match`, async () => {
    const long = 'Export the whole document as a PDF with every comment and tracked change shown in the margin';
    const w = await mount(`<div class="scope" id="w" style="font-size:${f}px;padding:40px"><ui-button id="t">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item>Cut</ui-menu-item><ui-menu-item>Paste and match the style</ui-menu-item></ui-menu>`
      + `<ui-button id="wide" style="width:30em">A trigger wider than its menu</ui-button><ui-menu id="n" for="wide"><ui-menu-item>Cut</ui-menu-item></ui-menu>`
      + `<ui-button id="lt">Long</ui-button><ui-menu id="l" for="lt"><ui-menu-item id="long" value="pdf">${long}</ui-menu-item></ui-menu></div>`);
    const step = token(w, '--popup-step'), cap = Math.min(token(w, '--popup-cap'), document.documentElement.clientWidth - 2 * token(w, '--page-margin'));
    const content = (m) => parseFloat(m.style.getPropertyValue('--popup-content'));
    const m = $('m'), n = $('n'), l = $('l');
    near(step, token(w, '--control-height'), 'a step is the control height');
    m.open = true; await settle(w);
    const k = r(m).width / step;
    eq([content(m) > r($('t')).width, Math.abs(k - Math.round(k)) < 0.001], [true, true], `wider than its trigger, a whole number of steps (${k})`);
    near(r(m).width, Math.ceil(content(m) / step - 0.001) * step, 'the widest row rounded up to the next step');
    m.open = false; await settle(w);
    n.open = true; await settle(w);
    eq(content(n) < r($('wide')).width, true, 'its rows are narrower than its trigger');
    near(r(n).width, r($('wide')).width, 'as wide as its trigger, exactly');
    n.open = false; await settle(w);
    l.open = true; await settle(w);
    const item = $('long'), s = getComputedStyle(item);
    near(r(l).width, Math.min(cap, Math.max(r($('lt')).width, Math.ceil(content(l) / step - 0.001) * step)), 'the widest step, or the viewport less two page margins where that is less');
    eq([item.scrollWidth > item.clientWidth, s.textOverflow, s.whiteSpace, item.label], [true, 'ellipsis', 'nowrap', long], 'the long item is cut with an ellipsis on one line, and its label (its name) is its whole text');
    l.open = false; await settle(w);
    m.openAt(200, 150); await settle(w);
    near(r(m).width, Math.ceil(content(m) / step - 0.001) * step, 'at a point: its widest row rounded up to the next step');
    m.open = false; await settle(w);
  });
}

// L-044: right to left. The menu mirrors ltr's placement (one anchor() inset per axis; under rtl Firefox put an area at or past the viewport's left edge),
// a submenu opens to the left of its item, Left opens it and Right closes it, and a menu at a point runs to the left of the point.
await test('ui-menu: under dir=rtl it is the mirror of ltr\'s: from its trigger\'s right edge, flush with the viewport\'s left edge where it would run past it, flipped above near the bottom; a submenu mirrors too', async () => {
  const make = (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item>Cut the selection</ui-menu-item><ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item>Mail</ui-menu-item><ui-menu-item>Chat</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`;
  await mirrored('the menu', make, async () => { $('m').open = true; return $('m'); });
  // A submenu from the start (beside its item, on the end side) and from the end edge (flipped to the start side). Near the bottom the ltr parent does not
  // flip at the corner the rtl one is mirrored from (an area's own rule), so that case is left out here.
  // At the end edge the rtl parent is flush with the viewport's left edge. WebKit places a popup anchored inside a popup that a @position-try fallback moved
  // as if that popup were at its base place, so the parent reaches the flush place by its own rule, measured at the open (L-049), and the case runs in all three.
  await mirrored('the submenu', make, async () => { $('m').open = true; await $('m').settled; await task(); $('s').open = true; return $('s'); }, [
    ['top:200px;left:40px;', 'top:200px;right:40px;', 'from the start'], ['top:200px;right:4px;', 'top:200px;left:4px;', 'at the end edge']]);
  const w = await mount(`<div dir="rtl">${make('rtl', 'top:60px;right:300px;')}</div>`);
  $('m').open = true;
  await settle(w);
  $('s').open = true;
  await settle(w);
  await frames();
  near(r($('s')).right, r($('m')).left, 'mid-page the submenu\'s border ends at the outside of the parent\'s left border');
});

// L-049: near the bottom the rtl menu is above its trigger, and at the bottom-left corner flush with the left edge too, each by its own rule measured at the open,
// so a submenu inside it is placed from where it is in WebKit as well. Absolute, not mirrored: at that corner an ltr area slides over its trigger.
const rtlMenu = (at) => `<div class="scope" dir="rtl" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item>Cut the selection</ui-menu-item><ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item>Mail</ui-menu-item><ui-menu-item>Chat</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>`;
for (const [at, where, flush] of [['bottom:12px;left:300px;', 'near the bottom', false], ['bottom:12px;left:6px;', 'at the bottom-left corner', true]]) {
  await test(`ui-menu: under dir=rtl ${where} the menu is above its trigger${flush ? ', flush with the viewport\'s left edge' : ''}, and its submenu sits beside its item, its first row level with it`, async () => {
    const w = await mount(rtlMenu(at));
    const m = $('m'), s = $('s'), t = $('t');
    m.open = true; await settle(w);
    s.open = true; await settle(w);
    await frames();
    const st = getComputedStyle(m), edge = parseFloat(st.paddingTop) + parseFloat(st.borderTopWidth);
    near(r(m).bottom, r(t).top - token(w, '--control-margin'), `${where}: the menu ends one margin above its trigger`);
    if (flush) near(r(m).left, 0, `${where}: the menu is flush with the viewport's left edge`);
    else near(r(m).right, r(t).right, `${where}: the menu runs from its trigger's right edge`);
    if (flush) near(r(s).left, r(m).right, `${where}: the submenu, flipped to the end side, starts at the outside of the parent's right border`);
    else near(r(s).right, r(m).left, `${where}: the submenu ends at the outside of the parent's left border`);
    near(r(s).top, r($('send')).top - edge, `${where}: the submenu's first row is level with its item`);
  });
}
await test('ui-menu: under dir=rtl a menu that fits neither below nor above its trigger runs from it to the viewport\'s bottom, capped, never over it, and its submenu sits beside its item, its first row level with it (L-516)', async () => {
  const vh = document.documentElement.clientHeight, rows = Math.ceil(0.6 * vh / 30);
  const w = await mount(`<div class="scope" dir="rtl" style="font-size:14px"><ui-button id="t" style="position:fixed;top:calc(50vh - 19px);left:300px">Edit</ui-button><ui-menu id="m" for="t"><ui-menu-item id="send">Send to<ui-menu id="s"><ui-menu-item>Mail</ui-menu-item><ui-menu-item>Chat</ui-menu-item></ui-menu></ui-menu-item>${'<ui-menu-item>Row</ui-menu-item>'.repeat(rows)}</ui-menu></div>`);
  const m = $('m'), s = $('s'), t = $('t');
  m.open = true; await settle(w);
  s.open = true; await settle(w);
  await frames();
  const st = getComputedStyle(m), edge = parseFloat(st.paddingTop) + parseFloat(st.borderTopWidth);
  eq([m.matches(':state(capped)'), m.matches(':state(above)')], [true, false], 'it fits neither side: capped, below, where the room is (equal, as the trigger is mid-viewport)');
  near(r(m).top, r(t).bottom + token(w, '--control-margin'), 'the menu starts one margin under its trigger');
  near(r(m).bottom, vh, 'the menu ends at the viewport\'s bottom');
  near(r(m).right, r(t).right, 'the menu runs from its trigger\'s right edge');
  near(r(s).right, r(m).left, 'the submenu ends at the outside of the parent\'s left border');
  near(r(s).top, r($('send')).top - edge, 'the submenu\'s first row is level with its item');
});

await test('ui-menu: under dir=rtl Left on an item with a submenu opens it and Right closes it back to its item; Right opens nothing', async () => {
  const w = await mount(menu().replace('<div class="scope"', '<div dir="rtl" class="scope"'));
  const m = $('m'), s = $('s');
  $('t').focus();
  await press('ArrowUp');
  await settle(w);
  eq(document.activeElement.id, 'send', 'Up opens on the last item, Send to');
  const glyph = $('send').querySelector(':scope > [data-part="chevron"] > svg');
  eq(getComputedStyle(glyph).scale, '-1 1', 'the chevron points left, where the submenu opens');
  w.dir = 'ltr';
  eq(getComputedStyle(glyph).scale, 'none', 'under ltr it points right');
  w.dir = 'rtl';
  await settle(w);
  await press('ArrowRight');
  await settle(w);
  eq([shown(s), document.activeElement.id], [false, 'send'], 'Right opens nothing under rtl');
  await press('ArrowLeft');
  await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'Left opens the submenu on its first item');
  await press('ArrowLeft');
  await settle(w);
  eq([shown(s), document.activeElement.id], [true, 'mail'], 'Left inside it closes nothing');
  await press('ArrowRight');
  await settle(w);
  eq([shown(s), shown(m), document.activeElement.id], [false, true, 'send'], 'Right closes the submenu only, focus on its item');
  m.open = false;
  await settle(w);
});

await test('ui-menu: under dir=rtl openAt puts its right edge at the point, slid inside the viewport at the left edge', async () => {
  const w = await mount(menu().replace('<div class="scope"', '<div dir="rtl" class="scope"'));
  const m = $('m');
  m.openAt(400, 120);
  await settle(w);
  await frames();
  eq([shown(m), m.matches(':state(point)'), Math.round(r(m).top)], [true, true, 120], 'open at the point');
  near(r(m).right, 400, 'its right edge at the point');
  m.close();
  await settle(w);
  m.openAt(2, 120);
  await settle(w);
  await frames();
  near(r(m).left, 0, 'slid in from the left edge');
  m.close();
  await settle(w);
});

// D166, L-358: a group's label part is a kicker that names the group and is no item; its text starts where the group's rows' text starts.
const textLeft = (el) => { const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim()); const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect().left; };
const labelled = (f, flush = '') => `<div class="scope" id="w" style="font-size:${f}px;padding:40px"><ui-button id="t">Model</ui-button>
  <ui-menu id="m" for="t"${flush}><div role="group" id="g1"><span data-part="label" id="l1">Claude</span><ui-menu-item id="o" type="radio" value="o" checked>Opus 5.5</ui-menu-item><ui-menu-item id="s" type="radio" value="s">Sonnet 5.5</ui-menu-item></div><hr>
  <div role="group" id="g2"><span data-part="label" id="l2">Plain</span><ui-menu-item id="a" value="a">Alpha</ui-menu-item><ui-menu-item id="b" value="b">Beta</ui-menu-item></div><hr>
  <div role="group" id="g3"><span data-part="label" id="l3">Icons</span><ui-menu-item id="i" value="i"><ui-icon name="plus"></ui-icon>Gamma</ui-menu-item></div>
  <div role="group" id="g4" aria-label="Own name"><span data-part="label" id="l4">Zed</span><ui-menu-item id="z" value="z">Zeta</ui-menu-item></div></ui-menu></div>`;
for (const f of [10, 14, 22]) for (const flush of ['', ' flush']) {
  await test(`ui-menu: a group's label is a kicker over its rows' text (${f}px${flush}): its text starts where the first row's text starts, after the mark's or icon's cell for such rows, one label line tall, the first row right after it`, async () => {
    const w = await mount(labelled(f, flush));
    const m = $('m');
    m.open = true;
    await settle(w);
    await frames();
    const line = token(w, '--type-line-label');
    const H = token(w, '--control-height'), M = token(w, '--control-margin');
    near(textLeft($('l1')), textLeft($('o')), 'radio rows: the label text over "Opus", not over the dot');
    near(textLeft($('l1')) - r($('g1')).left, H, 'radio rows: after the mark cell, H');
    near(textLeft($('l2')), textLeft($('a')), 'plain rows: the label text over "Alpha"');
    near(textLeft($('l2')) - r($('g2')).left, H, 'plain rows beside marked ones: after the empty cell, H');
    near(textLeft($('i')), textLeft($('a')), 'one text edge through the menu');
    near(textLeft($('l3')), textLeft($('i')), 'icon rows: the label text over "Gamma", after the icon\'s cell');
    for (const id of ['l1', 'l2', 'l3']) {
      const st = getComputedStyle($(id));
      near(r($(id)).height, line, `${id}: one label line tall`);
      near(parseFloat(st.fontSize), token(w, "--type-label"), `${id}: the label size`);
      eq([st.textTransform, st.color === getComputedStyle($("o")).color], ["uppercase", false], `${id}: capitals, and not at the rows' ink`);
    }
    // With no marked row in the menu, plain rows and their label start after one margin.
    for (const id of ['g1', 'g3']) $(id).remove();
    await settle(w);
    near(textLeft($('a')) - r($('g2')).left, flush ? token(w, '--control-text-edge') - 1 : M, 'a menu of plain rows: one margin (a flush menu: 2M less the border)');
    near(textLeft($('l2')), textLeft($('a')), 'and its label with them');
  });
  await test(`ui-menu: rows with a mark, an icon, both or neither start their text on one edge (${f}px${flush})`, async () => {
    const row = (id, attrs, icon) => `<ui-menu-item id="${id}"${attrs}>${icon ? '<ui-icon name="plus"></ui-icon>' : ''}Row</ui-menu-item>`;
    const w = await mount(`<div class="scope" id="w" style="font-size:${f}px;padding:40px"><ui-button id="t">View</ui-button><ui-menu id="m" for="t"${flush}>${row('p', '')}${row('c', ' type="checkbox"')}<div role="group" aria-label="More">${row('n', '', true)}${row('q', '')}</div>${row('b', ' type="checkbox"', true)}</ui-menu></div>`);
    $('m').open = true;
    await settle(w);
    await frames();
    const H = token(w, '--control-height'), starts = (...ids) => ids.map((id) => Math.round((textLeft($(id)) - r($(id)).left) * 4) / 4), want = (n, k) => Array(k).fill(Math.round(n * H * 4) / 4);
    const icon = (id) => r($(id).querySelector('ui-icon')).left - r($(id)).left;
    eq(starts('p', 'c', 'n', 'q', 'b'), want(2, 5), 'one row holds both: every text after two cells');
    near(icon('n'), icon('b'), 'the icons in one column');
    $('b').remove();
    await settle(w);
    eq(starts('p', 'c', 'n', 'q'), want(1, 4), 'none holds both: after one');
    near(icon('n'), 0, 'the icon in the first cell again');
  });
}
for (const f of [10, 14, 22]) for (const flush of ['', ' flush']) {
  await test(`ui-menu: a group's rows follow its label (${f}px${flush}), each one control tall`, async () => {
    const w = await mount(labelled(f, flush));
    $('m').open = true;
    await settle(w);
    const H = token(w, '--control-height');
    near(r($('o')).top, r($('l1')).bottom, 'the first row follows its label with no gap');
    near(r($('o')).height, H, 'a row is still one control tall');
    eq(parseFloat(getComputedStyle($('l1')).letterSpacing) > 0, true, 'tracked');
  });
}
await test('ui-menu: a group is named by its label part; an author\'s name on the group stays; the name is taken back when the label leaves, and given when one arrives', async () => {
  const w = await mount(labelled(14));
  const m = $('m');
  m.open = true;
  await settle(w);
  const name = (g) => { const id = g.getAttribute('aria-labelledby'); return id ? document.getElementById(id)?.textContent : g.getAttribute('aria-label'); };
  eq(['g1', 'g2', 'g3', 'g4'].map((id) => name($(id))), ['Claude', 'Plain', 'Icons', 'Own name'], 'each group is named by its label, the author\'s aria-label kept');
  eq($('g4').hasAttribute('aria-labelledby'), false, 'no aria-labelledby over the author\'s name');
  $('l2').remove();
  await settle(w);
  eq($('g2').hasAttribute('aria-labelledby'), false, 'the label gone, its name taken back');
  const late = document.createElement('span'); late.dataset.part = 'label'; late.textContent = 'Later';
  $('g2').prepend(late);
  await settle(w);
  eq(name($('g2')), 'Later', 'a label that arrives names the group');
});
await test('ui-menu: a group\'s label is no item: Down from the trigger lands on the first row, the arrows and typeahead skip it, items() lists no label', async () => {
  const w = await mount(labelled(14).replace('id="l2">Plain', 'id="l2">Zebra'));
  const m = $('m');
  $('t').focus();
  await press('Enter');
  await settle(w);
  eq(document.activeElement.id, 'o', 'opened on the first row, not the label');
  const seen = [];
  for (let i = 0; i < 7; i++) { await press('ArrowDown'); seen.push(document.activeElement.id); }
  eq(seen, ['s', 'a', 'b', 'i', 'z', 'o', 's'], 'the arrows visit the rows only, wrapping');
  await press('Home');
  eq(document.activeElement.id, 'o', 'Home is the first row');
  await press('z');
  eq(document.activeElement.id, 'z', 'typing z goes to Zeta, never to the label "Zebra" (the row that starts with it)');
  eq(m.items().map((i) => i.value), ['o', 's', 'a', 'b', 'i', 'z'], 'items() lists the rows');
  await drive([{ move: mid($('l1')) }]);
  eq(['o', 's', 'a', 'b', 'i', 'z'].includes(document.activeElement.id), true, 'the pointer over a label focuses no label');
  eq(document.activeElement === $('l1'), false, 'the label never takes focus');
});

// align="end": the menu's inline end at its trigger's.
const ending = (dir, at, label = 'Duplicate this item') => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Edit</ui-button><ui-menu id="m" for="t" align="end"><ui-menu-item value="a">${label}</ui-menu-item><ui-menu-item value="b">Paste</ui-menu-item></ui-menu></div>`;
const up = async () => { const m = $('m'); m.open = true; await settle($('t').parentElement); await frames(); return m; };

await test('ui-menu align="end": its inline end is its trigger\'s, ltr and rtl, below and flipped above; where that would leave the viewport it stays inside, off its trigger', async () => {
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  for (const dir of ['ltr', 'rtl']) {
    const end = (el) => (dir === 'rtl' ? r(el).left : r(el).right);
    for (const [at, what] of [['top:60px;left:400px', 'below'], ['bottom:12px;left:400px', 'above']]) {
      await mount(ending(dir, at));
      const m = await up(), t = $('t');
      eq(r(m).width > r(t).width + 20, true, `${dir} ${what}: wider than its trigger`);
      near(end(m), end(t), `${dir} ${what}: end at end`);
      eq(what === 'below' ? r(m).top > r(t).bottom : r(m).bottom < r(t).top, true, `${dir}: ${what} it`);
      m.open = false;
    }
    for (const at of [dir === 'rtl' ? 'top:60px;right:4px' : 'top:60px;left:4px', dir === 'rtl' ? 'bottom:8px;right:4px' : 'bottom:8px;left:4px']) {
      await mount(ending(dir, at));
      const m = await up(), b = r(m), t = r($('t'));
      eq([b.left >= -0.05, b.right <= vw + 0.05, b.top >= -0.05, b.bottom <= vh + 0.05, b.bottom <= t.top + 0.05 || b.top >= t.bottom - 0.05], [true, true, true, true, true], `${dir} at ${at}: inside, off the trigger (${b.left}, ${b.right})`);
      m.open = false;
    }
    await mount(ending(dir, dir === 'rtl' ? 'top:60px;left:4px' : 'top:60px;right:4px'));
    let m = await up();
    near(end(m), end($('t')), `${dir}: at the end edge`);
    m.align = 'start'; await frames();
    eq(Math.abs(end(m) - end($('t'))) > 1, true, `${dir}: start again while open`);
    m.open = false;
    if (dir === 'rtl') {
      // Flush at the right edge, then start again while open: the mark is read again, or it would jump to the left edge.
      await mount(ending(dir, 'top:60px;right:4px'));
      m = await up();
      eq(m.matches(':state(flush)'), true, 'rtl at the right edge: ending at the trigger\'s left would cross it, flush');
      m.align = 'start'; await frames();
      near(r(m).right, r($('t')).right, 'rtl: start at start');
      eq(m.matches(':state(flush)'), false, 'rtl: no longer flush');
      m.open = false;
      // Flush by its own rule, with no fallback in use: a submenu is placed from where it is (WebKit places it from the base place otherwise).
      await mount(ending(dir, 'top:60px;right:4px').replace('>Paste</ui-menu-item>', '>Paste<ui-menu id="sub"><ui-menu-item>As plain text</ui-menu-item></ui-menu></ui-menu-item>'));
      m = await up();
      const item = $('sub').parentElement;
      item.focus();
      await press('ArrowLeft');
      await settle($('t').parentElement); await frames();
      const gap = parseFloat(getComputedStyle(m).paddingRight) + parseFloat(getComputedStyle(m).borderRightWidth);
      near(r($('sub')).right, r(item).left - gap, 'the submenu stands beside its item');
      m.open = false;
      await mount(ending(dir, `top:${Math.round(vh / 2) - 20}px;right:4px`));
      $('m').insertAdjacentHTML('beforeend', '<ui-menu-item>More</ui-menu-item>'.repeat(60));
      m = await up();
      eq([m.matches(':state(capped)'), m.matches(':state(flush)')], [true, true], 'rtl capped at the right edge: flush');
      near(r(m).right, vw, 'rtl: flush with the right edge');
      m.open = false;
    }
    await mount(ending(dir, 'top:100px;left:400px'));
    m = await up();
    $('t').style.left = '500px';
    window.dispatchEvent(new Event('resize'));
    await frames(); await frames();
    near(end(m), end($('t')), `${dir}: the trigger moved while open: end at end`);
    m.open = false;
    // Capped: more rows than either side holds.
    await mount(ending(dir, `top:${Math.round(vh / 2) - 20}px;left:400px`));
    $('m').insertAdjacentHTML('beforeend', '<ui-menu-item>More</ui-menu-item>'.repeat(60));
    m = await up();
    eq([m.matches(':state(capped)'), m.matches(':state(flush)')], [true, false], `${dir}: capped, not flush`);
    near(end(m), end($('t')), `${dir} capped: end at end`);
    m.open = false;
  }
});

// `align` is also an old presentational attribute, which the browser turns into a text-align.
await test('ui-menu align: the attribute places the menu and leaves its rows\' text where it was', async () => {
  for (const [dir, align] of [['ltr', 'end'], ['rtl', 'end'], ['ltr', 'start'], ['rtl', 'start']]) {
    await mount(ending(dir, 'top:60px;left:400px').replace('align="end"', `align="${align}"`));
    const m = await up();
    eq([...m.querySelectorAll('ui-menu-item')].map((i) => getComputedStyle(i).textAlign), ['start', 'start'], `${dir} align ${align}`);
    m.open = false;
  }
});
