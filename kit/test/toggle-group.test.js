// Tests of ui-toggle-group (kit/components/toggle-group), a sibling of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/toggle-group/toggle-group.define.js';
import '../components/toolbar/toolbar.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, wait } from './harness.js';

const ALIGN = [['l', 'Left'], ['c', 'Center'], ['r', 'Right'], ['j', 'Justify']];
const group = (attrs = '', list = ALIGN) => `<ui-toggle-group aria-label="Align"${attrs}>${list.map(([v, t, extra = '']) => `<ui-button value="${v}"${extra}>${t}</ui-button>`).join('')}</ui-toggle-group>`;
const at = (el, v) => el.querySelector(`ui-button[value="${v}"]`);
/** The values whose buttons read aria-pressed="true", and every button's aria-pressed. */
const pressed = (el) => [...el.querySelectorAll('ui-button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('value'));
const flags = (el) => [...el.querySelectorAll('ui-button')].map((b) => b.getAttribute('aria-pressed'));
const focused = () => document.activeElement?.getAttribute('value') ?? null;
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(0); };
const changes = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(JSON.stringify(el.multiple ? el.values : el.value)); }); return log; };
const stops = (el) => [...el.querySelectorAll('ui-button')].filter((b) => b.tabIndex === 0).map((b) => b.getAttribute('value'));
const settle = async (el) => { await el.settled; await wait(0); await el.settled; };

await test('ui-toggle-group: geometry at 10, 14 and 22px: a group of size sm buttons has each one slot tall, its label S / 2 (2M when less, D256) in from each end, one row gap apart (L-114)', async () => {
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8, H = 4 * F - 26, M = (H - S) / 2, gap = Math.max(2 * M, 4);
    const root = await mount(`<div class="scope" style="font-size:${F}px">${group(' value="c"').replace(/<ui-button /g, '<ui-button size="sm" ')}</div>`);
    await wait(30);
    const bs = [...root.querySelectorAll('ui-button')], rects = bs.map((x) => x.getBoundingClientRect());
    const near = (x, y, what) => { if (!(Math.abs(x - y) <= 0.02)) throw new Error(`${F}px: ${what}: expected ${y}, got ${x}`); };
    bs.forEach((b, i) => {
      const range = document.createRange(); range.selectNodeContents(b.firstChild); const tr = range.getBoundingClientRect();
      near(rects[i].height, S, 'a button is one slot');
      near(tr.left - rects[i].left, Math.min(S / 2, 2 * (F - 9)), 'the label starts S / 2 in, or 2M when less');
      near(rects[i].right - tr.right, Math.min(S / 2, 2 * (F - 9)), 'the label ends as far from the edge');
      if (i) near(rects[i].left - rects[i - 1].right, gap, 'the gap');
    });
  }
});

await test('ui-toggle-group: geometry at 10, 14 and 22px: the buttons sit one row gap (2M, at least 4px) apart, each H tall', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2, the row gap max(2M, 4); nothing is read from the element.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, gap = Math.max(2 * M, 4);
    const root = await mount(`<div class="scope" style="font-size:${F}px">${group(' value="c"')}</div>`);
    const [a, b, c] = [...root.querySelectorAll('ui-button')].map((x) => x.getBoundingClientRect());
    const near = (x, y, what) => { if (!(Math.abs(x - y) <= 0.02)) throw new Error(`${F}px: ${what}: expected ${y}, got ${x}`); };
    near(b.left - a.right, gap, 'the gap between the first two');
    near(c.left - b.right, gap, 'the gap between the next two');
    near(a.height, H, 'a button is H');
    near(a.top, b.top, 'one row');
  }
});

await test('ui-toggle-group: single mode: a press presses one alone, a press on the pressed one releases it; aria-pressed on every button', async () => {
  const el = await mount(group(' value="l"'));
  const log = changes(el);
  eq([el.value, el.values, flags(el)], ['l', ['l'], ['true', 'false', 'false', 'false']], 'the value attribute presses Left; every other button reads false');
  await drive([{ click: mid(at(el, 'r')) }]);
  await settle(el);
  eq([el.value, pressed(el), log], ['r', ['r'], ['"r"']], 'a click on Right presses it alone');
  await drive([{ click: mid(at(el, 'r')) }]);
  await settle(el);
  eq([el.value, el.values, pressed(el), flags(el), log], ['', [], [], ['false', 'false', 'false', 'false'], ['"r"', '""']], 'a click on the pressed one releases it: none pressed');
  at(el, 'c').focus();
  await keys('Enter');
  eq([el.value, pressed(el)], ['c', ['c']], 'Enter presses the focused button');
  await keys('ArrowRight', 'Space');
  eq([el.value, pressed(el), log.length], ['r', ['r'], 4], 'Right, then Space presses the next one alone');
});

await test('ui-toggle-group: multiple mode: a press toggles; values in button order', async () => {
  const el = await mount(group(' multiple value="r"'));
  const log = changes(el);
  eq([el.values, pressed(el)], [['r'], ['r']], 'at first: Right');
  await drive([{ click: mid(at(el, 'l')) }]);
  await settle(el);
  eq([el.values, el.value, pressed(el), log], [['l', 'r'], 'l', ['l', 'r'], ['["l","r"]']], 'Left added, in button order');
  at(el, 'r').focus();
  await keys('Space');
  eq([el.values, pressed(el)], [['l'], ['l']], 'Space on Right toggles it off');
  el.values = ['j', 'c', 'zz'];
  await settle(el);
  eq([el.values, pressed(el), log.length], [['c', 'j'], ['c', 'j'], 2], 'a write: button order, an unknown value not read, no event');
});

await test('ui-toggle-group: one tab stop; Right and Left move and wrap, Home and End go to the ends, disabled buttons are skipped', async () => {
  const el = await mount(`<span tabindex="0" id="tg-before"></span>${group('', [['l', 'Left'], ['c', 'Center', ' disabled'], ['r', 'Right'], ['j', 'Justify']])}`.replace(/^/, '<div>') + '</div>');
  const g = el.querySelector('ui-toggle-group');
  eq(stops(g), ['l'], 'one tab stop, the first enabled button');
  el.querySelector('#tg-before').focus();
  await keys('Tab');
  eq(focused(), 'l', 'Tab lands on it');
  await keys('ArrowRight');
  eq([focused(), stops(g)], ['r', ['r']], 'Right skips the disabled Center, and the tab stop follows');
  await keys('ArrowRight', 'ArrowRight');
  eq(focused(), 'l', 'Right past the last wraps to the first');
  await keys('ArrowLeft');
  eq(focused(), 'j', 'Left from the first wraps to the last');
  await keys('Home');
  eq(focused(), 'l', 'Home');
  await keys('End');
  eq(focused(), 'j', 'End');
  await keys('ArrowDown');
  eq(focused(), 'j', 'Down is left alone');
  // The group disabled and enabled again: exactly one tab stop, the one it had.
  g.disabled = true;
  await settle(g);
  eq([stops(g), [...g.querySelectorAll('ui-button')].map((b) => b.hasAttribute('disabled'))], [[], [true, true, true, true]], 'disabled: every button disabled, no tab stop');
  g.disabled = false;
  await settle(g);
  await wait(10);
  eq([stops(g), [...g.querySelectorAll('ui-button')].map((b) => b.hasAttribute('disabled'))], [['j'], [false, true, false, false]], 'enabled again: one tab stop, and only the group\'s own disabled taken off');
  // One button disabled and enabled again (its own tab-stop binding runs then): still exactly one tab stop.
  for (const v of ['l', 'r']) { at(g, v).disabled = true; await settle(g); at(g, v).disabled = false; await settle(g); }
  await wait(10);
  eq(stops(g), ['j'], 'a button disabled and enabled again: still one tab stop');
});

await test('ui-toggle-group: disabled takes no press; a button added while disabled is disabled too', async () => {
  const el = await mount(group(' value="l" disabled'));
  const log = changes(el);
  eq([el.value, pressed(el)], ['l', ['l']], 'at first: Left');
  await drive([{ click: mid(at(el, 'c')) }]);
  at(el, 'r').click();
  eq([el.setValue('r'), el.value, pressed(el), log], [false, 'l', ['l'], []], 'disabled: a click, a script click and setValue change nothing');
  el.insertAdjacentHTML('beforeend', '<ui-button value="x">X</ui-button>');
  await settle(el);
  eq([at(el, 'x').hasAttribute('disabled'), at(el, 'x').getAttribute('aria-pressed')], [true, 'false'], 'a button added while disabled');
  el.disabled = false;
  await settle(el);
  await drive([{ click: mid(at(el, 'x')) }]);
  await settle(el);
  eq([at(el, 'x').hasAttribute('disabled'), el.value, log], [false, 'x', ['"x"']], 'enabled: its disabled is taken off, and a click presses it');
});

await test('ui-toggle-group: a refused beforechange leaves the selection and aria-pressed', async () => {
  const el = await mount(group(' value="l"'));
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => { seen.push([e.detail.key, e.detail.value, e.detail.previous, e.detail.reason]); e.preventDefault(); });
  const log = changes(el);
  await drive([{ click: mid(at(el, 'c')) }]);
  await settle(el);
  eq([seen, el.value, flags(el), log], [[['value', 'c', 'l', 'press']], 'l', ['true', 'false', 'false', 'false'], []], 'single');
  const m = await mount(group(' multiple value="l"'));
  const heard = [];
  m.addEventListener(BEFORECHANGE, (e) => { heard.push([e.detail.key, e.detail.value]); e.preventDefault(); });
  await drive([{ click: mid(at(m, 'r')) }]);
  await settle(m);
  eq([heard, m.values, flags(m)], [[['values', ['l', 'r']]], ['l'], ['true', 'false', 'false', 'false']], 'multiple');
});

await test('ui-toggle-group: buttons added, hidden and removed after connect; a nested group\'s buttons are its own; [hidden] hides it', async () => {
  const el = await mount(group(' value="n"'));
  eq([el.value, pressed(el)], ['', []], 'a value no button has is kept and not read');
  el.insertAdjacentHTML('beforeend', '<ui-button value="n">New</ui-button><div hidden><ui-button value="h">Hidden</ui-button></div><ui-toggle-group aria-label="Inner"><ui-button value="i">Inner</ui-button></ui-toggle-group>');
  await settle(el);
  eq([el.value, pressed(el), el.items().map((i) => i.value), at(el, 'h').hasAttribute('aria-pressed')], ['n', ['n'], ['l', 'c', 'r', 'j', 'n'], false], 'a button that arrives with the kept value is pressed; a hidden one and a nested group\'s are not the group\'s');
  el.disabled = true;
  await settle(el);
  eq([at(el, 'n').hasAttribute('disabled'), at(el, 'i').hasAttribute('disabled')], [true, false], 'disabled: its own buttons, not a nested group\'s');
  el.disabled = false;
  await settle(el);
  at(el, 'n').remove();
  await settle(el);
  eq([el.value, pressed(el)], ['', []], 'the pressed button removed: nothing read');
  const h = await mount(`<div>${group(' hidden')}</div>`);
  eq(h.firstElementChild.getBoundingClientRect().height, 0, '[hidden] draws nothing');
});

await test('ui-toggle-group: multiple mode: a press keeps the kept values whose button is hidden or absent; a script\'s write sets the whole selection', async () => {
  const el = await mount(group(' multiple'));
  el.values = ['l', 'c', 'zz'];
  await settle(el);
  at(el, 'c').hidden = true;
  await settle(el);
  eq(el.values, ['l'], 'Center hidden: it is not read');
  await drive([{ click: mid(at(el, 'r')) }]);
  await settle(el);
  eq(el.values, ['l', 'r'], 'a press on Right');
  at(el, 'c').hidden = false;
  el.insertAdjacentHTML('beforeend', '<ui-button value="zz">Zed</ui-button>');
  await settle(el);
  eq([el.values, pressed(el)], [['l', 'c', 'r', 'zz'], ['l', 'c', 'r', 'zz']], 'unhidden and arrived: the hidden and the absent value were kept');
  at(el, 'c').hidden = true;
  await settle(el);
  el.setValues(['j']);
  await settle(el);
  at(el, 'c').hidden = false;
  await settle(el);
  eq(el.values, ['j'], 'setValues writes the drawn buttons only');
});

await test('ui-toggle-group: the value attribute, set again, replaces what a write chose', async () => {
  const el = await mount(group(' value="l"'));
  el.value = 'c';
  await settle(el);
  eq(el.value, 'c', 'a write');
  el.setAttribute('value', 'r');
  await settle(el);
  eq([el.value, pressed(el)], ['r', ['r']], 'the attribute changed: it names the value again');
});

await test('ui-toggle-group: a button with no text and no value reads its aria-label as its value', async () => {
  const el = await mount(`<ui-toggle-group aria-label="Style" multiple><ui-button aria-label="Bold"></ui-button><ui-button aria-label="Italic"></ui-button></ui-toggle-group>`);
  const [, i] = el.querySelectorAll('ui-button');
  eq([el.items().map((x) => x.value), flags(el)], [['Bold', 'Italic'], ['false', 'false']], 'values from the labels');
  await drive([{ click: mid(i) }]);
  await settle(el);
  eq([el.values, flags(el)], [['Italic'], ['false', 'true']], 'a press on Italic presses it alone, not Bold with it');
  eq([el.setValues(['bold']), el.values], [true, ['Bold']], 'setValues finds a button by its label, ignoring case');
});

// L-025: a button hidden by a style or inside [inert], which the group's `buttons` still lists, is not the tab stop.
await test('ui-toggle-group: a first button hidden by display: none, visibility: hidden or an inert ancestor is not the tab stop', async () => {
  for (const [how, wrap] of [['display: none', (b) => b.replace('<ui-button', '<ui-button style="display:none"')], ['visibility: hidden', (b) => b.replace('<ui-button', '<ui-button style="visibility:hidden"')], ['inert', (b) => `<span inert>${b}</span>`]]) {
    const markup = group().replace(/<ui-button value="l">Left<\/ui-button>/, (b) => wrap(b));
    const el = await mount(`<div>${markup}</div>`);
    const g = el.querySelector('ui-toggle-group');
    await settle(g);
    eq(stops(g), ['c'], `${how}: the first drawn button is the stop`);
  }
});

await test('ui-toggle-group: orientation vertical: a column one row gap apart, as wide as its widest button; Down and Up move, Right and Left do not, and a change is followed both ways; no aria-orientation', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px">${group(' orientation="vertical"')}<i style="display:block;width:var(--control-row-gap)"></i></div>`), el = /** @type {any} */ (root.firstElementChild);
    await settle(el);
    const rects = [...el.children].map((b) => b.getBoundingClientRect()), gap = root.lastElementChild.getBoundingClientRect().width;
    for (let i = 1; i < rects.length; i++) eq([Math.abs(rects[i].top - rects[i - 1].bottom - gap) < 0.02, Math.abs(rects[i].left - rects[0].left) < 0.02, Math.abs(rects[i].width - rects[0].width) < 0.02], [true, true, true], `${F}px: button ${i}: under the one before, one gap, the same edge and width`);
    eq(el.getBoundingClientRect().width < root.getBoundingClientRect().width / 2, true, `${F}px: no wider than its buttons`);
  }
  const el = /** @type {any} */ (await mount(group(' orientation="vertical"')));
  await settle(el);
  eq([el.internals.ariaOrientation, el.hasAttribute('aria-orientation')], [null, false], 'role group has none');
  at(el, 'l').focus();
  await keys('ArrowRight'); eq(focused(), 'l', 'Right does nothing');
  await keys('ArrowLeft'); eq(focused(), 'l', 'nor Left');
  await keys('ArrowDown'); eq([focused(), stops(el)], ['c', ['c']], 'Down: the next, with the one tab stop');
  await keys('ArrowUp', 'ArrowUp'); eq(focused(), 'j', 'Up twice: wraps to the last');
  el.orientation = 'horizontal';
  await settle(el);
  eq([stops(el).length, getComputedStyle(el).flexDirection], [1, 'row'], 'made a row: one tab stop');
  await keys('ArrowUp'); eq(focused(), 'j', 'Up does nothing now');
  await keys('ArrowLeft'); eq(focused(), 'r', 'Left moves once: no second behaviour is left');
  el.orientation = 'vertical';
  await settle(el);
  await keys('ArrowDown'); eq(focused(), 'j', 'and a column again');
});

await test('ui-toggle-group: orientation vertical inside a ui-toolbar: the keys and the one tab stop stay the toolbar\'s, also when it changes', async () => {
  const bar = await mount(`<ui-toolbar aria-label="Bar"><ui-button value="first">First</ui-button>${group(' orientation="vertical"')}<ui-button value="last">Last</ui-button></ui-toolbar>`), el = /** @type {any} */ (bar.querySelector('ui-toggle-group'));
  await settle(el);
  eq(stops(bar), ['first'], 'one tab stop for the whole bar');
  at(bar, 'l').focus();
  await keys('ArrowDown'); eq(focused(), 'l', 'Down is not the group\'s');
  await keys('ArrowRight'); eq([focused(), stops(bar)], ['c', ['c']], 'Right is the toolbar\'s');
  el.orientation = 'horizontal'; await settle(el); el.orientation = 'vertical'; await settle(el);
  await keys('ArrowDown'); eq([focused(), stops(bar)], ['c', ['c']], 'and after a change still');
});
