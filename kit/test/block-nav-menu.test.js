// Tests of <block-nav-menu> (kit/blocks/nav-menu), lane L11 of docs/loops/parity/plan.md: the APG disclosure navigation menu.
// Trusted keys and presses through drive(). Each fixture has three disclosures, one of them in a hidden item, so a path that lands on
// the wrong one shows. A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/nav-menu/nav-menu.define.js';
import { stage, eq, test, mount, drive, press, wait, mid } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/disclosure/disclosure.css', '../recipes/dialog/dialog.css', '../blocks/nav-menu/nav-menu.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

// Playwright's WebKit does not Tab to a native link or button, so the fixture gives each one tabindex 0: the keys under test are the block's, not the engine's Tab setting.
const item = (id, label, links, { open = false, hidden = false, summary = 'button' } = {}) => `<li${hidden ? ' hidden' : ''}><ui-disclosure id="d-${id}"${open ? ' open' : ''}>`
  + (summary === 'button' ? `<button data-part="summary" type="button" tabindex="0" id="s-${id}">${label}</button>` : `<span data-part="summary" id="s-${id}">${label}</span>`)
  + `<ul data-part="panel">${links.map((l) => `<li><a href="#${id}-${l}" tabindex="0" id="a-${id}-${l}"${l === 'two' && id === 'prod' ? ' aria-current="page"' : ''}>${l}</a></li>`).join('')}</ul></ui-disclosure></li>`;
const menu = (opts = {}) => `<block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#home" tabindex="0" id="home">Home</a></li>${item('prod', 'Products', ['one', 'two', 'three'], opts.prod)}${item('co', 'Company', ['about', 'jobs'], opts.co)}`
  + `${item('hid', 'Hidden', ['x'], { hidden: true, ...opts.hid })}<li><a href="#last" tabindex="0" id="last">Last</a></li></ul></block-nav-menu>`;
const fixture = async (opts = {}) => {
  const w = await mount(`<div class="scope" style="font-size:14px"><button id="before" type="button" tabindex="0">Before</button>${menu(opts)}<button id="after" type="button" tabindex="0">After</button></div>`);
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
    const nm = w.querySelector('#nm'), H = token(w, '--control-height'), M = token(w, '--margin');
    near(nm.querySelector('#home').getBoundingClientRect().height, H, `${F}px: a link is H tall`);
    const li = nm.querySelector('#d-prod').parentElement, panel = nm.querySelector('#d-prod > [data-part="panel"]');
    near(panel.getBoundingClientRect().top - nm.querySelector('#s-prod').getBoundingClientRect().bottom, M, `${F}px: the panel is one margin under the summary`);
    eq(getComputedStyle(panel).boxShadow, 'none', `${F}px: no shadow`);
    const cur = nm.querySelector('#a-prod-two'), other = nm.querySelector('#a-prod-one');
    eq([getComputedStyle(cur).fontWeight, getComputedStyle(other).fontWeight, getComputedStyle(cur).backgroundColor !== getComputedStyle(other).backgroundColor], ['600', '400', true], `${F}px: aria-current="page" is heavier and tinted`);
    eq(li.getBoundingClientRect().bottom <= panel.getBoundingClientRect().top, true, `${F}px: the panel is below its item`);
  }
});

await test('block-nav-menu: a closed panel is not drawn and its links are not Tab stops; Tab visits the links and the buttons, no arrows', async () => {
  const f = await fixture();
  eq(stops(f), ['home', 's-prod', 's-co', 'last'], 'closed: the links and buttons of the bar only; the hidden item has none');
  f.w.querySelector('#before').focus();
  const seen = [];
  for (let i = 0; i < 4; i++) { await press('Tab'); seen.push(where()); }
  eq(seen, ['home', 's-prod', 's-co', 'last'], 'Tab order');
  await press('Tab');
  eq(where(), 'after', 'then out');
  f.s('prod').focus();
  await press('ArrowDown');
  eq([where(), f.open()], ['s-prod', []], 'arrow keys do nothing (the APG makes them optional)');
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
  await press('Enter', 'Tab');
  eq([where(), f.open()], ['a-prod-one', ['prod']], 'focus in the panel');
  await press('Tab');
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
  await press('Enter', 'Tab', 'Tab', 'Tab');
  eq([where(), f.open()], ['a-prod-three', ['prod']], 'the last link, still open');
  await press('Tab');
  eq([where(), f.open()], ['s-co', []], 'Tab past the last link: the next item takes focus, the panel closes');
  await press('Enter');
  eq(f.open(), ['co'], 'the next item opened');
  f.s('prod').focus();
  await press('Enter');
  f.s('prod').focus();
  await press('Shift+Tab');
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
  await press('Enter', 'Tab');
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
      const w = await mount(`<div class="scope" style="font-size:14px"><block-nav-menu id="nm" aria-label="Main"><ul><li><a href="#h" id="home" tabindex="0">Home</a></li>`
        + `<li ${how}><ui-disclosure id="d-x" open><button data-part="summary" type="button" tabindex="0" id="s-x">X</button><ul data-part="panel"><li><a href="#x" tabindex="0">x</a></li></ul></ui-disclosure></li>`
        + `${item('prod', 'Products', ['one'])}<li><a href="#hl" id="hl" tabindex="0" ${how}>Hidden link</a></li></ul></block-nav-menu></div>`);
      const open = () => [...w.querySelectorAll('ui-disclosure[open]')].map((x) => x.id);
      w.querySelector('#s-prod').focus();
      await press('Enter');
      eq(open(), ['d-x', 'd-prod'], `${how}: the visible one opens and the item that is not drawn is left alone`);
      w.querySelector('#s-prod').focus();
      await press('Escape');
      eq([document.activeElement.id, w.querySelector('#d-prod').hasAttribute('open')], ['s-prod', false], `${how}: Escape closes the visible one and lands on its button`);
      if (how === 'hidden' || how === 'style="display: none"' || how === 'class="gone"') eq(w.querySelector('#hl').getClientRects().length, 0, `${how}: the hidden link is not drawn`);
    }
  } finally { style.remove(); }
});
