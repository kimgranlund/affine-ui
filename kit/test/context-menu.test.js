// Tests of ui-context-menu (kit/components/context-menu): a sibling of the F2 pilot in docs/loops/parity/plan.md. The keymap rows of its manifest are
// run by the conformance lines; these add the placement at the pointer and at the target, the viewport's four corners, focus back on the target, the
// press-held order of macOS and the guards. The check's drive has no right button: a right click is a trusted press and release (or a click) around a
// dispatched contextmenu, in the order each platform fires them.
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/context-menu/context-menu.define.js';
import { eq, test, mount, drive, mid, press, task, near, token, frames, wait } from './harness.js';

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); await frames(); };
const shown = (m) => m.matches(':popover-open');
const vw = () => document.documentElement.clientWidth, vh = () => document.documentElement.clientHeight;
const inside = (m) => { const b = r(m); return b.left >= -0.02 && b.top >= -0.02 && b.right <= vw() + 0.02 && b.bottom <= vh() + 0.02; };
/** A contextmenu as the platform fires it at a point: `buttons` 2 while the button is held (macOS, at the press), 0 after the release (Windows). */
const menuEvent = (el, [x, y], buttons = 0) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 2, buttons }));

const ctx = (f = 14, style = 'margin:40px;width:160px;height:60px') => `<div class="scope" id="w" style="font-size:${f}px"><ui-button id="other">Other</ui-button>
  <ui-context-menu id="c"><div id="t" data-part="target" style="${style}">Canvas</div><ui-menu id="m"><ui-menu-item id="cut" value="cut">Cut</ui-menu-item><ui-menu-item id="copy" value="copy">Copy</ui-menu-item><ui-menu-item id="paste" value="paste">Paste</ui-menu-item></ui-menu></ui-context-menu>
  <span id="after" tabindex="0">After</span></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-context-menu: geometry at 10, 14 and 22px (${f}px): Shift+F10 opens the menu with its start corner at the target's start edge and bottom; the menu's padding, border and rows are ui-menu's`, async () => {
    const w = await mount(ctx(f));
    const m = $('m'), t = $('t');
    eq(shown(m), false, 'shut first');
    t.focus();
    await press('Shift+F10');
    await settle(w);
    eq([shown(m), m.matches(':state(point)'), document.activeElement.id], [true, true, 'cut'], 'open at a point, on Cut');
    near(r(m).left, r(t).left, 'the target\'s start edge');
    near(r(m).top, r(t).bottom, 'the target\'s bottom');
    near(parseFloat(getComputedStyle(m).paddingTop), token(w, '--control-inset'), 'the menu\'s padding');
    near(r($('cut')).height, token(w, '--control-height'), 'a row one control tall');
    near(r($('cut')).top, r(m).top + token(w, '--control-border') + token(w, '--control-inset'), 'the first row inside the border and the padding');
    await press('Escape');
    await settle(w);
  });
}

await test('ui-context-menu: the target gets a tab stop and draws the focus ring; one the author wrote is kept, and a target added later gets one', async () => {
  let w = await mount(ctx());
  eq($('t').getAttribute('tabindex'), '0', 'tabindex 0 on the target');
  $('other').focus();
  await press('Tab');
  await settle(w);
  eq([document.activeElement.id, getComputedStyle($('t')).outlineStyle], ['t', 'solid'], 'Tab reaches the target, which draws the ring');
  $('c').hidden = true;
  eq(getComputedStyle($('c')).display, 'none', 'a hidden context menu is not drawn');
  $('c').hidden = false;
  w = await mount(`<ui-context-menu id="c"><div id="t" data-part="target" tabindex="-1">Canvas</div><ui-menu id="m"><ui-menu-item>Cut</ui-menu-item></ui-menu></ui-context-menu>`);
  eq($('t').getAttribute('tabindex'), '-1', 'the author\'s tabindex is kept');
  const fresh = Object.assign(document.createElement('div'), { id: 't2', textContent: 'New' });
  fresh.dataset.part = 'target';
  $('t').replaceWith(fresh);
  await settle(w);
  eq(fresh.getAttribute('tabindex'), '0', 'a replaced target gets one');
  menuEvent(fresh, mid(fresh));
  await settle(w);
  eq([shown($('m')), document.activeElement.closest('ui-menu')?.id], [true, 'm'], 'the replaced target opens the menu, focus in it');
  await press('Escape');
  await settle(w);
  eq(document.activeElement.id, 't2', 'and Escape gives focus to the new target');
});

await test('ui-context-menu: a right click after the release opens the menu at the pointer, prevented; Escape puts focus on the target, not on what held it before', async () => {
  const w = await mount(ctx());
  const m = $('m'), t = $('t');
  $('other').focus();
  const at = [Math.round(r(t).left + 30), Math.round(r(t).top + 20)];
  await drive([{ click: at }]);
  $('other').focus();
  const went = menuEvent(t, at, 0);
  await settle(w);
  eq([went, shown(m), Math.round(r(m).left), Math.round(r(m).top), document.activeElement.id], [false, true, at[0], at[1], 'cut'], 'prevented, open at the pointer, on Cut');
  await press('Escape');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 't'], 'Escape: shut, focus on the target, not on Other');
  menuEvent(t, at, 0);
  await settle(w);
  await drive([{ click: mid($('copy')) }]);
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 't'], 'an item\'s click: shut, focus on the target');
  menuEvent(t, at, 0);
  await settle(w);
  await press('Tab');
  await settle(w);
  eq([shown(m), document.activeElement.id], [false, 'after'], 'Tab: shut, focus moves on from the target');
});

// Chromium and WebKit on macOS fire a trusted contextmenu for a Control+click, at the press, with the button held (measured: pointerdown, contextmenu with
// buttons 1, pointerup). Firefox fires none for it, and no engine does on Linux or Windows, where Control+click is a plain click (L-397, D196): there the press and
// release are trusted and the contextmenu between them is dispatched, the same order the engines that make one use.
const trustedPress = !/Firefox/.test(navigator.userAgent) && /Mac/.test(navigator.platform);
await test(`ui-context-menu: a right click with the button held (macOS order; ${trustedPress ? 'a trusted Control+click' : 'a trusted press and release around a dispatched contextmenu'}) opens after the release at the press's point, and stays open, at the viewport's four corners`, async () => {
  const w = await mount(ctx(14, 'position:fixed;inset:0'));
  const m = $('m'), t = $('t');
  const W = vw(), H = vh();
  const heard = [];
  t.addEventListener('contextmenu', (e) => heard.push(e.isTrusted));
  for (const [x, y, name] of [[4, 4, 'top left'], [W - 4, 4, 'top right'], [4, H - 4, 'bottom left'], [W - 4, H - 4, 'bottom right']]) {
    eq(shown(m), false, `${name}: shut first`);
    if (trustedPress) await drive([{ keydown: 'Control' }, { click: [x, y] }, { keyup: 'Control' }]);
    else {
      await drive([{ down: [x, y] }]);
      menuEvent(t, [x, y], 2);
      await task();
      eq(shown(m), false, `${name}: not open while the button is held`);
      await drive([{ up: [x, y] }]);
    }
    await settle(w);
    eq([shown(m), inside(m), document.activeElement.closest('ui-menu')?.id], [true, true, 'm'], `${name}: open after the release, inside the viewport, focus in it`);
    eq([Math.abs(r(m)[x < W / 2 ? 'left' : 'right'] - x) <= 4, Math.abs(r(m)[y < H / 2 ? 'top' : 'bottom'] - y) <= 4], [true, true], `${name}: its near side and edge at the pointer, within 4px`);
    await press('Escape');
    await settle(w);
    eq([shown(m), document.activeElement.id], [false, 't'], `${name}: Escape, focus on the target`);
  }
  eq(heard, [trustedPress, trustedPress, trustedPress, trustedPress], 'each contextmenu trusted where the engine makes one');
});

await test('ui-context-menu: Shift+F10 opens it inside the viewport with the target at each of the four corners', async () => {
  const w = await mount(ctx(14, 'position:fixed;width:60px;height:30px'));
  const m = $('m'), t = $('t');
  for (const [pos, name] of [['top:0;left:0', 'top left'], ['top:0;right:0', 'top right'], ['bottom:0;left:0', 'bottom left'], ['bottom:0;right:0', 'bottom right']]) {
    t.style.cssText = `position:fixed;width:60px;height:30px;${pos}`;
    t.focus();
    await press('Shift+F10');
    await settle(w);
    eq([shown(m), inside(m), document.activeElement.id], [true, true, 'cut'], `${name}: open inside the viewport, on Cut`);
    await press('Escape');
    await settle(w);
    eq([shown(m), document.activeElement.id], [false, 't'], `${name}: Escape, focus on the target`);
  }
});

await test('ui-context-menu: a contextmenu the browser makes from Shift+F10 in the same task does not move the menu; one already prevented opens nothing', async () => {
  const w = await mount(ctx());
  const m = $('m'), t = $('t');
  const echo = (e) => { if (e.key === 'F10' && e.shiftKey) menuEvent(t, mid(t)); };
  window.addEventListener('keydown', echo);
  try {
    t.focus();
    await press('Shift+F10');
    await settle(w);
  } finally { window.removeEventListener('keydown', echo); }
  eq([shown(m), Math.round(r(m).top)], [true, Math.round(r(t).bottom)], 'still at the target\'s bottom, not at the echo\'s point');
  await press('Escape');
  await settle(w);
  t.addEventListener('contextmenu', (e) => e.preventDefault(), { once: true });
  menuEvent(t, mid(t));
  await settle(w);
  eq(shown(m), false, 'prevented on the target first: shut');
});


// L-044: under rtl the menu runs to the left of its point, as a right-to-left platform's context menu does: a right click puts its right edge at the
// pointer, Shift+F10 its right edge at the target's right (start) edge, both inside the viewport.
await test('ui-context-menu: under dir=rtl a right click opens the menu with its right edge at the pointer, and Shift+F10 with its right edge at the target\'s start (right) edge and its top at its bottom', async () => {
  const w = await mount(`<div dir="rtl">${ctx(14, 'margin:40px 300px;width:160px;height:60px')}</div>`);
  const m = $('m'), t = $('t');
  const at = [Math.round(r(t).left + 120), Math.round(r(t).top + 20)];
  await drive([{ click: at }]);
  menuEvent(t, at, 0);
  await settle(w);
  eq([shown(m), Math.round(r(m).top), inside(m)], [true, at[1], true], 'open at the pointer, inside the viewport');
  near(r(m).right, at[0], 'its right edge at the pointer');
  await press('Escape');
  await settle(w);
  t.focus();
  await press('Shift+F10');
  await settle(w);
  eq([shown(m), document.activeElement.id], [true, 'cut'], 'Shift+F10 opens it on Cut');
  near(r(m).right, r(t).right, 'its right edge at the target\'s start edge');
  near(r(m).top, r(t).bottom, 'its top at the target\'s bottom');
  await press('Escape');
  await settle(w);
});

await test('ui-context-menu: disabled leaves contextmenu and Shift+F10 to the browser, closes an open menu, drops one waiting for its release, and takes back only the tabindex it wrote', async () => {
  const w = await mount(ctx());
  const c = /** @type {any} */ ($('c')), m = $('m'), t = $('t');
  const prevented = [];
  w.addEventListener('contextmenu', (e) => prevented.push(e.defaultPrevented));
  w.addEventListener('keydown', (e) => { if (e.key === 'F10') { prevented.push(e.defaultPrevented); e.preventDefault(); } }); // read, then kept from the browser under the test
  eq(t.getAttribute('tabindex'), '0', 'first: the element\'s tab stop');
  menuEvent(t, mid(t));
  await settle(w);
  eq([shown(m), prevented.splice(0)], [true, [true]], 'first: it opens, the event prevented');
  c.disabled = true;
  await settle(w);
  eq([shown(m), document.activeElement === t], [false, true], 'disabled: the open menu closes and the target keeps the focus it got back');
  t.blur();
  eq(t.hasAttribute('tabindex'), false, 'the tabindex goes when focus does');
  menuEvent(t, mid(t));
  t.tabIndex = -1; t.focus(); // a page's own tabindex: the key reaches the target
  await press('Shift+F10');
  await settle(w);
  eq([shown(m), prevented.splice(0)], [false, [false, false]], 'a contextmenu and Shift+F10 are not prevented and open nothing');
  c.disabled = false;
  await settle(w);
  eq(t.getAttribute('tabindex'), '-1', 'enabled: the page\'s tabindex stays');
  c.disabled = true;
  await settle(w);
  eq(t.getAttribute('tabindex'), '-1', 'and disabled again, still');
  t.removeAttribute('tabindex');
  c.disabled = false;
  await settle(w);
  eq(t.getAttribute('tabindex'), '0', 'with none, enabled writes the tab stop again');
  // macOS: the event at the press, the button still held. Disabled before the release: nothing opens after it.
  await drive([{ down: mid(t) }]);
  menuEvent(t, mid(t), 2);
  c.disabled = true;
  await drive([{ up: mid(t) }]);
  await settle(w);
  eq(shown(m), false, 'one waiting for the release does not open');
});

await test('ui-context-menu: disabled from the start: no tabindex on its target, nor on one put in later; the author\'s stays', async () => {
  const w = await mount('<div><ui-context-menu id="c" disabled><div id="t" data-part="target">Canvas</div><ui-menu><ui-menu-item>Cut</ui-menu-item></ui-menu></ui-context-menu>'
    + '<ui-context-menu id="own" disabled><div data-part="target" tabindex="0">Layer</div><ui-menu><ui-menu-item>Cut</ui-menu-item></ui-menu></ui-context-menu></div>');
  await settle(w);
  const c = /** @type {any} */ ($('c')), own = $('own').firstElementChild;
  eq([$('t').hasAttribute('tabindex'), own.getAttribute('tabindex')], [false, '0'], 'none written; the author\'s kept');
  const next = Object.assign(document.createElement('div'), { textContent: 'Other' });
  next.dataset.part = 'target';
  $('t').replaceWith(next);
  await settle(w);
  eq(next.hasAttribute('tabindex'), false, 'a target put in while disabled gets none');
  c.disabled = false;
  await settle(w);
  eq(next.getAttribute('tabindex'), '0', 'enabled: it gets one');
});

// A long press with touch or pen. The drive has a mouse only, so the finger is dispatched.
const finger = (el, type, [x, y], more = {}) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 71, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1, clientX: x, clientY: y, ...more }));
const at = () => { const b = r($('t')); return [Math.round(b.left + 30), Math.round(b.top + 20)]; };
/** Past the 700 ms a long press takes. */
const hold = () => wait(850);
const opens = (m) => { const log = []; m.addEventListener('toggle', (e) => log.push(e.newState)); return log; };

await test('ui-context-menu: a long press of about 700 ms with touch or pen opens it at the finger; not sooner, and not with a mouse', async () => {
  for (const pointerType of ['touch', 'pen']) {
    const w = await mount(ctx());
    const m = $('m'), t = $('t'), [x, y] = at();
    finger(t, 'pointerdown', [x, y], { pointerType });
    await wait(400);
    eq(shown(m), false, `${pointerType}: not yet at 400 ms`);
    await wait(450);
    await settle(w);
    eq([shown(m), Math.round(r(m).left), Math.round(r(m).top), document.activeElement.id], [true, x, y, 'cut'], `${pointerType}: open at the finger, on Cut`);
    finger(t, 'pointerup', [x, y], { pointerType });
    await press('Escape');
    await settle(w);
    eq(document.activeElement.id, 't', `${pointerType}: Escape, focus on the target`);
  }
  await mount(ctx());
  finger($('t'), 'pointerdown', at(), { pointerType: 'mouse' });
  await hold();
  eq(shown($('m')), false, 'a held mouse opens nothing');
});

for (const [what, then, stays] of [
  ['a finger that moves a little', (t, [x, y]) => finger(t, 'pointermove', [x + 4, y + 3]), true],
  ['a move beyond a small distance', (t, [x, y]) => finger(t, 'pointermove', [x + 14, y]), false],
  ['lifting early', (t, p) => finger(t, 'pointerup', p), false],
  ['a cancelled pointer', (t, p) => finger(t, 'pointercancel', p), false],
  ['a scroll', () => document.dispatchEvent(new Event('scroll')), false],
  ['a second finger', (t, [x, y]) => finger($('other'), 'pointerdown', [x, y], { pointerId: 72, isPrimary: false }), false],
]) {
  await test(`ui-context-menu: long press: ${what} ${stays ? 'still opens it' : 'cancels it'}`, async () => {
    const w = await mount(ctx());
    const t = $('t'), p = at();
    // First the same press undisturbed: it opens, so what follows is the disturbance's doing.
    finger(t, 'pointerdown', p);
    await hold();
    await settle(w);
    eq(shown($('m')), true, 'a plain long press opens');
    finger(t, 'pointerup', p);
    await press('Escape');
    await settle(w);
    finger(t, 'pointerdown', p);
    await wait(100);
    then(t, p);
    await hold();
    await settle(w);
    eq(shown($('m')), stays, what);
    finger(t, 'pointerup', p);
  });
}

await test('ui-context-menu: long press and a real contextmenu never open it twice, whichever comes first', async () => {
  let w = await mount(ctx());
  let m = $('m'), t = $('t'), [x, y] = at(), log = opens(m);
  finger(t, 'pointerdown', [x, y]);
  await wait(100);
  eq(menuEvent(t, [x + 5, y], 0), false, 'the platform\'s is taken');
  await hold();
  await settle(w);
  eq([log, Math.round(r(m).left)], [['open'], x + 5], 'opened once, by the event');
  finger(t, 'pointerup', [x, y]);
  w = await mount(ctx());
  m = $('m'); t = $('t'); [x, y] = at(); log = opens(m);
  finger(t, 'pointerdown', [x, y]);
  await hold();
  await settle(w);
  eq([shown(m), log], [true, ['open']], 'opened by the press');
  eq(menuEvent(t, [x + 25, y], 0), false, 'a late contextmenu is prevented');
  eq(menuEvent(m, [x + 25, y], 0), false, 'also one on the menu now under the finger');
  await settle(w);
  eq([log, Math.round(r(m).left)], [['open'], x], 'and opens nothing again');
  finger(t, 'pointerup', [x, y]);
});

await test('ui-context-menu: the click after a long press does not reach what is under the finger, the next tap does; a short press clicks', async () => {
  const w = await mount(ctx(14, 'margin:40px;width:200px;height:80px'));
  const t = $('t'), m = $('m');
  t.innerHTML = '<button type="button" id="in">Press</button>';
  const inner = $('in'), heard = [];
  inner.addEventListener('click', () => heard.push('in'));
  $('cut').addEventListener('click', () => heard.push('cut'));
  finger(inner, 'pointerdown', mid(inner));
  finger(inner, 'pointerup', mid(inner));
  inner.click();
  eq(heard.splice(0), ['in'], 'a tap clicks');
  finger(inner, 'pointerdown', mid(inner));
  await hold();
  await settle(w);
  eq(shown(m), true, 'open');
  finger(inner, 'pointerup', mid(inner));
  inner.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  eq([heard.splice(0), shown(m)], [[], true], 'the release\'s click is swallowed');
  await drive([{ click: mid($('cut')) }]);
  await settle(w);
  eq([heard, shown(m)], [['cut'], false], 'the next tap picks an item');
});

await test('ui-context-menu: it stays open after the finger lifts: the release does not light-dismiss it', async () => {
  const w = await mount(ctx());
  const m = $('m'), t = $('t'), p = at();
  let id;
  t.addEventListener('pointerdown', (e) => { if (e.isTrusted) id = e.pointerId; });
  await drive([{ down: p }]);
  finger(t, 'pointerdown', p, { pointerId: id });
  await hold();
  await settle(w);
  eq(shown(m), true, 'open while held');
  await drive([{ up: p }]);
  await settle(w);
  eq(shown(m), true, 'still open after the release');
  await press('Escape');
});

await test('ui-context-menu: long press: disabled opens nothing, also when it is disabled while the finger is down; selection is held off only while it applies', async () => {
  const w = await mount(ctx());
  const c = /** @type {any} */ ($('c')), m = $('m'), t = $('t'), p = at();
  const selects = () => { const e = new Event('selectstart', { bubbles: true, cancelable: true }); t.dispatchEvent(e); return !e.defaultPrevented; };
  eq(selects(), true, 'no press: selection is the page\'s');
  finger(t, 'pointerdown', p);
  eq(selects(), false, 'a touch press: no selection starts');
  c.disabled = true;
  await hold();
  eq([shown(m), selects()], [false, true], 'disabled while held: nothing opens, selection free');
  finger(t, 'pointerup', p);
  finger(t, 'pointerdown', p);
  await hold();
  await settle(w);
  eq([shown(m), selects()], [false, true], 'disabled: a long press is the browser\'s');
  const sheet = [...document.styleSheets].find((k) => k.href?.endsWith('context-menu.css'));
  const coarse = [...sheet.cssRules[0].cssRules].filter((x) => x.media?.mediaText.includes('coarse')).flatMap((x) => [...x.cssRules]);
  eq(coarse.filter((x) => t.matches(x.selectorText)), [], 'disabled: no rule holds selection off the target');
});

await test('ui-context-menu: long press on a nested one opens the inner menu only', async () => {
  const w = await mount('<ui-context-menu><div id="t" data-part="target" style="margin:40px;width:240px;height:120px"><ui-context-menu><div id="it" data-part="target" style="width:80px;height:40px">In</div><ui-menu id="im"><ui-menu-item>Inner</ui-menu-item></ui-menu></ui-context-menu></div><ui-menu id="m"><ui-menu-item>Outer</ui-menu-item></ui-menu></ui-context-menu>');
  const inner = $('it'), log = opens($('m'));
  finger(inner, 'pointerdown', mid(inner));
  await hold();
  await settle(w);
  eq([shown($('im')), shown($('m')), log], [true, false, []], 'the inner one alone');
  finger(inner, 'pointerup', mid(inner));
});

/** A field of each kind the platform's long press belongs to, and plain text. */
const FIELDS = '<span id="plain">Some text</span><input id="f-input" value="abc"><textarea id="f-area">abc</textarea><select id="f-select"><option>a</option></select><div id="f-edit" contenteditable="true"><b id="f-deep">abc</b></div><ui-input id="f-kit" aria-label="Name" value="abc"></ui-input>';
const IN_FIELDS = ['f-input', 'f-area', 'f-select', 'f-deep', 'f-kit'];
const withFields = async () => { const w = await mount(ctx(14, 'margin:40px;width:320px')); $('t').innerHTML = FIELDS; await settle(w); return w; };
const selects = (el) => { const e = new Event('selectstart', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return !e.defaultPrevented; };

await test('ui-context-menu: a pen press leaves selection and the caret alone, in text and in a field; a finger\'s holds selection off in text', async () => {
  const w = await withFields();
  const m = $('m');
  for (const id of ['plain', 'f-input', 'f-deep']) {
    const el = $(id);
    finger(el, 'pointerdown', mid(el), { pointerType: 'pen' });
    eq(selects(el), true, `pen in ${id}: selection starts`);
    finger(el, 'pointerup', mid(el), { pointerType: 'pen' });
  }
  const el = $('plain');
  finger(el, 'pointerdown', mid(el));
  eq(selects(el), false, 'a finger on text: none');
  finger(el, 'pointerup', mid(el));
  finger($('f-input'), 'pointerdown', mid($('f-input')), { pointerType: 'pen' });
  await hold();
  await settle(w);
  eq(shown(m), true, 'a pen\'s long press in a field still opens');
  finger($('f-input'), 'pointerup', mid($('f-input')), { pointerType: 'pen' });
  await press('Escape');
});

await test('ui-context-menu: a finger\'s long press in something editable is the platform\'s: no menu, selection starts; a contextmenu there still opens it', async () => {
  const w = await withFields();
  const m = $('m');
  for (const id of IN_FIELDS) {
    const el = $(id);
    finger(el, 'pointerdown', mid(el));
    eq(selects(el), true, `${id}: selection starts`);
    await hold();
    await settle(w);
    eq(shown(m), false, `${id}: nothing opened`);
    finger(el, 'pointerup', mid(el));
  }
  const el = $('f-input');
  eq(menuEvent(el, mid(el), 0), false, 'the platform\'s contextmenu is taken');
  await settle(w);
  eq(shown(m), true, 'and opens the menu');
  await press('Escape');
});

await test('ui-context-menu: a finger\'s long press on an input with no text in it, and on a part of an editor marked not editable, opens the menu', async () => {
  const w = await mount(ctx(14, 'margin:40px;width:320px'));
  $('t').innerHTML = '<input id="f-check" type="checkbox"><input id="f-button" type="button" value="Go"><input id="f-range" type="range"><div contenteditable="true">abc <b id="f-island" contenteditable="false">chip</b></div>';
  await settle(w);
  for (const id of ['f-check', 'f-button', 'f-range', 'f-island']) {
    const el = $(id);
    finger(el, 'pointerdown', mid(el));
    await hold();
    await settle(w);
    eq(shown($('m')), true, `${id}: opened`);
    finger(el, 'pointerup', mid(el));
    await press('Escape');
    await settle(w);
  }
});

await test('ui-context-menu: where the pointer is a finger, text in the target is not selectable and a field in it is', async () => {
  await withFields();
  const sheet = [...document.styleSheets].find((k) => k.href?.endsWith('context-menu.css'));
  const coarse = [...sheet.cssRules[0].cssRules].filter((x) => x.media?.mediaText.includes('coarse')).flatMap((x) => [...x.cssRules]);
  const said = (el) => coarse.filter((x) => el.matches(x.selectorText)).map((x) => x.style.userSelect || x.style.webkitUserSelect).at(-1) ?? 'unsaid';
  eq([said($('t')), ...['f-input', 'f-area', 'f-select', 'f-edit', 'f-kit'].map((id) => said($(id)))], ['none', 'text', 'text', 'text', 'text', 'text'], 'the target none; each field text');
  for (const author of ['<textarea id="t" data-part="target">abc</textarea>', '<div id="t" data-part="target" contenteditable="true">abc</div>']) {
    await mount(`<ui-context-menu>${author}<ui-menu><ui-menu-item>Cut</ui-menu-item></ui-menu></ui-context-menu>`);
    eq(said($('t')), 'unsaid', 'a target that is itself editable is left alone');
  }
});
