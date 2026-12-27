// Tests of ui-toolbar (kit/components/toolbar): one tab stop over the controls the author writes, a toggle group's buttons among them.
// Keys and presses are trusted, through drive(). The keymap's own rows run in conformance.test.js.
import '../components/toolbar/toolbar.define.js';
import '../components/toggle-group/toggle-group.define.js';
import '../components/popover/popover.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import { eq, test, mount, drive, mid, wait, near } from './harness.js';

// The separator is a pattern, which the suite's page does not link.
await new Promise((done) => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/separator/separator.css', import.meta.url).href }); l.onload = l.onerror = done; document.head.append(l); });

const TOGGLES = '<ui-toggle-group aria-label="Style" multiple><ui-button value="b" data-k="b">Bold</ui-button><ui-button value="i" data-k="i">Italic</ui-button></ui-toggle-group>';
const bar = (inside, attrs = '') => `<ui-toolbar aria-label="Bar"${attrs}>${inside}</ui-toolbar>`;
const btn = (k, extra = '') => `<ui-button data-k="${k}"${extra}>${k}</ui-button>`;
const k = (root, name) => root.querySelector(`[data-k="${name}"]`);
const focused = () => document.activeElement?.getAttribute('data-k') ?? document.activeElement?.localName;
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(0); };
const stops = (root) => [...root.querySelectorAll('[data-k]')].filter((e) => e.tabIndex === 0).map((e) => e.getAttribute('data-k'));
const walk = async (n, key = 'ArrowRight') => { const seen = []; for (let i = 0; i < n; i++) { await keys(key); seen.push(focused()); } return seen; };

await test('ui-toolbar: geometry at 10, 14 and 22px: controls sit one row gap (2M, at least 4px) apart on one centre line, and a separator is as tall as the row', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2, the row gap max(2M, 4); nothing is read from the element.
    const S = 2 * F - 8, H = 4 * F - 26, gap = Math.max(H - S, 4);
    const root = await mount(`<div class="scope" style="font-size:${F}px">${bar(`${btn('a')}${btn('s', ' size="sm"')}<hr class="separator" aria-orientation="vertical">${TOGGLES}`)}</div>`);
    const [a, s, hr, b, i] = [k(root, 'a'), k(root, 's'), root.querySelector('hr'), k(root, 'b'), k(root, 'i')].map((e) => e.getBoundingClientRect());
    near(s.left - a.right, gap, `${F}px: the gap between two buttons`);
    near(hr.left - s.right, gap, `${F}px: the gap before the separator`);
    near(b.left - hr.right, gap, `${F}px: the gap after the separator`);
    near(i.left - b.right, gap, `${F}px: the gap inside a toggle group is the toolbar's`);
    near(hr.height, H, `${F}px: the separator is one control tall`);
    near(s.top + s.height / 2, a.top + a.height / 2, `${F}px: a small button is centred on the row`);
  }
});

await test('ui-toolbar: the arrows cross a toggle group, a select, a checkbox, a switch, a native button and a link, and wrap; one tab stop follows', async () => {
  const el = await mount(bar(`${btn('a')}${TOGGLES}<div><ui-select data-k="sel" aria-label="Size" value="m"><div data-part="list"><ui-option value="m">Medium</ui-option><ui-option value="l">Large</ui-option></div></ui-select></div><ui-checkbox data-k="chk">Grid</ui-checkbox><ui-switch data-k="sw">Snap</ui-switch><button data-k="nat">Native</button><a href="#x" data-k="lnk">Link</a>`));
  eq(stops(el), ['a'], 'one tab stop at first');
  k(el, 'a').focus();
  eq(await walk(9), ['b', 'i', 'sel', 'chk', 'sw', 'nat', 'lnk', 'a', 'b'], 'Right, through every control and round');
  eq(await walk(2, 'ArrowLeft'), ['a', 'lnk'], 'Left, back and round');
  eq(stops(el), ['lnk'], 'the tab stop follows');
  k(el, 'chk').focus();
  await wait(0);
  eq(stops(el), ['chk'], 'and follows a focus a script gives');
});

await test('ui-toolbar: a toggle group inside keeps its values and presses; outside one it still moves by itself', async () => {
  const root = await mount(`<div>${bar(btn('a') + TOGGLES)}<ui-toggle-group aria-label="Alone"><ui-button value="x" data-k="x">X</ui-button><ui-button value="y" data-k="y">Y</ui-button></ui-toggle-group></div>`);
  const g = root.querySelector('ui-toolbar ui-toggle-group');
  await drive([{ click: mid(k(root, 'i')) }]);
  await g.settled;
  eq([g.values, stops(root.querySelector('ui-toolbar'))], [['i'], ['i']], 'a click presses it and takes the tab stop');
  await keys('ArrowRight');
  eq(focused(), 'a', 'from the last toggle on round to the first button: the toolbar wraps, not the group');
  k(root, 'y').focus();
  await keys('ArrowRight');
  eq(focused(), 'x', 'the group outside wraps in itself');
});

await test('ui-toolbar: what another element or a popup holds is not a control of the bar; a text field keeps its own tab stop and its arrows', async () => {
  const el = await mount(bar(`${btn('a', ' id="tb-more"')}<ui-popover for="tb-more" aria-label="More">${btn('in')}${TOGGLES.replaceAll('data-k="', 'data-k="p')}</ui-popover><ui-toolbar aria-label="Inner">${btn('n1')}${btn('n2')}</ui-toolbar>${btn('z')}<ui-input data-k="find" aria-label="Find" value="ab"><ui-button size="sm" data-k="clear" aria-label="Clear">x</ui-button></ui-input>`));
  k(el, 'a').focus();
  eq(await walk(2), ['z', 'a'], 'the bar has two controls');
  eq([k(el, 'in').tabIndex, k(el, 'clear').tabIndex, stops(el.querySelector('ui-popover ui-toggle-group'))], [0, 0, ['pb']], 'the popup, the field and a toggle group in the popup keep their own tab stops');
  k(el, 'n1').focus();
  eq(await walk(2), ['n2', 'n1'], 'a toolbar inside moves among its own');
  const field = el.querySelector('ui-input [data-part="text"]');
  field.focus(); getSelection().collapse(field.firstChild, 0);
  await keys('ArrowRight');
  eq([document.activeElement === field, getSelection().anchorOffset], [true, 1], 'Right in the field moves its caret');
});

await test('ui-toolbar: a disabled or undrawn control is skipped; one disabled while focused gives up the tab stop; added and removed controls are followed', async () => {
  const el = await mount(bar(`${btn('a', ' disabled')}${btn('b')}<div hidden>${btn('h')}</div>${btn('c', ' style="visibility:hidden"')}<fieldset disabled>${btn('f')}<button data-k="fn">fn</button></fieldset>${btn('d')}`));
  eq(stops(el), ['b'], 'the first enabled, drawn control');
  k(el, 'b').focus();
  eq(await walk(2), ['d', 'b'], 'disabled, hidden and fieldset controls are skipped');
  k(el, 'b').disabled = true;
  await k(el, 'b').settled; await wait(0);
  // Chromium takes the focus off a disabled form control, a native button too; Firefox and WebKit leave it there. Either way Tab comes back to the bar.
  eq(stops(el), ['d'], 'disabled under the focus: the tab stop moves on');
  await keys('Tab');
  eq(focused(), 'd', 'and Tab goes to it');
  k(el, 'a').disabled = false;
  el.insertAdjacentHTML('beforeend', btn('e'));
  await el.settled; await wait(0);
  eq(await walk(2), ['e', 'a'], 'an added control and one enabled again are reached');
  k(el, 'a').remove();
  await el.settled; await wait(0);
  eq(stops(el), ['d'], 'the control with the stop removed: the first enabled one takes it');
});

await test('ui-toolbar: under dir=rtl Left goes on and Right goes back; Up and Down are left alone; [hidden] hides it', async () => {
  const root = await mount(`<div dir="rtl">${bar(btn('a') + TOGGLES + btn('z'))}</div>`), el = root.firstElementChild;
  k(el, 'a').focus();
  eq(await walk(2, 'ArrowLeft'), ['b', 'i'], 'Left is forward');
  eq(await walk(1), ['b'], 'Right is back');
  eq(await walk(1, 'ArrowDown'), ['b'], 'Down moves nothing');
  el.hidden = true;
  eq(getComputedStyle(el).display, 'none', 'hidden');
});

await test('ui-toolbar: Right on an open select closes its list, keeps its value and moves on; Down opens a menu from its button', async () => {
  const el = await mount(bar(`<ui-select data-k="sel" aria-label="Size" value="m"><div data-part="list"><ui-option value="m">Medium</ui-option><ui-option value="l">Large</ui-option></div></ui-select>${btn('more', ' id="tb-m"')}<ui-menu for="tb-m"><ui-menu-item data-k="m1" value="1">One</ui-menu-item><ui-menu-item value="2">Two</ui-menu-item></ui-menu>`));
  const sel = k(el, 'sel');
  sel.focus();
  await keys('ArrowDown');
  eq(sel.getAttribute('aria-expanded'), 'true', 'Down opens the list');
  await keys('ArrowDown', 'ArrowRight');
  await sel.settled;
  eq([focused(), sel.getAttribute('aria-expanded'), sel.value], ['more', 'false', 'm'], 'Right moves on, the list shut, the value kept');
  await keys('ArrowDown'); await wait(50);
  eq(focused(), 'm1', 'Down on a menu button opens its menu');
  await keys('Escape'); await wait(50);
  eq(focused(), 'more', 'Escape comes back to the bar');
  await keys('ArrowRight');
  eq(focused(), 'sel', 'and the arrows move along it again');
});
