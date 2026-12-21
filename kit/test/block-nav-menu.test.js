// Tests of <block-nav-menu> (kit/blocks/nav-menu), lane L11 of docs/loops/parity/plan.md: the APG disclosure navigation menu.
// Trusted keys and presses through drive(). Each fixture has three disclosures, one of them in a hidden item, so a path that lands on
// the wrong one shows. A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/nav-menu/nav-menu.define.js';
import { stage, eq, test, mount, drive, press, wait, mid, pageSheets, until } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/disclosure/disclosure.css', '../patterns/dialog/dialog.css', '../blocks/nav-menu/nav-menu.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

// Safari's Tab skips native links and buttons unless its setting is on, and Playwright's WebKit is Safari's default: there Option+Tab reaches them, so `tab` presses that.
const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent);
const tab = (shift = false) => press(`${webkit ? 'Alt+' : ''}${shift ? 'Shift+' : ''}Tab`);
const item = (id, label, links, { open = false, hidden = false, summary = 'button' } = {}) => `<li${hidden ? ' hidden' : ''}><ui-disclosure id="d-${id}"${open ? ' open' : ''}>`
  + (summary === 'button' ? `<button data-part="summary" type="button" id="s-${id}">${label}</button>` : `<span data-part="summary" id="s-${id}">${label}</span>`)
  + `<ul data-part="panel">${links.map((l) => `<li><a href="#${id}-${l}" id="a-${id}-${l}"${l === 'two' && id === 'prod' ? ' aria-current="page"' : ''}>${l}</a></li>`).join('')}</ul></ui-disclosure></li>`;
const menu = (opts = {}) => `<block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#home" id="home">Home</a></li>${item('prod', 'Products', ['one', 'two', 'three'], opts.prod)}${item('co', 'Company', ['about', 'jobs'], opts.co)}`
  + `${item('hid', 'Hidden', ['x'], { hidden: true, ...opts.hid })}<li><a href="#last" id="last">Last</a></li></ul></block-nav-menu>`;
const fixture = async (opts = {}) => {
  const w = await mount(`<div class="scope" style="font-size:14px"><button id="before" type="button">Before</button>${menu(opts)}<button id="after" type="button">After</button></div>`);
  const f = { w, nm: w.querySelector('#nm') };
  const d = (id) => w.querySelector(`#d-${id}`);
  Object.assign(f, { d, s: (id) => w.querySelector(`#s-${id}`), open: () => [...w.querySelectorAll('ui-disclosure')].filter((x) => x.hasAttribute('open') && !x.closest('[hidden]')).map((x) => x.id.slice(2)) });
  return f;
};
const where = () => document.activeElement?.id ?? document.activeElement?.localName;
const settle = async () => { await settled(); await wait(0); await settled(); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** Every link a Tab can reach inside the block: drawn, and not tabindex -1. */
const stops = (f) => [...f.nm.querySelectorAll('a[href], button')].filter((e) => e.getClientRects().length && e.tabIndex >= 0).map((e) => e.id);

await test('block-nav-menu: geometry at 10, 14 and 22px: links are one control tall, the panel opens one margin under its item, the current link is tinted, no shadow', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px">${menu({ prod: { open: true } })}</div>`);
    const nm = w.querySelector('#nm'), H = token(w, '--control-height'), M = token(w, '--control-margin');
    near(nm.querySelector('#home').getBoundingClientRect().height, H, `${F}px: a link is H tall`);
    const li = nm.querySelector('#d-prod').parentElement, panel = nm.querySelector('#d-prod > [data-part="panel"]');
    near(panel.getBoundingClientRect().top - nm.querySelector('#s-prod').getBoundingClientRect().bottom, M, `${F}px: the panel is one margin under the summary`);
    eq(getComputedStyle(panel).boxShadow, 'none', `${F}px: no shadow`);
    const cur = nm.querySelector('#a-prod-two'), other = nm.querySelector('#a-prod-one');
    eq([getComputedStyle(cur).fontWeight, getComputedStyle(other).fontWeight, getComputedStyle(cur).backgroundColor !== getComputedStyle(other).backgroundColor], ['600', '400', true], `${F}px: aria-current="page" is heavier and tinted`);
    eq(li.getBoundingClientRect().bottom <= panel.getBoundingClientRect().top, true, `${F}px: the panel is below its item`);
  }
});

await test('block-nav-menu: a link in a panel nests its corner in the panel\'s (D167: radius less padding and border, at least half the radius and the inset); a bar link keeps the control radius, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px">${menu({ prod: { open: true } })}</div>`);
    const nm = w.querySelector('#nm'), panel = nm.querySelector('#d-prod > [data-part="panel"]');
    const px = (v) => parseFloat(v);
    const ps = getComputedStyle(panel), cur = getComputedStyle(nm.querySelector('#a-prod-two'));
    const R = px(ps.borderTopLeftRadius), inset = px(ps.paddingTop) + px(ps.borderTopWidth), want = Math.min(R, Math.max(R / 2, R - inset, inset)); // D167
    near(px(cur.borderTopLeftRadius), want, `${F}px: the panel link's corner is the panel's by D167`);
    eq(want < px(ps.borderTopLeftRadius), true, `${F}px: the link's corner is tighter than the panel's`);
    near(px(getComputedStyle(nm.querySelector('#home')).borderTopLeftRadius), token(w, '--radius-control'), `${F}px: a bar link keeps the control radius`);
  }
});

await test('block-nav-menu: a closed panel is not drawn and its links are not Tab stops; Tab visits the links and the buttons', async () => {
  const f = await fixture();
  eq(stops(f), ['home', 's-prod', 's-co', 'last'], 'closed: the links and buttons of the bar only; the hidden item has none');
  f.w.querySelector('#before').focus();
  const seen = [];
  for (let i = 0; i < 4; i++) { await tab(); seen.push(where()); }
  eq(seen, ['home', 's-prod', 's-co', 'last'], 'Tab order');
  await tab();
  eq(where(), 'after', 'then out');
  eq([f.nm.querySelectorAll('[tabindex]').length], [0], 'no tabindex written: the arrow keys leave the Tab order alone');
});

await test('block-nav-menu: arrow keys move between the items of a list, stopping at the ends; Down on an open summary enters its panel; Home and End; under rtl Left is forward', async () => {
  const f = await fixture();
  f.w.querySelector('#home').focus();
  const seen = [];
  for (const k of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowDown']) { await press(k); await settle(); seen.push(where()); }
  eq([seen, f.open()], [['s-prod', 's-co', 'last', 'last'], []], 'Down and Right go on, past the hidden item, and stop at the end; a closed summary is not opened');
  for (const k of ['ArrowUp', 'ArrowLeft']) { await press(k); await settle(); seen.push(where()); }
  eq(seen.slice(4), ['s-co', 's-prod'], 'Up and Left go back');
  await press('Home'); await settle();
  eq(where(), 'home', 'Home: the first item');
  await press('ArrowUp'); await settle();
  eq(where(), 'home', 'Up at the first item stays');
  await press('End'); await settle();
  eq(where(), 'last', 'End: the last item');
  f.s('prod').focus();
  await press('Enter'); await settle();
  await press('ArrowDown'); await settle();
  eq([where(), f.open()], ['a-prod-one', ['prod']], 'Down on the summary of an open panel: its first link, and the panel stays open');
  await press('ArrowDown'); await press('ArrowDown'); await press('ArrowDown'); await settle();
  eq([where(), f.open()], ['a-prod-three', ['prod']], 'Down through the panel\'s links, stopping at its last');
  await press('Home'); await settle();
  eq(where(), 'a-prod-one', 'Home in the panel: its first link');
  await press('ArrowUp'); await settle();
  eq([where(), f.open()], ['a-prod-one', ['prod']], 'Up at the first link stays: the panel\'s list is its own');
  await press('Escape'); await settle();
  eq([where(), f.open()], ['s-prod', []], 'Escape still closes it and puts focus on the summary');
  f.s('prod').focus();
  await press('Enter'); await settle();
  await press('ArrowRight'); await settle();
  eq(where(), 'a-prod-one', 'Right on an open summary enters it too');
  const r = await mount(`<div class="scope" dir="rtl" style="font-size:14px">${menu()}</div>`);
  r.querySelector('#home').focus();
  await press('ArrowLeft'); await settle();
  eq(where(), 's-prod', 'under rtl Left goes to the next item');
  await press('ArrowRight'); await settle();
  eq(where(), 'home', 'and Right back');
});

await test('block-nav-menu: a panel of the bar is a manual popover over an overflow that would clip it, moves with its summary on a resize, and gives the attribute back when the block leaves', async () => {
  const w = await mount(`<div id="clip" style="overflow:hidden;height:3em;width:30em"><div class="scope" id="sc" style="font-size:14px;width:30em">${menu({ prod: { open: true } })}</div></div>`);
  await settle();
  const panel = w.querySelector('#d-prod > [data-part="panel"]'), summary = w.querySelector('#s-prod');
  eq([panel.getAttribute('popover'), panel.matches(':popover-open')], ['manual', true], 'an open panel of the bar is a shown manual popover');
  const clip = w.getBoundingClientRect(), r = panel.getBoundingClientRect();
  eq([r.bottom > clip.bottom + 1, document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.bottom - 4)) !== null && panel.contains(document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.bottom - 4)))], [true, true], 'it reaches below the clipping box, and is what is drawn there');
  const M = token(w.querySelector('#sc'), '--control-margin');
  near(r.top - summary.getBoundingClientRect().bottom, M, 'one margin under its summary');
  near(r.left, summary.getBoundingClientRect().left, 'from its summary\'s start edge');
  // The bar reflows (the scope narrows, so the summary moves to another line): the panel follows with no script.
  w.querySelector('#sc').style.width = '6em';
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const s2 = summary.getBoundingClientRect(), r2 = panel.getBoundingClientRect();
  eq(Math.abs(s2.top - summary.getBoundingClientRect().top) < 0.01 && s2.top !== r.top - M - summary.getBoundingClientRect().height, true, 'the summary moved');
  near(r2.top - s2.bottom, M, 'after the reflow: still one margin under its summary');
  w.querySelector('#d-prod').open = false; await settle();
  eq([panel.matches(':popover-open'), panel.getAttribute('popover')], [false, 'manual'], 'closed: hidden, still a popover');
  const nm = w.querySelector('#nm'); nm.remove(); await settle();
  eq(panel.hasAttribute('popover'), false, 'the block left: the attribute it wrote is gone');
  const own = await mount(`<div class="scope" style="font-size:14px">${menu().replace('<ul data-part="panel">', '<ul data-part="panel" popover="manual">')}</div>`);
  const ownPanel = own.querySelector('#d-prod > [data-part="panel"]');
  own.querySelector('#nm').remove(); await settle();
  eq(ownPanel.getAttribute('popover'), 'manual', 'an author\'s own popover attribute stays');
});

await test('block-nav-menu: Enter and Space on a button open its panel and close any other; a click too; one at a time', async () => {
  const f = await fixture();
  f.s('prod').focus();
  await press('Enter');
  eq([f.open(), f.s('prod').getAttribute('aria-expanded')], [['prod'], 'true'], 'Enter opens');
  eq(stops(f), ['home', 's-prod', 'a-prod-one', 'a-prod-two', 'a-prod-three', 's-co', 'last'], 'the open panel\'s links are stops, after its button');
  f.s('co').focus();
  await press('Space');
  eq(f.open(), ['co'], 'Space on the next opens it and closes the first');
  await click(f.s('prod'));
  eq(f.open(), ['prod'], 'a click on another: it opens, the first closes');
  await click(f.s('prod'));
  eq(f.open(), [], 'a click on the open one closes it');
});

await test('block-nav-menu: one at a time holds for a property write, an attribute and markup that arrives open; the newest stays', async () => {
  const f = await fixture({ prod: { open: true } });
  eq(f.open(), ['prod'], 'the open one at connect');
  f.d('co').open = true;
  await settle();
  eq(f.open(), ['co'], 'a property write closes the first');
  f.d('prod').setAttribute('open', '');
  await settle();
  eq(f.open(), ['prod'], 'an attribute');
  f.nm.querySelector(':scope > ul').insertAdjacentHTML('beforeend', item('late', 'Late', ['l1'], { open: true }));
  await settle();
  eq(f.open(), ['late'], 'a disclosure added open: it stays, the others close');
  const input = [];
  f.nm.addEventListener('input', (e) => input.push(f.open().join()), true);
  f.s('late').focus();
  eq(f.open(), ['late'], 'focus inside the open item');
  f.s('co').click(); // a press that does not move focus (Safari's buttons): only the block's own rule closes the other
  await settle();
  eq([f.open(), input], [['co'], ['co']], 'by a press: the others are closed before the page hears the input');
  const g = await mount(`<div class="scope" style="font-size:14px">${menu({ prod: { open: true }, co: { open: true } })}</div>`);
  eq([...g.querySelectorAll('ui-disclosure')].filter((x) => x.hasAttribute('open')).map((x) => x.id), ['d-prod'], 'two open at connect: the first stays');
});

await test('block-nav-menu: Escape closes the open panel and puts focus on its button, from a link inside or from the button; with none open it does nothing', async () => {
  const f = await fixture();
  await press('Escape');
  eq(f.open(), [], 'nothing open: nothing');
  f.s('prod').focus();
  await press('Enter'); await tab();
  eq([where(), f.open()], ['a-prod-one', ['prod']], 'focus in the panel');
  await tab();
  await press('Escape');
  eq([where(), f.open(), f.d('prod').querySelector('[data-part="panel"]').hidden], ['s-prod', [], true], 'Escape from a link: closed, focus on its button');
  await press('Enter', 'Escape');
  eq([where(), f.open()], ['s-prod', []], 'Escape from the button itself');
});

await test('block-nav-menu: a hidden item is never the open one and never takes the Escape focus; a visible one opened beside it closes only itself', async () => {
  const f = await fixture({ hid: { open: true } });
  eq([f.open(), f.d('hid').hasAttribute('open')], [[], true], 'a hidden item with open is not counted as open');
  f.s('prod').focus();
  await press('Enter', 'Escape');
  eq([where(), f.open(), f.d('hid').hasAttribute('open')], ['s-prod', [], true], 'Escape lands on the visible button and leaves the hidden item alone');
  f.s('prod').focus();
  await press('Enter');
  f.d('hid').parentElement.hidden = true;
  await settle();
  eq(f.open(), ['prod'], 'the visible one stays open');
});

await test('block-nav-menu: focus leaving the open item closes it: Tab past the last link, Shift+Tab off the button, to another item, a press outside; focus inside it does not', async () => {
  const f = await fixture();
  f.s('prod').focus();
  await press('Enter'); await tab(); await tab(); await tab();
  eq([where(), f.open()], ['a-prod-three', ['prod']], 'the last link, still open');
  await tab();
  eq([where(), f.open()], ['s-co', []], 'Tab past the last link: the next item takes focus, the panel closes');
  await press('Enter');
  eq(f.open(), ['co'], 'the next item opened');
  f.s('prod').focus();
  await press('Enter');
  f.s('prod').focus();
  await tab(true);
  eq([where(), f.open()], ['home', []], 'Shift+Tab off the open button');
  f.s('co').focus();
  await press('Enter');
  eq(f.open(), ['co'], 'open');
  f.w.querySelector('#after').focus();
  await settle();
  eq(f.open(), [], 'focus outside the nav');
  f.s('co').focus();
  await press('Enter');
  await drive([{ down: mid(f.w.querySelector('#after')) }, { up: mid(f.w.querySelector('#after')) }]);
  await settle();
  eq(f.open(), [], 'a press outside closes it');
  f.s('co').focus();
  await press('Enter');
  await drive([{ down: mid(f.nm.querySelector('#a-co-about')) }]);
  eq(f.open(), ['co'], 'a press on its own link does not');
  await drive([{ up: mid(f.nm.querySelector('#a-co-about')) }]);
});

await test('block-nav-menu: a held Enter on a button presses it once; a held Space opens once', async () => {
  const f = await fixture();
  f.s('prod').focus();
  const changes = [];
  f.nm.addEventListener('change', () => changes.push(f.open().join()));
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await settle();
  eq([f.open(), changes], [['prod'], ['prod']], 'three keydowns, one press: open, one change');
  await press('Escape');
  await drive([{ keydown: ' ' }, { keydown: ' ' }, { keyup: ' ' }]);
  await settle();
  eq(f.open(), ['prod'], 'Space: once');
});

await test('block-nav-menu: a span summary works too (the disclosure gives it its keys), and the block reads disclosures not yet upgraded', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul>${item('a', 'A', ['x'], { summary: 'span' })}${item('b', 'B', ['y'], { summary: 'span' })}</ul></block-nav-menu></div>`);
  w.querySelector('#s-a').focus();
  await press('Enter');
  w.querySelector('#s-b').focus();
  await press('Enter');
  eq([...w.querySelectorAll('ui-disclosure[open]')].map((x) => x.id), ['d-b'], 'span summaries: one at a time');
  const template = document.createElement('template');
  template.innerHTML = `<div class="scope" style="font-size:14px">${menu({ prod: { open: true }, co: { open: true } })}</div>`;
  stage.replaceChildren(template.content);
  await settle();
  eq([...stage.querySelectorAll('ui-disclosure[open]')].map((x) => x.id), ['d-prod'], 'upgraded in tree order, the block first: still one open');
});

await test('block-nav-menu: inside a modal dialog Escape closes the panel and leaves the dialog; the next Escape closes the dialog', async () => {
  const w = await mount(`<dialog id="dlg" class="dialog" aria-label="Menu">${menu()}</dialog>`);
  const f = { w, s: (id) => w.querySelector(`#s-${id}`), open: () => [...w.querySelectorAll('ui-disclosure[open]')].map((x) => x.id) };
  w.showModal();
  f.s('prod').focus();
  await press('Enter'); await tab();
  eq([where(), f.open()], ['a-prod-one', ['d-prod']], 'a link in the panel');
  await press('Escape');
  eq([w.open, where(), f.open()], [true, 's-prod', []], 'the panel closed, the dialog open, focus on the button');
  await press('Escape');
  eq(w.open, false, 'the next Escape is the dialog\'s');
});

await test('block-nav-menu: right to left: the panel opens from the start edge (right) of its item', async () => {
  const w = await mount(`<div class="scope" dir="rtl" style="font-size:14px">${menu({ prod: { open: true } })}</div>`);
  const li = w.querySelector('#d-prod').parentElement.getBoundingClientRect(), panel = w.querySelector('#d-prod > [data-part="panel"]').getBoundingClientRect();
  near(panel.right, li.right, 'the panel is flush with the right edge of its item');
});

await test('block-nav-menu: an open item hidden by a class, a style or visibility is never the open one, and a hidden link is not drawn and not a Tab stop', async () => {
  const style = document.createElement('style');
  style.textContent = '.gone { display: none; } .ghost { visibility: hidden; }';
  document.head.append(style);
  try {
    for (const how of ['class="gone"', 'class="ghost"', 'style="display: none"', 'style="visibility: hidden"', 'hidden']) {
      const w = await mount(`<div class="scope" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#h" id="home">Home</a></li>`
        + `<li ${how}><ui-disclosure id="d-x" open><button data-part="summary" type="button" id="s-x">X</button><ul data-part="panel"><li><a href="#x" id="ax">x</a></li></ul></ui-disclosure></li>`
        + `${item('prod', 'Products', ['one'])}<li><a href="#hl" id="hl" ${how}>Hidden link</a></li></ul></block-nav-menu></div>`);
      const open = () => [...w.querySelectorAll('ui-disclosure[open]')].map((x) => x.id);
      w.querySelector('#s-prod').focus();
      await press('Enter');
      eq(open(), ['d-x', 'd-prod'], `${how}: the visible one opens and the item that is not drawn is left alone`);
      w.querySelector('#s-prod').focus();
      await press('Escape');
      eq([document.activeElement.id, w.querySelector('#d-prod').hasAttribute('open')], ['s-prod', false], `${how}: Escape closes the visible one and lands on its button`);
      if (how === 'hidden' || how === 'style="display: none"' || how === 'class="gone"') eq(w.querySelector('#hl').getClientRects().length, 0, `${how}: the hidden link is not drawn`);
      // The Tab stops themselves: from the first link, Tab never lands on the hidden link or in the hidden item (visibility: hidden is never focusable either).
      w.querySelector('#home').focus();
      const seen = [];
      for (let i = 0; i < 3; i++) { await tab(); seen.push(document.activeElement.id); }
      eq(seen.filter((id) => id === 'hl' || id === 'ax' || id === 's-x'), [], `${how}: Tab skips the hidden link and the hidden item (${seen})`);
    }
  } finally { style.remove(); }
});

// ---- the fix lane (docs/loops/blocks-2-fix/result.md) ----

/** A menu with a disclosure inside a panel: Products holds two nested ones (Sub one, Sub two), Company is a sibling of Products. */
const NESTED = (extra = '') => `<block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#home" id="home">Home</a></li>`
  + `<li><ui-disclosure id="d-prod"><button data-part="summary" type="button" id="s-prod">Products</button><ul data-part="panel"><li><a href="#p1" id="a-p1">P one</a></li>`
  + `<li><ui-disclosure id="d-sub1"><button data-part="summary" type="button" id="s-sub1">Sub one</button><ul data-part="panel"><li><a href="#x1" id="a-x1">X one</a></li></ul></ui-disclosure></li>`
  + `<li><ui-disclosure id="d-sub2"><button data-part="summary" type="button" id="s-sub2">Sub two</button><ul data-part="panel"><li><a href="#x2" id="a-x2">X two</a></li></ul></ui-disclosure></li></ul></ui-disclosure></li>`
  + `${item('co', 'Company', ['about'])}${extra}</ul></block-nav-menu>`;
const opened = (w) => [...w.querySelectorAll('ui-disclosure')].filter((x) => x.hasAttribute('open') && !x.closest('[hidden]')).map((x) => x.id.slice(2));

await test('block-nav-menu: the role is navigation, and the state open follows the open panel, also when a class or a style hides it', async () => {
  const style = document.createElement('style');
  style.textContent = '.gone { display: none; }';
  document.head.append(style);
  try {
    const f = await fixture();
    eq([f.nm.internals.role, f.nm.matches(':state(open)')], ['navigation', false], 'a landmark; nothing open');
    f.s('prod').focus();
    await press('Enter');
    eq(f.nm.matches(':state(open)'), true, 'open');
    f.d('prod').parentElement.className = 'gone';
    await settle();
    eq(f.nm.matches(':state(open)'), false, 'hidden by a class: no longer open');
    f.d('prod').parentElement.className = '';
    await settle();
    eq(f.nm.matches(':state(open)'), true, 'shown again: open');
    f.d('prod').parentElement.style.display = 'none';
    await settle();
    eq(f.nm.matches(':state(open)'), false, 'hidden by a style: no longer open');
    f.d('prod').parentElement.style.display = '';
    await press('Escape');
    eq(f.nm.matches(':state(open)'), false, 'closed');
  } finally { style.remove(); }
});

await test('block-nav-menu: a closed panel is not drawn; Escape with focus outside the open item closes it and leaves focus where it is', async () => {
  const f = await fixture();
  eq(f.d('prod').querySelector('[data-part="panel"]').getClientRects().length, 0, 'closed: not drawn');
  f.w.querySelector('#before').focus();
  f.d('prod').open = true;
  await settle();
  eq([f.open(), where()], [['prod'], 'before'], 'opened by a write, focus elsewhere');
  await press('Escape');
  eq([f.open(), where()], [[], 'before'], 'Escape closed it and did not pull focus to its button');
});

await test('block-nav-menu: a summary wrapped in a heading: a held Enter presses it once', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul><li><ui-disclosure id="d-h"><h3><button data-part="summary" type="button" id="s-h">Heading</button></h3><ul data-part="panel"><li><a href="#h1">One</a></li></ul></ui-disclosure></li></ul></block-nav-menu></div>`);
  const changes = [];
  w.querySelector('#nm').addEventListener('change', () => changes.push(1));
  w.querySelector('#s-h').focus();
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await settle();
  eq([opened(w), changes.length], [['h'], 1], 'one press: open, one change');
});

await test('block-nav-menu: two open at connect: only the first is open as the page is parsed, before any observer runs', async () => {
  stage.innerHTML = `<div class="scope" style="font-size:14px">${menu({ prod: { open: true }, co: { open: true } })}</div>`;
  eq([...stage.querySelectorAll('ui-disclosure[open]')].map((x) => x.id), ['d-prod'], 'at once');
});

await test('block-nav-menu: a summary takes the focus ring on its own edge (no offset, D66), and --block-nav-menu-focus-offset moves it (a keyboard focus)', async () => {
  const f = await fixture();
  f.w.querySelector('#before').focus();
  await tab();
  await tab();
  eq(where(), 's-prod', 'on the button');
  eq(getComputedStyle(f.s('prod')).outlineOffset, '0px', 'on its edge');
  f.s('prod').closest('block-nav-menu').style.setProperty('--block-nav-menu-focus-offset', '-2px');
  eq(getComputedStyle(f.s('prod')).outlineOffset, '-2px', 'a page\'s offset moves it');
});

await test('block-nav-menu: a disclosure nested in a panel opens beside its parent; it closes only its siblings of the same list; a disclosure of the bar closes them all', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${NESTED()}</div>`);
  const s = (id) => w.querySelector(`#s-${id}`);
  s('prod').focus();
  await press('Enter');
  eq(opened(w), ['prod'], 'the parent');
  s('sub1').focus();
  await press('Enter');
  eq(opened(w), ['prod', 'sub1'], 'the nested one opens and its parent stays open');
  s('sub2').focus();
  await press('Enter');
  eq(opened(w), ['prod', 'sub2'], 'a nested sibling closes the other nested one only');
  s('co').focus();
  await press('Enter');
  eq(opened(w), ['co'], 'one of the bar closes the parent, and what was inside it is not drawn');
  w.querySelector('#d-prod').open = true;
  await settle();
  eq(opened(w).includes('co'), false, 'a property write on the parent closes the sibling');
  w.querySelector('#d-sub1').open = true;
  await settle();
  eq(opened(w), ['prod', 'sub1'], 'a write on the nested one leaves the parent');
});

await test('block-nav-menu: following a link in a panel closes the panel and the panels around it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${NESTED()}</div>`);
  const s = (id) => w.querySelector(`#s-${id}`);
  await click(s('prod'));
  await click(s('sub1'));
  eq(opened(w), ['prod', 'sub1'], 'both open');
  await click(w.querySelector('#a-x1'));
  eq(opened(w), [], 'a link of the nested panel: both close');
  await click(s('prod'));
  await click(w.querySelector('#a-p1'));
  eq(opened(w), [], 'a link of the first panel');
  await click(s('co'));
  eq(opened(w), ['co'], 'a click on a summary is not a link: it opens');
  await click(w.querySelector('#home'));
  eq(opened(w), [], 'a link of the bar: focus left, closed');
});

await test('block-nav-menu: at 380px, in both directions, long labels wrap and every panel lies inside the viewport, first, middle and last, with no sideways scroll', async () => {
  const kit = new URL('../blocks/nav-menu/nav-menu.define.js', import.meta.url).href;
  const long = 'A rather long label that has to wrap somewhere, and then goes on past the width of a phone';
  const many = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].map((n) => `<li><ui-disclosure id="d-${n}"><button data-part="summary" type="button" id="s-${n}">${n}</button><ul data-part="panel"><li><a href="#${n}1">${long} (${n})</a></li><li><a href="#${n}2">${'Pneumonoultramicroscopic'.repeat(3)} ${n}</a></li></ul></ui-disclosure></li>`).join('');
  for (const dir of ['ltr', 'rtl']) {
    const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" dir="${dir}" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#h">${'Supercalifragilistic'.repeat(4)}</a></li>${many}</ul></block-nav-menu></div>` });
    frame.style.cssText = 'display:block;width:380px;height:600px;border:0';
    stage.replaceChildren(frame);
    await until(() => frame.contentWindow?.customElements?.get('block-nav-menu') && frame.contentDocument.querySelector('#d-Alpha')?.settled, 8000);
    const doc = frame.contentDocument, root = doc.documentElement;
    eq(root.scrollWidth <= root.clientWidth, true, `${dir}: the bar does not scroll sideways (${root.scrollWidth} of ${root.clientWidth})`);
    let flipped = 0;
    for (const n of ['Alpha', 'Gamma', 'Epsilon']) {
      const d = doc.querySelector(`#d-${n}`), panel = d.querySelector('[data-part="panel"]');
      d.open = true;
      await d.settled; await wait(30); await d.settled;
      const r = panel.getBoundingClientRect();
      eq([r.left >= 0, r.right <= root.clientWidth, root.scrollWidth <= root.clientWidth], [true, true, true], `${dir} ${n}: the panel lies inside the viewport (${Math.round(r.left)} to ${Math.round(r.right)} of ${root.clientWidth}), no sideways scroll (${root.scrollWidth})`);
      const s = d.querySelector('[data-part="summary"]').getBoundingClientRect();
      flipped += Math.abs(dir === 'ltr' ? r.left - s.left : r.right - s.right) > 1 ? 1 : 0;
      const link = panel.querySelector('a');
      eq(link.getBoundingClientRect().height > parseFloat(getComputedStyle(link).minHeight), true, `${dir} ${n}: a long label wraps onto more than one line`);
      d.open = false;
      await d.settled; await wait(30);
    }
    eq(flipped > 0, true, `${dir}: at least one panel could not open from its summary's start edge and was flipped or slid by CSS`);
    frame.remove();
  }
});

await test('block-nav-menu: a panel opened in a wide window stays inside the viewport and under its summary when the window narrows, in both directions', async () => {
  const kit = new URL('../blocks/nav-menu/nav-menu.define.js', import.meta.url).href;
  const long = 'A rather long label that has to wrap somewhere, and then goes on past the width of a phone';
  const many = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].map((n) => `<li><ui-disclosure id="d-${n}"><button data-part="summary" type="button" id="s-${n}">${n}</button><ul data-part="panel"><li><a href="#${n}1">${long} (${n})</a></li></ul></ui-disclosure></li>`).join('');
  for (const dir of ['ltr', 'rtl']) {
    const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" dir="${dir}" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul>${many}</ul></block-nav-menu></div>` });
    frame.style.cssText = 'display:block;width:1200px;height:600px;border:0';
    stage.replaceChildren(frame);
    await until(() => frame.contentWindow?.customElements?.get('block-nav-menu') && frame.contentDocument.querySelector('#d-Epsilon')?.settled, 8000);
    const doc = frame.contentDocument, root = doc.documentElement, d = doc.querySelector('#d-Epsilon'), panel = d.querySelector('[data-part="panel"]'), summary = d.querySelector('[data-part="summary"]');
    d.open = true;
    await d.settled; await wait(30); await d.settled;
    const wide = panel.getBoundingClientRect(), s0 = summary.getBoundingClientRect();
    eq([Math.abs((dir === 'ltr' ? wide.left - s0.left : wide.right - s0.right)) < 0.5, wide.right <= root.clientWidth], [true, true], `${dir}, 1200px: opened from its summary's start edge, inside the viewport`);
    frame.style.width = '380px';
    await new Promise((res) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(res)));
    await wait(30);
    const r = panel.getBoundingClientRect(), s1 = summary.getBoundingClientRect(), M = token(doc.querySelector('.scope'), '--control-margin');
    eq([d.hasAttribute('open'), r.left >= -0.5, r.right <= root.clientWidth + 0.5, root.scrollWidth <= root.clientWidth], [true, true, true, true], `${dir}, narrowed to 380px while open: the panel lies inside the viewport (${Math.round(r.left)} to ${Math.round(r.right)} of ${root.clientWidth}), no sideways scroll`);
    near(r.top - s1.bottom, M, `${dir}, narrowed: still one margin under its summary, which moved (${Math.round(s0.top)} to ${Math.round(s1.top)})`);
    frame.remove();
  }
});

await test('block-nav-menu: a nested panel opened in a wide window is fitted again when the window narrows, and when it widens, in both directions', async () => {
  const kit = new URL('../blocks/nav-menu/nav-menu.define.js', import.meta.url).href;
  const long = 'A rather long label that has to wrap somewhere, and then goes on past the width of a phone, and further, and further still';
  const nested = `<li><ui-disclosure id="d-top"><button data-part="summary" type="button">Products</button><ul data-part="panel"><li><a href="#p">P one</a></li>`
    + `<li><ui-disclosure id="d-sub"><button data-part="summary" type="button">More</button><ul data-part="panel" style="inline-size:max-content"><li><a href="#x">${long}</a></li></ul></ui-disclosure></li></ul></ui-disclosure></li>`;
  for (const dir of ['ltr', 'rtl']) {
    const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" dir="${dir}" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#h">Home</a></li>${nested}</ul></block-nav-menu></div>` });
    frame.style.cssText = 'display:block;width:1200px;height:600px;border:0';
    stage.replaceChildren(frame);
    await until(() => frame.contentWindow?.customElements?.get('block-nav-menu') && frame.contentDocument.querySelector('#d-sub')?.settled, 8000);
    const doc = frame.contentDocument, root = doc.documentElement, top = doc.querySelector('#d-top'), sub = doc.querySelector('#d-sub'), panel = sub.querySelector('[data-part="panel"]');
    const frames = () => new Promise((res) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(res)));
    top.open = true; await top.settled; sub.open = true; await sub.settled; await wait(30); await sub.settled;
    const inside = (what) => { const r = panel.getBoundingClientRect(); eq([r.left >= -0.5, r.right <= root.clientWidth + 0.5], [true, true], `${dir}, ${what}: the nested panel lies inside the viewport (${Math.round(r.left)} to ${Math.round(r.right)} of ${root.clientWidth})`); return r; };
    const wide = inside('opened at 1200px');
    frame.style.width = '380px'; await frames(); await wait(30);
    eq(sub.hasAttribute('open'), true, `${dir}: still open after the narrowing`);
    inside('narrowed to 380px while open');
    frame.style.width = '1200px'; await frames(); await wait(30);
    const again = inside('widened to 1200px again');
    eq(Math.abs(again.width - wide.width) < 0.5, true, `${dir}, widened again: as wide as it opened (${Math.round(wide.width)}), not held at the narrow width (${Math.round(again.width)})`);
    frame.remove();
  }
});

await test('block-nav-menu: a disclosure that is not upgraded yet is closed by its attribute, as the page is parsed', async () => {
  const el = new URL('../core/element.js', import.meta.url).href, cls = new URL('../blocks/nav-menu/nav-menu.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<body style="margin:0"><div class="scope" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul>`
    + `<li><a href="#h" id="home">Home</a></li><li><ui-disclosure id="d-a" open><button data-part="summary" type="button">A</button><ul data-part="panel"><li><a href="#a" id="la">A</a></li></ul></ui-disclosure></li>`
    + `<li><ui-disclosure id="d-b" open><button data-part="summary" type="button">B</button><ul data-part="panel"><li><a href="#b">b</a></li></ul></ui-disclosure></li></ul></block-nav-menu></div>`
    + `<script type="module">import { define } from '${el}'; import { BlockNavMenu } from '${cls}'; define('block-nav-menu', BlockNavMenu); window.ready = true;</script>` });
  frame.style.cssText = 'display:block;width:380px;height:400px;border:0';
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.ready, 8000);
  const doc = frame.contentDocument;
  eq([!!frame.contentWindow.customElements.get('ui-disclosure'), [...doc.querySelectorAll('ui-disclosure[open]')].map((x) => x.id)], [false, ['d-a']], 'the disclosures are not defined, and only the first is open');
});
